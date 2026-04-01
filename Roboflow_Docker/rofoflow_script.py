import os

# --- KEEP WARNING SUPPRESSION ---
os.environ["CORE_MODEL_SAM_ENABLED"] = "False"
os.environ["CORE_MODEL_SAM3_ENABLED"] = "False"
os.environ["CORE_MODEL_GAZE_ENABLED"] = "False"
os.environ["CORE_MODEL_YOLO_WORLD_ENABLED"] = "False"
os.environ["LOG_LEVEL"] = "ERROR"

import cv2
import supervision as sv
import numpy as np
from inference import get_model

# --- CONFIG ---
VIDEO_INPUT_PATH = r"C:\Users\kevin\Desktop\School\CSE 120\Image Set\Test Image Set\Cropped-1.mp4" # Change this to your video path !important
BASE_OUTPUT_DIR = r"C:\Users\kevin\Desktop\School\CSE 120\Image Set\Video_Analysis"

DAMAGE_MODEL_ID = "trailer-damage-cf1wf/4"
LICENSE_MODEL_ID = "trailer-l9vad-7qr6p/2"
ROBOFLOW_API_KEY = "REDACTED_ROBOFLOW_KEY"

CONFIDENCE_THRESHOLD = 0.40
FRAME_STRIDE = 10

# Optional readable labels
CLASS_MAP = {
    0: "damage",
    1: "scratch",
    2: "dent"
}

# --- SETUP OUTPUT ---
frame_output_dir = os.path.join(BASE_OUTPUT_DIR, "Damaged_Frames")
video_output_path = os.path.join(BASE_OUTPUT_DIR, "annotated_output.mp4")

os.makedirs(frame_output_dir, exist_ok=True)

# --- LOAD MODELS ---
damage_model = get_model(model_id=DAMAGE_MODEL_ID, api_key=ROBOFLOW_API_KEY)
license_model = get_model(model_id=LICENSE_MODEL_ID, api_key=ROBOFLOW_API_KEY)

# --- ANNOTATORS ---
box_annotator = sv.BoxAnnotator()
label_annotator = sv.LabelAnnotator()

# --- ROBUST HELPER FUNCTION ---
def get_clean_dict(inference_output):
    predictions = []
    image_meta = {"width": 1920, "height": 1080} # Fallback resolution

    try:
        # 1. Convert Pydantic objects to dict (if applicable)
        if hasattr(inference_output, "model_dump"):
            inference_output = inference_output.model_dump()
        elif hasattr(inference_output, "dict"):
            inference_output = inference_output.dict()

        # 2. Safely handle if the output is a list
        if isinstance(inference_output, list):
            if len(inference_output) == 0:
                return {"predictions": [], "image": image_meta}
            
            # Inspect the first item to determine list structure
            first_item = inference_output
            if hasattr(first_item, "model_dump"):
                first_item = first_item.model_dump()
            elif hasattr(first_item, "dict"):
                first_item = first_item.dict()

            if isinstance(first_item, dict):
                if "predictions" in first_item:
                    # It's a list containing a standard response dictionary
                    inference_output = first_item
                else:
                    # It's a direct list of prediction dictionaries
                    predictions = inference_output
                    inference_output = {} # Clear to bypass dict check
            elif isinstance(first_item, list):
                # It's a nested list of predictions
                predictions = first_item
                inference_output = {}

        # 3. Extract keys if the output is a dictionary
        if isinstance(inference_output, dict):
            predictions = inference_output.get("predictions", predictions)
            image_meta = inference_output.get("image", image_meta)

        # 4. Clean and normalize the predictions
        clean_predictions = []
        for pred in predictions:
            # Standardize object formats
            if hasattr(pred, "model_dump"):
                pred = pred.model_dump()
            elif hasattr(pred, "dict"):
                pred = pred.dict()
            elif not isinstance(pred, dict):
                try:
                    pred = vars(pred)
                except Exception:
                    continue
            
            # Filter out invalid detections
            if (
                pred.get("x") is None or
                pred.get("y") is None or
                pred.get("width") is None or
                pred.get("height") is None or
                pred.get("confidence") is None
            ):
                continue

            # Fix class mappings
            if "class" not in pred:
                if "class_id" in pred and pred.get("class_id") is not None:
                    pred["class"] = CLASS_MAP.get(pred["class_id"], str(pred["class_id"]))
                else:
                    pred["class"] = "unknown"

            clean_predictions.append(pred)

        return {"predictions": clean_predictions, "image": image_meta}

    except Exception as e:
        # Prevents the entire loop from crashing on a badly formatted frame
        return {"predictions": [], "image": image_meta}
    # Handle batch output
    if isinstance(inference_output, list):
        if len(inference_output) == 0:
            # Provide safe fallback to prevent crashes on empty batches
            return {"predictions": [], "image": {"width": 1, "height": 1}}
        inference_output = inference_output

    # Convert to dict (Pydantic safe)
    if hasattr(inference_output, "model_dump"):
        inference_output = inference_output.model_dump()
    elif hasattr(inference_output, "dict"):
        inference_output = inference_output.dict()

    # EXTRACT BOTH PREDICTIONS AND IMAGE METADATA
    predictions = inference_output.get("predictions", [])
    image_meta = inference_output.get("image", {"width": 1920, "height": 1080}) 
    
    clean_predictions = []

    for pred in predictions:
        try:
            # --- FILTER INVALID DETECTIONS ---
            if (
                pred.get("x") is None or
                pred.get("y") is None or
                pred.get("width") is None or
                pred.get("height") is None or
                pred.get("confidence") is None
            ):
                continue

            # --- FIX CLASS FIELD ---
            if "class" not in pred:
                if "class_id" in pred and pred["class_id"] is not None:
                    pred["class"] = CLASS_MAP.get(
                        pred["class_id"],
                        str(pred["class_id"])
                    )
                else:
                    pred["class"] = "unknown"

            clean_predictions.append(pred)

        except Exception:
            continue

    # RETURN BOTH KEYS SO SUPERVISION CAN PROCESS RESOLUTION
    return {
        "predictions": clean_predictions, 
        "image": image_meta
    }    # Handle batch output
    if isinstance(inference_output, list):
        if len(inference_output) == 0:
            return {"predictions": []}
        inference_output = inference_output[0]

    # Convert to dict (Pydantic safe)
    if hasattr(inference_output, "model_dump"):
        inference_output = inference_output.model_dump()
    elif hasattr(inference_output, "dict"):
        inference_output = inference_output.dict()

    predictions = inference_output.get("predictions", [])
    clean_predictions = []

    for pred in predictions:
        try:
            # --- FILTER INVALID DETECTIONS ---
            if (
                pred.get("x") is None or
                pred.get("y") is None or
                pred.get("width") is None or
                pred.get("height") is None or
                pred.get("confidence") is None
            ):
                continue

            # --- FIX CLASS FIELD ---
            if "class" not in pred:
                if "class_id" in pred and pred["class_id"] is not None:
                    pred["class"] = CLASS_MAP.get(
                        pred["class_id"],
                        str(pred["class_id"])
                    )
                else:
                    pred["class"] = "unknown"

            clean_predictions.append(pred)

        except Exception:
            continue

    return {"predictions": clean_predictions}


