import cv2
import json
import os
import shutil
import supervision as sv

# --- 1. CONFIGURATION ---
image_dir = r"C:\Users\kevin\Desktop\School\CSE 120\Image Set\Test Image Set" # Change this to your image directory
result_dir = os.path.join(image_dir, "Detection_Results")
output_dir = os.path.join(image_dir, "Annotated_Images")

CONFIDENCE_THRESHOLD = 0.40  # Only count damage if AI is >40% sure

# --- 2. REFRESH OUTPUT FOLDER ---
if os.path.exists(output_dir):
    shutil.rmtree(output_dir)
os.makedirs(output_dir)

# --- 3. SETUP ANNOTATORS ---
box_annotator = sv.BoxAnnotator()
label_annotator = sv.LabelAnnotator()

# Summary Counters
stats = {"damaged": 0, "clean": 0, "errors": 0}

print(f"🚀 Processing results from: {result_dir}")

# --- 4. THE MAIN LOOP ---
for json_file in os.listdir(result_dir):
    if not json_file.endswith(".json"):
        continue
        
    try:
        # Load JSON
        with open(os.path.join(result_dir, json_file)) as f:
            data = json.load(f)
        
        # Match JSON to Image file
        img_name = json_file.replace("_result.json", "")
        img_path = os.path.join(image_dir, img_name + ".jpg")
        
        # If .jpg doesn't exist, try .jpeg
        if not os.path.exists(img_path):
            img_path = os.path.join(image_dir, img_name + ".jpeg")

        image = cv2.imread(img_path)
        if image is None:
            print(f"⚠️ Could not find image for {json_file}")
            stats["errors"] += 1
            continue

        # Convert Roboflow JSON to Supervision format
        detections = sv.Detections.from_inference(data)
        
        # Filter by confidence
        detections = detections[detections.confidence > CONFIDENCE_THRESHOLD]

        if len(detections) > 0:
            # --- DAMAGE DETECTED ---
            stats["damaged"] += 1
            annotated_image = box_annotator.annotate(scene=image, detections=detections)
            annotated_image = label_annotator.annotate(scene=annotated_image, detections=detections)
            
            save_path = os.path.join(output_dir, f"DAMAGE_{img_name}.jpg")
            cv2.imwrite(save_path, annotated_image)
            print(f"🚨 [DAMAGE] {img_name}")
        else:
            # --- CLEAN ---
            stats["clean"] += 1
            save_path = os.path.join(output_dir, f"CLEAN_{img_name}.jpg")
            cv2.imwrite(save_path, image)
            print(f"✅ [CLEAN]  {img_name}")

    except Exception as e:
        print(f"❌ Error processing {json_file}: {e}")
        stats["errors"] += 1

# --- 5. SUMMARY TABLE ---
print("\n" + "="*30)
print("📊 FINAL INSPECTION SUMMARY")
print("="*30)
print(f"Total Trailers Scanned: {stats['damaged'] + stats['clean']}")
print(f"Damaged Detected:      {stats['damaged']}")
print(f"Clean (No Damage):      {stats['clean']}")
if stats['errors'] > 0:
    print(f"Processing Errors:      {stats['errors']}")
print("="*30)
print(f"All images saved to: {output_dir}")