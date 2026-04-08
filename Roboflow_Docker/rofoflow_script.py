import os
import cv2
import json
import shutil
import warnings
import logging
import traceback
import numpy as np
import supervision as sv
import easyocr
from inference import get_model

# --- 1. SYSTEM SETUP ---
os.environ["CORE_MODEL_SAM_ENABLED"] = "False"
os.environ["CORE_MODEL_GAZE_ENABLED"] = "False"
os.environ["CORE_MODEL_YOLO_WORLD_ENABLED"] = "False"
os.environ["LOG_LEVEL"] = "ERROR"
warnings.filterwarnings("ignore")
logging.getLogger("inference").setLevel(logging.ERROR)

# --- 2. CONFIGURATION ---
ROOT_DIR = r"C:\Users\kevin\Desktop\School\CSE 120\datasetv1"

VIDEO_INPUT = os.path.join(ROOT_DIR, "Cropped-1.mp4")
BASE_OUT = os.path.join(os.path.dirname(ROOT_DIR), "Inbound_Evidence_Package")
IMAGE_OUT = os.path.join(BASE_OUT, "Annotated_Images")
VIDEO_OUT_FOLDER = os.path.join(BASE_OUT, "Annotated_Videos")
JSON_CACHE = os.path.join(BASE_OUT, "Detection_Results_Cache")

DAMAGE_MODEL_ID = "trailer-damage-cf1wf/4"
LICENSE_MODEL_ID = "trailer-l9vad-7qr6p/2"
ROBOFLOW_API_KEY = "REDACTED_ROBOFLOW_KEY"

CONFIDENCE_THRESHOLD = 0.40
FRAME_STRIDE = 10

# --- 3. INITIALIZE ---
for folder in [IMAGE_OUT, VIDEO_OUT_FOLDER, JSON_CACHE]:
    os.makedirs(folder, exist_ok=True)

damage_model = get_model(model_id=DAMAGE_MODEL_ID, api_key=ROBOFLOW_API_KEY)
license_model = get_model(model_id=LICENSE_MODEL_ID, api_key=ROBOFLOW_API_KEY)
reader = easyocr.Reader(['en'], gpu=True)

box_annotator = sv.BoxAnnotator()
label_annotator = sv.LabelAnnotator()

# --- HELPERS ---

def sanitize_predictions(predictions, model_name="unknown"):
    cleaned = []
    for pred in predictions:
        pred = pred.copy()

        if "class_name" in pred and "class" not in pred:
            pred["class"] = pred["class_name"]

        if pred.get("class_id") is None:
            pred["class_id"] = 0

        for key in ["tracker_id", "track_id", "tracker"]:
            if key in pred and pred[key] is None:
                del pred[key]

        cleaned.append(pred)

    return cleaned


def safe_infer(model, frame):
    """Handles both list and single inference outputs."""
    result = model.infer(frame)
    return result[0].dict() if isinstance(result, list) else result.dict()