print(f"✅ Starting Analysis on {VIDEO_INPUT_PATH}...")

# --- VIDEO SETUP ---
video_info = sv.VideoInfo.from_video_path(VIDEO_INPUT_PATH)

frames_generator = sv.get_video_frames_generator(
    source_path=VIDEO_INPUT_PATH,
    stride=FRAME_STRIDE
)

# --- PROCESS VIDEO ---
with sv.VideoSink(target_path=video_output_path, video_info=video_info) as sink:
    for frame_idx, frame in enumerate(frames_generator):
        try:
            # --- RUN INFERENCE ---
            raw_damage = damage_model.infer(frame)
            raw_license = license_model.infer(frame)

            # --- CLEAN OUTPUT ---
            damage_data = get_clean_dict(raw_damage)
            license_data = get_clean_dict(raw_license)

            # --- CONVERT TO DETECTIONS ---
            damage_detections = sv.Detections.from_inference(damage_data)
            damage_detections = damage_detections[
                damage_detections.confidence > CONFIDENCE_THRESHOLD
            ]

            license_detections = sv.Detections.from_inference(license_data)
            license_detections = license_detections[
                license_detections.confidence > CONFIDENCE_THRESHOLD
            ]

            # --- ANNOTATE FRAME ---
            annotated_frame = frame.copy()

            # Damage detections
            if len(damage_detections) > 0:
                annotated_frame = box_annotator.annotate(
                    scene=annotated_frame,
                    detections=damage_detections
                )
                annotated_frame = label_annotator.annotate(
                    scene=annotated_frame,
                    detections=damage_detections
                )

                # Save frame with damage
                cv2.imwrite(
                    os.path.join(frame_output_dir, f"frame_{frame_idx:05d}.jpg"),
                    annotated_frame
                )

            # License detections
            if len(license_detections) > 0:
                annotated_frame = box_annotator.annotate(
                    scene=annotated_frame,
                    detections=license_detections
                )
                annotated_frame = label_annotator.annotate(
                    scene=annotated_frame,
                    detections=license_detections
                )

            # Write to output video
            sink.write_frame(frame=annotated_frame)

            # Progress log
            if frame_idx % 10 == 0:
                print(f"Processing... frame index {frame_idx}")

        except Exception as e:
            print(f"❌ Error on frame {frame_idx}: {e}")
            continue

print("✨ Analysis Finished! Check the 'Video_Analysis' folder.")