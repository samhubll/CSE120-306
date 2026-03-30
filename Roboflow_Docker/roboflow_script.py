import os
os.environ["CORE_MODEL_SAM_ENABLED"] = "False" # Disable SAM to speed up inference and reduce memory usage
os.environ["CORE_MODEL_GAZE_ENABLED"] = "False" # Disable Gaze to speed up inference and reduce memory usage
os.environ["CORE_MODEL_YOLO_WORLD_ENABLED"] = "False" # Disable YOLO World to speed up inference and reduce memory usage

import warnings
warnings.filterwarnings("ignore") # This hides the "FutureWarnings"
os.environ["LOG_LEVEL"] = "ERROR" # This hides most of the "Dependency" chatter

import cv2
import json
import shutil
import supervision as sv
import easyocr
import numpy as np 
import traceback
from inference import get_model

# --- 1. CONFIGURATION ---
image_dir = r"../datasetv1"
result_dir = os.path.join(image_dir, "../Detection_Results")
output_dir = os.path.join(image_dir, "Annotated_Images")

# Your specific model ID and API Key
DAMAGE_MODEL_ID = "trailer-damage-cf1wf/4"
LICENSE_MODEL_ID = "trailer-l9vad-7qr6p/2"
ROBOFLOW_API_KEY = "REDACTED_ROBOFLOW_KEY" 
CONFIDENCE_THRESHOLD = 0.40

# Load the model from your local Docker server
damage_model = get_model(model_id=DAMAGE_MODEL_ID, api_key=ROBOFLOW_API_KEY)
license_model = get_model(model_id=LICENSE_MODEL_ID, api_key=ROBOFLOW_API_KEY)

reader = easyocr.Reader(['en'], gpu=True)

# --- 2. REFRESH FOLDERS ---
if not os.path.exists(result_dir): os.makedirs(result_dir)
if os.path.exists(output_dir): shutil.rmtree(output_dir)
os.makedirs(output_dir)

# --- 3. SETUP ANNOTATORS ---
box_annotator = sv.BoxAnnotator()
label_annotator = sv.LabelAnnotator()
stats = {"damaged": 0, "clean": 0, "plates_found": 0, "trailer_nums_found": 0, "errors": 0}

def sanitize_predictions(predictions, model_name="unknown"):
    cleaned = []

    for i, pred in enumerate(predictions):
        pred = pred.copy()

        if "class_name" in pred and "class" not in pred:
            pred["class"] = pred["class_name"]

        if pred.get("class_id") is None:
            pred["class_id"] = 0

        for key in ["tracker_id", "track_id", "tracker"]:
            if key in pred and pred[key] is None:
                print(f"⚠️ Removing None {key} from {model_name} prediction #{i}")
                del pred[key]

        cleaned.append(pred)

    return cleaned

