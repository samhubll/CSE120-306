import os
import warnings
import logging

# 1. Block Roboflow/Inference specialized model warnings
os.environ["CORE_MODEL_SAM_ENABLED"] = "False"
os.environ["CORE_MODEL_SAM3_ENABLED"] = "False"
os.environ["CORE_MODEL_GAZE_ENABLED"] = "False"
os.environ["CORE_MODEL_YOLO_WORLD_ENABLED"] = "False"
os.environ["LOG_LEVEL"] = "ERROR"
# This stops the 'Out of Date' version check warning
os.environ["CHECK_INFERENCE_VERSION"] = "False" 

# 2. Suppress general Python/Library warnings (FutureWarnings, UserWarnings)
warnings.filterwarnings("ignore", category=FutureWarning)
warnings.filterwarnings("ignore", category=UserWarning)
warnings.filterwarnings("ignore", module="onnxruntime") # Silences the CUDA/Provider warnings

# 3. Mute the logging system for inference
logging.getLogger("inference").setLevel(logging.ERROR)

# --- NOW IMPORT THE REST ---
import cv2
import supervision as sv
import numpy as np
import datetime
from inference import get_model

# --- CONFIG ---
VIDEO_INPUT_PATH = r"C:\Users\kevin\Desktop\School\CSE 120\Image Set\Test Image Set\Cropped-1.mp4"
BASE_OUTPUT_DIR = r"C:\Users\kevin\Desktop\School\CSE 120\Image Set\Inbound_Evidence_Package"

DAMAGE_MODEL_ID = "trailer-damage-cf1wf/4"
LICENSE_MODEL_ID = "trailer-l9vad-7qr6p/2"
ROBOFLOW_API_KEY = "REDACTED_ROBOFLOW_KEY"

CONFIDENCE_THRESHOLD = 0.40
FRAME_STRIDE = 10
CLASS_MAP = {0: "damage", 1: "scratch", 2: "dent"}

# --- SETUP OUTPUT ---
frame_output_dir = os.path.join(BASE_OUTPUT_DIR, "IN_Event_Damage_Frames")
video_output_path = os.path.join(BASE_OUTPUT_DIR, "IN_Event_Annotated_Output.mp4")
os.makedirs(frame_output_dir, exist_ok=True)

# --- LOAD MODELS ---
damage_model = get_model(model_id=DAMAGE_MODEL_ID, api_key=ROBOFLOW_API_KEY)
license_model = get_model(model_id=LICENSE_MODEL_ID, api_key=ROBOFLOW_API_KEY)

# --- ANNOTATORS ---
box_annotator = sv.BoxAnnotator()
label_annotator = sv.LabelAnnotator()

def get_clean_dict(inference_output):
    if isinstance(inference_output, list):
        if len(inference_output) == 0: return {"predictions": []}
        inference_output = inference_output

    if hasattr(inference_output, "model_dump"):
        data = inference_output.model_dump()
    elif hasattr(inference_output, "dict"):
        data = inference_output.dict()
    elif isinstance(inference_output, dict):
        data = inference_output
    else:
        return {"predictions": []}

    predictions = data.get("predictions", [])
    clean_predictions = []
    for pred in predictions:
        p = pred if isinstance(pred, dict) else (pred.model_dump() if hasattr(pred, "model_dump") else {})
        if all(k in p for k in ("x", "y", "width", "height")):
            if "class" not in p:
                p["class"] = CLASS_MAP.get(p.get("class_id"), "unknown")
            clean_predictions.append(p)
    return {"predictions": clean_predictions}

# Clear Terminal for a clean start
os.system('cls' if os.name == 'nt' else 'clear')
print("-" * 50)
print(f"🚀 EVIDENCE GENERATOR: [INBOUND EVENT]")
print(f"📂 SAVING TO: {BASE_OUTPUT_DIR}")
print("-" * 50)

# --- VIDEO SETUP ---
video_info = sv.VideoInfo.from_video_path(VIDEO_INPUT_PATH)
frames_generator = sv.get_video_frames_generator(source_path=VIDEO_INPUT_PATH, stride=FRAME_STRIDE)

# --- PROCESS VIDEO ---
with sv.VideoSink(target_path=video_output_path, video_info=video_info) as sink:
    for frame_idx, frame in enumerate(frames_generator):
        try:
            raw_damage = damage_model.infer(frame)
            raw_license = license_model.infer(frame)

            damage_data = get_clean_dict(raw_damage)
            license_data = get_clean_dict(raw_license)

            damage_detections = sv.Detections.from_inference(damage_data)
            damage_detections = damage_detections[damage_detections.confidence > CONFIDENCE_THRESHOLD]

            license_detections = sv.Detections.from_inference(license_data)
            license_detections = license_detections[license_detections.confidence > CONFIDENCE_THRESHOLD]

            annotated_frame = frame.copy()

            # Visual Watermarks
            timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            cv2.putText(annotated_frame, "EVENT: INBOUND", (50, 60), 
                        cv2.FONT_HERSHEY_SIMPLEX, 1.5, (0, 0, 255), 3, cv2.LINE_AA)
            cv2.putText(annotated_frame, f"TS: {timestamp}", (50, 110), 
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 255, 255), 2, cv2.LINE_AA)

            if len(damage_detections) > 0:
                annotated_frame = box_annotator.annotate(scene=annotated_frame, detections=damage_detections)
                annotated_frame = label_annotator.annotate(scene=annotated_frame, detections=damage_detections)
                cv2.imwrite(os.path.join(frame_output_dir, f"IN_EVENT_{frame_idx:05d}.jpg"), annotated_frame)

            if len(license_detections) > 0:
                annotated_frame = box_annotator.annotate(scene=annotated_frame, detections=license_detections)
                annotated_frame = label_annotator.annotate(scene=annotated_frame, detections=license_detections)

            sink.write_frame(frame=annotated_frame)

            if frame_idx % 10 == 0:
                print(f"📦 Processing... Frame: {frame_idx}")

        except Exception as e:
            # We keep this print so you know if something actually breaks
            print(f"❌ Critical Error on frame {frame_idx}: {e}")
            continue

print("-" * 50)
print(f"✨ SUCCESS: Check the folder for your Inbound Evidence Package.")
print("-" * 50)