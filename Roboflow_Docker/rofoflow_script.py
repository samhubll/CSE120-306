import os
import cv2
import json
import warnings
import shutil
import logging
import numpy as np
import supervision as sv
import easyocr
from inference import get_model
from flask import Flask, Response
import threading
import time
from dotenv import load_dotenv



# --- 1. SYSTEM SETUP ---
os.environ["CORE_MODEL_SAM_ENABLED"] = "False"
os.environ["CORE_MODEL_GAZE_ENABLED"] = "False"
os.environ["CORE_MODEL_YOLO_WORLD_ENABLED"] = "False"
os.environ["LOG_LEVEL"] = "ERROR"
warnings.filterwarnings("ignore")
logging.getLogger("inference").setLevel(logging.ERROR)

# --- 2. CONFIGURATION ---
load_dotenv()

ROOT_DIR = "/workspaces/S26-CSE-306/datasetv1"

VIDEO_INPUT = "/workspaces/S26-CSE-306/videoset/trailertrim.mp4"
BASE_OUT = os.path.join(os.path.dirname(ROOT_DIR), "Inbound_Evidence_Package")
IMAGE_OUT = os.path.join(BASE_OUT, "Annotated_Images")
VIDEO_OUT_FOLDER = os.path.join(BASE_OUT, "Annotated_Videos")
JSON_CACHE = os.path.join(BASE_OUT, "Detection_Results_Cache")

DAMAGE_MODEL_ID = "trailer-damage-cf1wf/4"
LICENSE_MODEL_ID = "trailer-l9vad-7qr6p/2"
ROBOFLOW_API_KEY = os.getenv("ROBOFLOW_API_KEY") # put your Roboflow API key in a .env file or set it as an environment variable

CONFIDENCE_THRESHOLD = 0.2 # you can adjust this threshold to be more or less strict on detections (0.2 is a good starting point for recall, but you can increase it if you want higher precision, however we want false positives in this use case)

# motion settings
MOTION_MIN_AREA = 2500
SAMPLE_EVERY_SECONDS = 10
MOTION_RESET_FRAMES = 15

# --- 3. INITIALIZE ---
for folder in [IMAGE_OUT, VIDEO_OUT_FOLDER, JSON_CACHE]:
    os.makedirs(folder, exist_ok=True)

damage_model = get_model(model_id=DAMAGE_MODEL_ID, api_key=ROBOFLOW_API_KEY)
license_model = get_model(model_id=LICENSE_MODEL_ID, api_key=ROBOFLOW_API_KEY)
reader = easyocr.Reader(['en'], gpu=True)

box_annotator = sv.BoxAnnotator()
label_annotator = sv.LabelAnnotator()

app = Flask(__name__)

latest_frame = None
frame_lock = threading.Lock()
processing_done = False
last_damage_frame = None
last_damage_crop = None

panel_state = {
    "trailer_number": "NONE",
    "license_plate": "NONE",
    "damage_status": "NO DAMAGE",
    "time_seconds": 0.0
}

# Global truck memory
truck_registry = {}
unknown_truck_counter = 0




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

