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

# --- 2. REFRESH FOLDERS ---
if not os.path.exists(result_dir): os.makedirs(result_dir)
if os.path.exists(output_dir): shutil.rmtree(output_dir)
os.makedirs(output_dir)

# --- 3. SETUP ANNOTATORS ---
box_annotator = sv.BoxAnnotator()
label_annotator = sv.LabelAnnotator()
stats = {"damaged": 0, "clean": 0, "plates_found": 0, "trailer_nums_found": 0, "errors": 0}

# --- 4. THE MAIN LOOP (Now Image-Driven) ---
for img_file in os.listdir(image_dir):
    if not img_file.lower().endswith(('.jpg', '.jpeg', '.png')):
        continue
    
    img_path = os.path.join(image_dir, img_file)
    json_path = os.path.join(result_dir, f"{os.path.splitext(img_file)[0]}_result.json")

    try:
        # STEP A: Check if we need to run inference
        if not os.path.exists(json_path):
            print(f"🔍 Running AI inference for: {img_file}...")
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
        annotated_image = image.copy()

        # Bridge the gap between inference and supervision
        for key in ["damage", "license"]:
            for pred in data[key].get("predictions", []):
                if "class_name" in pred:
                    pred["class"] = pred["class_name"]

        damage_detections = sv.Detections.from_inference(data["damage"])
        damage_detections = damage_detections[damage_detections.confidence > CONFIDENCE_THRESHOLD]
        
        license_detections = sv.Detections.from_inference(data["license"])
        license_detections = license_detections[license_detections.confidence > CONFIDENCE_THRESHOLD]

        has_damage = len(damage_detections) > 0
        has_license = len(license_detections) > 0

        if has_damage:
            stats["damaged"] += 1
            annotated_image = box_annotator.annotate(scene=annotated_image, detections=damage_detections)
            annotated_image = label_annotator.annotate(scene=annotated_image, detections=damage_detections)
        else:
            stats["clean"] += 1

        # Annotate License/Trailer Numbers
        if has_license:
            # Draw the boxes and labels on the image
            annotated_image = box_annotator.annotate(scene=annotated_image, detections=license_detections)
            annotated_image = label_annotator.annotate(scene=annotated_image, detections=license_detections)

            # Look at the names of the things we just detected and count them
            for class_name in license_detections.data.get('class_name', []):
                if class_name == "license_plate":
                    stats["plates_found"] += 1
                elif class_name == "trailer_number":
                    stats["trailer_nums_found"] += 1

        # Save the image (Prefix depends on damage, but plates will still be drawn)
        prefix = "DAMAGE_" if has_damage else "CLEAN_"
        cv2.imwrite(os.path.join(output_dir, f"{prefix}{img_file}"), annotated_image)
        
        status_msg = f"[{'DAMAGE' if has_damage else 'CLEAN '}]"
        plate_msg = f" 🏷️ Plate Found" if has_license else ""
        print(f"{'🚨' if has_damage else '✅'} {status_msg} {img_file}{plate_msg}")

    except Exception as e:
        print(f"❌ Error processing {img_file}: {e}")
        stats["errors"] += 1

# --- 5. SUMMARY ---
print(f"\nScan Complete. Total: {stats['damaged'] + stats['clean']} | Damaged: {stats['damaged']} | Clean: {stats['clean']}")
print(f"License Plates Detected: {stats['plates_found']}")
print(f"Trailer Numbers Detected: {stats['trailer_nums_found']}")