def process_frame_logic(frame, img_name="frame"):
    # --- Inference ---
    dmg_res = safe_infer(damage_model, frame)
    lic_res = safe_infer(license_model, frame)

    # --- Clean Predictions ---
    dmg_res["predictions"] = sanitize_predictions(dmg_res.get("predictions", []), "damage")
    lic_res["predictions"] = sanitize_predictions(lic_res.get("predictions", []), "license")

    # --- Convert to Supervision Detections ---
    dmg_dets = sv.Detections.from_inference(dmg_res)
    dmg_dets = dmg_dets[dmg_dets.confidence > CONFIDENCE_THRESHOLD]

    lic_dets = sv.Detections.from_inference(lic_res)
    lic_dets = lic_dets[lic_dets.confidence > CONFIDENCE_THRESHOLD]

    annotated_frame = frame.copy()
    has_damage = len(dmg_dets) > 0

    # --- DAMAGE ANNOTATION ---
    if has_damage:
        if dmg_dets.class_id is None or dmg_dets.class_id.dtype == object:
            dmg_dets.class_id = np.zeros(len(dmg_dets), dtype=int)

        annotated_frame = box_annotator.annotate(scene=annotated_frame, detections=dmg_dets)
        annotated_frame = label_annotator.annotate(scene=annotated_frame, detections=dmg_dets)

    # --- LICENSE + OCR ---
    if len(lic_dets) > 0:
        if lic_dets.class_id is None or lic_dets.class_id.dtype == object:
            lic_dets.class_id = np.zeros(len(lic_dets), dtype=int)

        annotated_frame = box_annotator.annotate(scene=annotated_frame, detections=lic_dets)
        annotated_frame = label_annotator.annotate(scene=annotated_frame, detections=lic_dets)

        h, w = frame.shape[:2]

        for i in range(len(lic_dets)):
            try:
                xyxy = lic_dets.xyxy[i]

                # --- FIX: robust bbox handling ---
                xyxy = np.array(xyxy).flatten()
                if len(xyxy) != 4:
                    continue

                x1, y1, x2, y2 = xyxy.astype(int)

                # Clamp
                x1 = max(0, x1)
                y1 = max(0, y1)
                x2 = min(w, x2)
                y2 = min(h, y2)

                if x2 <= x1 or y2 <= y1:
                    continue

                roi = frame[y1:y2, x1:x2]
                if roi.size == 0:
                    continue

                class_name = lic_dets.data['class_name'][i]

                # OCR safely
                try:
                    ocr_text = reader.readtext(roi, detail=0)
                    if ocr_text:
                        print(f"    READ {class_name.upper()}: {' '.join(ocr_text)}")
                except Exception as e:
                    print(f"⚠️ OCR failed: {e}")

            except Exception as e:
                print(f"⚠️ Skipping bad detection: {e}")

    return annotated_frame, {"damage": dmg_res, "license": lic_res}, has_damage


# --- IMAGE ANALYSIS ---

def run_image_analysis():
    print(f"\n📸 RUNNING IMAGE ANALYSIS...")
    valid_exts = ('.jpg', '.jpeg', '.png')
    images = [f for f in os.listdir(ROOT_DIR) if f.lower().endswith(valid_exts)]

    stats = {"damaged": 0, "clean": 0}

    for img_file in images:
        try:
            img_path = os.path.join(ROOT_DIR, img_file)
            frame = cv2.imread(img_path)
            if frame is None:
                continue

            processed, data, has_damage = process_frame_logic(frame, img_file)

            # Save JSON
            cache_path = os.path.join(JSON_CACHE, f"{os.path.splitext(img_file)[0]}.json")
            with open(cache_path, 'w') as f:
                json.dump(data, f, indent=4)

            # Save Image
            prefix = "DAMAGE_" if has_damage else "CLEAN_"
            cv2.imwrite(os.path.join(IMAGE_OUT, f"{prefix}{img_file}"), processed)

            if has_damage:
                stats["damaged"] += 1
            else:
                stats["clean"] += 1

            print(f"{'🚨' if has_damage else '✅'} Processed {img_file}")

        except Exception as e:
            print(f"❌ Error in {img_file}: {e}")

    print(f"\nSummary: Damaged: {stats['damaged']} | Clean: {stats['clean']}")


# --- VIDEO ANALYSIS ---

def run_video_analysis():
    if not os.path.exists(VIDEO_INPUT):
        print(f"❌ Video not found: {VIDEO_INPUT}")
        return

    print(f"\n🎬 RUNNING VIDEO ANALYSIS...")

    v_info = sv.VideoInfo.from_video_path(VIDEO_INPUT)
    v_out = os.path.join(VIDEO_OUT_FOLDER, "Annotated_Inbound_Video.mp4")

    gen = sv.get_video_frames_generator(source_path=VIDEO_INPUT, stride=FRAME_STRIDE)

    with sv.VideoSink(target_path=v_out, video_info=v_info) as sink:
        for idx, frame in enumerate(gen):
            processed, _, _ = process_frame_logic(frame, f"Frame_{idx}")
            sink.write_frame(frame=processed)

            if idx % 10 == 0:
                print(f"📝 Video Progress: Frame {idx}...")


# --- MAIN ---

if __name__ == "__main__":
    os.system('cls' if os.name == 'nt' else 'clear')

    print("=" * 60)
    print("      CSE 120: INBOUND EVIDENCE GENERATOR + OCR")
    print("=" * 60)
    print("1. Video Analysis\n2. Image Analysis\n3. Run Both")

    choice = input("\nChoice: ")

    if choice in ['1', '3']:
        run_video_analysis()

    if choice in ['2', '3']:
        run_image_analysis()

    print("\n✨ DONE. Check Inbound_Evidence_Package.")