def draw_side_panel(frame, panel_data, damage_preview=None):
    panel_width = 380
    h, w = frame.shape[:2]

    output = np.zeros((h, w + panel_width, 3), dtype=np.uint8)
    output[:, :w] = frame
    output[:, w:] = (30, 30, 30)

    x = w + 20
    y = 40
    line_gap = 45

    cv2.putText(output, "TRUCK STATUS", (x, y),
                cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)
    y += 45

    damage_color = (0, 0, 255) if panel_data["damage_status"] == "DAMAGE" else (0, 255, 0)

    cv2.putText(output, "Trailer #:", (x, y),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, (200, 200, 200), 2)
    y += 28
    cv2.putText(output, str(panel_data["trailer_number"]), (x, y),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 2)
    y += line_gap

    cv2.putText(output, "License Plate:", (x, y),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, (200, 200, 200), 2)
    y += 28
    cv2.putText(output, str(panel_data["license_plate"]), (x, y),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 2)
    y += line_gap

    cv2.putText(output, "Status:", (x, y),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, (200, 200, 200), 2)
    y += 28
    cv2.putText(output, str(panel_data["damage_status"]), (x, y),
                cv2.FONT_HERSHEY_SIMPLEX, 0.85, damage_color, 3)
    y += line_gap

    cv2.putText(output, "Time:", (x, y),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, (200, 200, 200), 2)
    y += 28
    cv2.putText(output, f"{panel_data['time_seconds']:.1f}s", (x, y),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 2)
    y += 55

    cv2.putText(output, "LAST DAMAGE FRAME", (x, y),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
    y += 15

    preview_top = y + 10
    preview_left = x
    preview_width = panel_width - 40
    preview_height = 220

    cv2.rectangle(
        output,
        (preview_left, preview_top),
        (preview_left + preview_width, preview_top + preview_height),
        (180, 180, 180),
        2
    )

    if damage_preview is not None:
        dmg_h, dmg_w = damage_preview.shape[:2]

        scale = min(preview_width / dmg_w, preview_height / dmg_h)
        new_w = max(1, int(dmg_w * scale))
        new_h = max(1, int(dmg_h * scale))

        resized = cv2.resize(damage_preview, (new_w, new_h))

        x_offset = preview_left + (preview_width - new_w) // 2
        y_offset = preview_top + (preview_height - new_h) // 2

        output[y_offset:y_offset + new_h, x_offset:x_offset + new_w] = resized
    else:
        cv2.putText(output, "No damage frame", (preview_left + 35, preview_top + 120),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (180, 180, 180), 2)

    return output


def safe_infer(model, frame):
    result = model.infer(frame)
    return result[0].dict() if isinstance(result, list) else result.dict()


def normalize_text(text):
    return "".join(ch for ch in str(text).upper() if ch.isalnum())


def safe_filename_part(text):
    return "".join(ch if ch.isalnum() or ch in ("_", "-") else "_" for ch in str(text))


def build_truck_id(trailer_numbers, license_plates, event_id, frame_idx):
    global unknown_truck_counter

    trailer_numbers = [normalize_text(t) for t in trailer_numbers if normalize_text(t)]
    license_plates = [normalize_text(t) for t in license_plates if normalize_text(t)]

    if trailer_numbers and license_plates:
        return f"{trailer_numbers[0]}__{license_plates[0]}"

    if trailer_numbers:
        return trailer_numbers[0]

    if license_plates:
        return license_plates[0]

    unknown_truck_counter += 1
    return f"UNKNOWN_{event_id}_{frame_idx}_{unknown_truck_counter}"


def update_truck_registry(truck_id, trailer_numbers, license_plates, has_damage, frame_idx, image_path):
    if truck_id not in truck_registry:
        truck_registry[truck_id] = {
            "truck_id": truck_id,
            "trailer_numbers": [],
            "license_plates": [],
            "damage_detected": False,
            "frames": [],
            "images": []
        }

    entry = truck_registry[truck_id]

    for t in trailer_numbers:
        norm_t = normalize_text(t)
        if norm_t and norm_t not in entry["trailer_numbers"]:
            entry["trailer_numbers"].append(norm_t)

    for p in license_plates:
        norm_p = normalize_text(p)
        if norm_p and norm_p not in entry["license_plates"]:
            entry["license_plates"].append(norm_p)

    if has_damage:
        entry["damage_detected"] = True

    entry["frames"].append(frame_idx)
    entry["images"].append(image_path)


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

    ocr_license_plates = []
    ocr_trailer_numbers = []

    # DAMAGE
    if len(dmg_dets) > 0:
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
                xyxy = np.array(lic_dets.xyxy[i]).flatten()
                if len(xyxy) != 4:
                    continue

                x1, y1, x2, y2 = xyxy.astype(int)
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
                    text_found = " ".join(ocr_text).strip()

                    if text_found:
                        print(f"    READ {class_name.upper()}: {text_found}")

                        if class_name == "license_plate":
                            ocr_license_plates.append(text_found)
                        elif class_name == "trailer_number":
                            ocr_trailer_numbers.append(text_found)

                except Exception as e:
                    print(f"⚠️ OCR failed: {e}")

            except Exception as e:
                print(f"⚠️ Skipping bad detection: {e}")

    # big status label
    status_text = "DAMAGE" if has_damage else "CLEAN"
    status_color = (0, 0, 255) if has_damage else (0, 255, 0)

    cv2.rectangle(annotated_frame, (20, 20), (260, 90), status_color, -1)
    cv2.putText(
        annotated_frame,
        status_text,
        (40, 70),
        cv2.FONT_HERSHEY_SIMPLEX,
        1.4,
        (255, 255, 255),
        3
    )

    return annotated_frame, {
        "damage": dmg_res,
        "license": lic_res,
        "ocr_license_plates": ocr_license_plates,
        "ocr_trailer_numbers": ocr_trailer_numbers
    }, has_damage


def detect_motion(prev_gray, frame, min_area=MOTION_MIN_AREA):
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    gray = cv2.GaussianBlur(gray, (21, 21), 0)

    if prev_gray is None:
        return gray, False

    frame_delta = cv2.absdiff(prev_gray, gray)
    thresh = cv2.threshold(frame_delta, 25, 255, cv2.THRESH_BINARY)[1]
    thresh = cv2.dilate(thresh, None, iterations=2)

    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    motion_found = False
    for contour in contours:
        if cv2.contourArea(contour) >= min_area:
            motion_found = True
            break

    return gray, motion_found

def generate_live_stream():
    global latest_frame, processing_done

    while True:
        with frame_lock:
            frame = None if latest_frame is None else latest_frame.copy()

        if frame is None:
            if processing_done:
                break
            time.sleep(0.03)
            continue

        ok, buffer = cv2.imencode(".jpg", frame)
        if not ok:
            time.sleep(0.01)
            continue

        yield (
            b"--frame\r\n"
            b"Content-Type: image/jpeg\r\n\r\n" +
            buffer.tobytes() +
            b"\r\n"
        )


@app.route("/")
def index():
    return """
    <html>
      <head><title>Live Damage Preview</title></head>
      <body style="background:#111;color:white;font-family:Arial;">
        <h2>Live Damage Detection Preview</h2>
        <img src="/live" width="1000" />
      </body>
    </html>
    """


@app.route("/live")
def live():
    return Response(
        generate_live_stream(),
        mimetype="multipart/x-mixed-replace; boundary=frame"
    )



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

            truck_id = build_truck_id(
                data["ocr_trailer_numbers"],
                data["ocr_license_plates"],
                event_id=0,
                frame_idx=0
            )

            safe_id = safe_filename_part(truck_id)

            cache_path = os.path.join(JSON_CACHE, f"{safe_id}_{os.path.splitext(img_file)[0]}.json")
            with open(cache_path, 'w') as f:
                json.dump(data, f, indent=4)

            prefix = "RED_DAMAGE_" if has_damage else "GREEN_CLEAN_"
            image_out_path = os.path.join(IMAGE_OUT, f"{prefix}{safe_id}_{img_file}")
            cv2.imwrite(image_out_path, processed)

            update_truck_registry(
                truck_id=truck_id,
                trailer_numbers=data["ocr_trailer_numbers"],
                license_plates=data["ocr_license_plates"],
                has_damage=has_damage,
                frame_idx=0,
                image_path=image_out_path
            )

            if has_damage:
                stats["damaged"] += 1
            else:
                stats["clean"] += 1

            print(f"{'🚨' if has_damage else '✅'} Processed {img_file} as {truck_id}")

        except Exception as e:
            print(f"❌ Error in {img_file}: {e}")

    registry_path = os.path.join(JSON_CACHE, "truck_registry.json")
    with open(registry_path, "w") as f:
        json.dump(truck_registry, f, indent=4)

    print(f"\nSummary: Damaged: {stats['damaged']} | Clean: {stats['clean']}")
    print(f"Truck registry saved to: {registry_path}")


# --- VIDEO ANALYSIS WITH MOTION + 10-SECOND SLICES ---

def run_video_analysis():
    global latest_frame, processing_done, last_damage_frame, last_damage_crop
    if not os.path.exists(VIDEO_INPUT):
        print(f"❌ Video not found: {VIDEO_INPUT}")
        return

    print(f"\n🎬 RUNNING VIDEO ANALYSIS WITH MOTION DETECTION...")

    cap = cv2.VideoCapture(VIDEO_INPUT)
    if not cap.isOpened():
        print(f"❌ Could not open video: {VIDEO_INPUT}")
        return

    fps = cap.get(cv2.CAP_PROP_FPS)
    if not fps or fps <= 0:
        fps = 30.0

    sample_interval_frames = max(1, int(fps * SAMPLE_EVERY_SECONDS))

    prev_gray = None
    frame_idx = 0
    motion_active = False
    frames_since_motion = 0
    next_sample_frame = None
    event_id = 0

    stats = {"damaged": 0, "clean": 0, "saved_samples": 0}

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        preview_frame = frame.copy()
        cv2.putText(
            preview_frame,
            f"Frame: {frame_idx}",
            (20, 130),
            cv2.FONT_HERSHEY_SIMPLEX,
            1.0,
            (255, 255, 255),
            2
        )
        preview_frame = draw_side_panel(preview_frame, panel_state, last_damage_crop)

        with frame_lock:
            latest_frame = preview_frame

        current_gray, motion_found = detect_motion(prev_gray, frame)
        prev_gray = current_gray

        if motion_found:
            if not motion_active:
                motion_active = True
                event_id += 1
                next_sample_frame = frame_idx
                print(f"🚶 Motion started at frame {frame_idx} (event {event_id})")

            frames_since_motion = 0
        else:
            if motion_active:
                frames_since_motion += 1
                if frames_since_motion >= MOTION_RESET_FRAMES:
                    motion_active = False
                    next_sample_frame = None
                    print(f"🛑 Motion ended near frame {frame_idx} (event {event_id})")

        if motion_active and next_sample_frame is not None and frame_idx >= next_sample_frame:
            try:
                processed, data, has_damage = process_frame_logic(
                    frame,
                    f"event{event_id}_frame{frame_idx}"
                )

                time_seconds = frame_idx / fps

                truck_id = build_truck_id(
                    data["ocr_trailer_numbers"],
                    data["ocr_license_plates"],
                    event_id=event_id,
                    frame_idx=frame_idx
                )

                panel_state["trailer_number"] = data["ocr_trailer_numbers"][0] if data["ocr_trailer_numbers"] else "NONE"
                panel_state["license_plate"] = data["ocr_license_plates"][0] if data["ocr_license_plates"] else "NONE"
                panel_state["damage_status"] = "DAMAGE" if has_damage else "NO DAMAGE"
                panel_state["time_seconds"] = round(time_seconds, 2)


                if has_damage:
                    last_damage_crop = processed.copy()   # annotated frame only, no side panel yet

                processed = draw_side_panel(processed, panel_state, last_damage_crop)

                with frame_lock:
                    latest_frame = processed.copy()

                stamp = f"{time_seconds:.1f}s".replace(".", "_")

                prefix = "RED_DAMAGE" if has_damage else "GREEN_CLEAN"
                safe_id = safe_filename_part(truck_id)
                base_name = f"{prefix}_{safe_id}_event{event_id}_frame{frame_idx}_{stamp}"

                image_path = os.path.join(IMAGE_OUT, f"{base_name}.jpg")
                json_path = os.path.join(JSON_CACHE, f"{base_name}.json")

                enriched_data = {
                    **data,
                    "truck_id": truck_id,
                    "frame_idx": frame_idx,
                    "time_seconds": round(time_seconds, 2),
                    "damage_detected": has_damage
                }

                cv2.imwrite(image_path, processed)
                with open(json_path, "w") as f:
                    json.dump(enriched_data, f, indent=4)

                update_truck_registry(
                    truck_id=truck_id,
                    trailer_numbers=data["ocr_trailer_numbers"],
                    license_plates=data["ocr_license_plates"],
                    has_damage=has_damage,
                    frame_idx=frame_idx,
                    image_path=image_path
                )

                stats["saved_samples"] += 1
                if has_damage:
                    stats["damaged"] += 1
                    print(f"🚨 Saved damage sample for {truck_id}: {base_name}.jpg")
                else:
                    stats["clean"] += 1
                    print(f"✅ Saved clean sample for {truck_id}: {base_name}.jpg")

                next_sample_frame += sample_interval_frames

            except Exception as e:
                print(f"❌ Error processing motion sample at frame {frame_idx}: {e}")

        if frame_idx % int(max(1, fps)) == 0:
            print(f"📝 Progress: frame {frame_idx}")

        frame_idx += 1

    cap.release()

    registry_path = os.path.join(JSON_CACHE, "truck_registry.json")
    with open(registry_path, "w") as f:
        json.dump(truck_registry, f, indent=4)

    print("\n✨ VIDEO ANALYSIS COMPLETE")
    print(f"Saved samples: {stats['saved_samples']}")
    print(f"Damaged samples: {stats['damaged']}")
    print(f"Clean samples: {stats['clean']}")
    print(f"Truck registry saved to: {registry_path}")
    global processing_done
    processing_done = True


# --- MAIN ---

if __name__ == "__main__":
    os.system('cls' if os.name == 'nt' else 'clear')

    flask_thread = threading.Thread(
        target=lambda: app.run(host="0.0.0.0", port=5001, debug=False, use_reloader=False),
        daemon=True
    )
    flask_thread.start()

    print("=" * 60)
    print("   CSE 120: MOTION-TRIGGERED DAMAGE IMAGE SAMPLER")
    print("=" * 60)
    print("Live preview: http://127.0.0.1:5001")
    print("1. Video Analysis")
    print("2. Image Analysis")
    print("3. Run Both")

    choice = input("\nChoice: ")

    if choice in ['1', '3']:
        run_video_analysis()

    if choice in ['2', '3']:
        run_image_analysis()

    print("\n✨ DONE. Check Inbound_Evidence_Package.")