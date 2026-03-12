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
image_dir = r"C:\Users\kevin\Desktop\School\CSE 120\Image Set\Test Image Set"
result_dir = os.path.join(image_dir, "Detection_Results")
output_dir = os.path.join(image_dir, "Annotated_Images")

# Your specific model ID and API Key
MODEL_ID = "trailer-damage-cf1wf/4"
ROBOFLOW_API_KEY = "REDACTED_ROBOFLOW_KEY" 
CONFIDENCE_THRESHOLD = 0.40

# Load the model from your local Docker server
model = get_model(model_id=MODEL_ID, api_key=ROBOFLOW_API_KEY)

# --- 2. REFRESH FOLDERS ---
if not os.path.exists(result_dir): os.makedirs(result_dir)
if os.path.exists(output_dir): shutil.rmtree(output_dir)
os.makedirs(output_dir)

# --- 3. SETUP ANNOTATORS ---
box_annotator = sv.BoxAnnotator()
label_annotator = sv.LabelAnnotator()
stats = {"damaged": 0, "clean": 0, "errors": 0}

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
            results = model.infer(img_path)[0]
            # Save the result so we don't have to run it again
            with open(json_path, 'w') as f:
                json.dump(results.dict(), f)
            data = results.dict()
        else:
            # Load existing result
            with open(json_path) as f:
                data = json.load(f)

        # STEP B: Annotate
        image = cv2.imread(img_path)
        detections = sv.Detections.from_inference(data)
        detections = detections[detections.confidence > CONFIDENCE_THRESHOLD]

        if len(detections) > 0:
            stats["damaged"] += 1
            annotated_image = box_annotator.annotate(scene=image, detections=detections)
            annotated_image = label_annotator.annotate(scene=annotated_image, detections=detections)
            cv2.imwrite(os.path.join(output_dir, f"DAMAGE_{img_file}"), annotated_image)
            print(f"🚨 [DAMAGE] {img_file}")
        else:
            stats["clean"] += 1
            cv2.imwrite(os.path.join(output_dir, f"CLEAN_{img_file}"), image)
            print(f"✅ [CLEAN]  {img_file}")

    except Exception as e:
        print(f"❌ Error processing {img_file}: {e}")
        stats["errors"] += 1

# --- 5. SUMMARY ---
print(f"\nScan Complete. Total: {stats['damaged'] + stats['clean']} | Damaged: {stats['damaged']} | Clean: {stats['clean']}")