# --- 4. THE MAIN LOOP (Now Image-Driven) ---
for img_file in os.listdir(image_dir):
    if not img_file.lower().endswith(('.jpg', '.jpeg', '.png')):
        continue
    
    img_path = os.path.join(image_dir, img_file)
    json_path = os.path.join(result_dir, f"{os.path.splitext(img_file)[0]}_result.json")

    try:
        # STEP A: Check if we need to run inference
        if not os.path.exists(json_path):
            print(f" Running AI inference for: {img_file}...")
            damage_results = damage_model.infer(img_path)[0]
            license_results = license_model.infer(img_path)[0]

            combined_data = {
                "damage": damage_results.dict(),
                "license": license_results.dict()
            }
            
            # Save the result so we don't have to run it again
            with open(json_path, 'w') as f:
                json.dump(combined_data, f, indent=4)
            data = combined_data
        else:
            # Load existing result
            with open(json_path) as f:
                data = json.load(f)

        # STEP B: Annotate
        image = cv2.imread(img_path)
        if image is None:
            raise ValueError(f"Could not read image: {img_path}")
        annotated_image = image.copy()

        # Bridge the gap between inference and supervision
        data["damage"]["predictions"] = sanitize_predictions(
            data["damage"].get("predictions", []), "damage"
        )
        data["license"]["predictions"] = sanitize_predictions(
            data["license"].get("predictions", []), "license"
        )       

        damage_detections = sv.Detections.from_inference(data["damage"])
        damage_detections = damage_detections[damage_detections.confidence > CONFIDENCE_THRESHOLD]
        
        license_detections = sv.Detections.from_inference(data["license"])
        license_detections = license_detections[license_detections.confidence > CONFIDENCE_THRESHOLD]

        has_damage = len(damage_detections) > 0
        has_license = len(license_detections) > 0

        if has_damage:
            stats["damaged"] += 1
            
            # If class_id array got corrupted with None values, overwrite with real zeros
            if damage_detections.class_id is None or damage_detections.class_id.dtype == object:
                damage_detections.class_id = np.zeros(len(damage_detections), dtype=int)

            annotated_image = box_annotator.annotate(scene=annotated_image, detections=damage_detections)
            annotated_image = label_annotator.annotate(scene=annotated_image, detections=damage_detections)
        else:
            stats["clean"] += 1

        # Annotate License/Trailer Numbers
        if has_license:

            if license_detections.class_id is None or license_detections.class_id.dtype == object:
                license_detections.class_id = np.zeros(len(license_detections), dtype=int)

            # Draw the boxes and labels on the image
            annotated_image = box_annotator.annotate(scene=annotated_image, detections=license_detections)
            annotated_image = label_annotator.annotate(scene=annotated_image, detections=license_detections)

            # Look at the names of the things we just detected and count them
            for i in range(len(license_detections)):
                # 1. Get coordinates and class name
                xyxy = license_detections.xyxy[i]
                class_name = license_detections.data['class_name'][i]

                # If the AI returned missing/corrupted coordinates, skip it safely
                if xyxy is None or any(coord is None for coord in xyxy):
                    print(f"       Missing coordinates for {class_name}. Skipping.")
                    continue
                
                # 2. Count it
                if class_name == "license_plate":
                    stats["plates_found"] += 1
                elif class_name == "trailer_number":
                    stats["trailer_nums_found"] += 1

                # 3. Crop the original image using the coordinates (y_min:y_max, x_min:x_max)
                img_height, img_width = image.shape[:2]
                x1 = max(0, int(xyxy[0]))
                y1 = max(0, int(xyxy[1]))
                x2 = min(img_width, int(xyxy[2]))
                y2 = min(img_height, int(xyxy[3]))

                # Safety check: If the box is somehow 0 pixels wide/tall, skip OCR
                if x2 <= x1 or y2 <= y1:
                    print(f"      ⚠️ Box for {class_name} is outside image bounds. Skipping.")
                    continue

                cropped_roi = image[y1:y2, x1:x2]

                # 4. Pass the cropped image to EasyOCR (detail=0 returns just the text)
                ocr_results = reader.readtext(cropped_roi, detail=0)
                
                # Join the results into a single string if it found anything
                text_found = " ".join(ocr_results).strip()
                
                if text_found:
                    print(f"       READ {class_name.upper()}: {text_found}")
                else:
                    print(f"       Found {class_name}, but OCR couldn't read the text.")

            # for class_name in license_detections.data.get('class_name', []):
            #     if class_name == "license_plate":
            #         stats["plates_found"] += 1
            #     elif class_name == "trailer_number":
            #         stats["trailer_nums_found"] += 1

        # Save the image (Prefix depends on damage, but plates will still be drawn)
        prefix = "DAMAGE_" if has_damage else "CLEAN_"
        cv2.imwrite(os.path.join(output_dir, f"{prefix}{img_file}"), annotated_image)
        
        status_msg = f"[{'DAMAGE' if has_damage else 'CLEAN '}]"
        plate_msg = f"  Plate Found" if has_license else ""
        print(f"{'🚨' if has_damage else '✅'} {status_msg} {img_file}{plate_msg}")

    except Exception as e:
        print(f"❌ Error processing {img_file}: {e}")
        traceback.print_exc()
        stats["errors"] += 1

# --- 5. SUMMARY ---
print(f"\nScan Complete. Total: {stats['damaged'] + stats['clean']} | Damaged: {stats['damaged']} | Clean: {stats['clean']}")
print(f"License Plates Detected: {stats['plates_found']}")
print(f"Trailer Numbers Detected: {stats['trailer_nums_found']}")