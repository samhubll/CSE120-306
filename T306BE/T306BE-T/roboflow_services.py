import os
import json
import time
import warnings
import logging

import cv2
import numpy as np
import supervision as sv
import easyocr
from inference import get_model
from dotenv import load_dotenv

# --- System setup ---
os.environ["CORE_MODEL_SAM_ENABLED"] = "False"
os.environ["CORE_MODEL_SAM3_ENABLED"] = "False"
os.environ["CORE_MODEL_GAZE_ENABLED"] = "False"
os.environ["CORE_MODEL_YOLO_WORLD_ENABLED"] = "False"
os.environ["LOG_LEVEL"] = "ERROR"

warnings.filterwarnings("ignore") #
logging.getLogger("inference").setLevel(logging.ERROR)

load_dotenv()

# --- Config ---
# DAMAGE_MODEL_ID = "trailer-damage-cf1wf/4"
DAMAGE_MODEL_ID = "trailer-damage-detection/1" # New model with higher F1 score
LICENSE_MODEL_ID = "trailer-l9vad-7qr6p/2"
ROBOFLOW_API_KEY = os.getenv("ROBOFLOW_API_KEY") # put your Roboflow API key in a .env file or set it as an environment variable

CONFIDENCE_THRESHOLD = 0.20
MOTION_MIN_AREA = 2500
SAMPLE_EVERY_SECONDS = 10
MOTION_RESET_FRAMES = 15
ENABLE_OCR = False

# --- Lazy globals ---
damage_model = None
license_model = None
reader = None
unknown_truck_counter = 0

box_annotator = sv.BoxAnnotator()
label_annotator = sv.LabelAnnotator()


def get_damage_model():
    global damage_model
    if damage_model is None:
        damage_model = get_model(
            model_id=DAMAGE_MODEL_ID,
            api_key=ROBOFLOW_API_KEY
        )
    return damage_model


def get_license_model():
    global license_model
    if license_model is None:
        license_model = get_model(
            model_id=LICENSE_MODEL_ID,
            api_key=ROBOFLOW_API_KEY
        )
    return license_model


def get_reader():
    global reader
    if reader is None:
        reader = easyocr.Reader(["en"], gpu=True)
    return reader


def filter_predictions(predictions, threshold=CONFIDENCE_THRESHOLD):
    return [p for p in predictions if p.get("confidence", 0) >= threshold]


def extract_predictions(results):
    predictions = []
    if isinstance(results, list):
        for r in results:
            if hasattr(r, "predictions"):
                predictions.extend([p.dict() for p in r.predictions])
            elif hasattr(r, "dict"):
                predictions.extend(r.dict().get("predictions", []))
    elif hasattr(results, "dict"):
        predictions = results.dict().get("predictions", [])
    return predictions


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


def update_truck_registry(
    truck_registry,
    truck_id,
    trailer_numbers,
    license_plates,
    has_damage,
    frame_idx,
    image_path
):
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
    entry["images"].append(os.path.basename(image_path))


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


def process_frame_logic(frame):
    damage_model = get_damage_model()
    license_model = get_license_model()
    reader = get_reader() if ENABLE_OCR else None

    # Define the classes that should trigger a "Damage" status
    # Includes your "lazy naming" numeric classes as requested
    DAMAGE_TYPES = [
        "0", "1", "2", "bonnet-dent", "damage", "dent", 
        "doorouter-dent", "doorouter-scratch", "fender-dent", "front-bumper-dent", 
        "front-bumper-scratch", "Front-Windscreen-Damage", "Headlight-Damage", 
        "hole", "Major-Rear-Bumper-Dent", "medium-Bodypanel-Dent", "paint-chip", 
        "paint-trace", "pillar-dent", "quaterpanel-dent", "rear-bumper-dent", 
        "rear-bumper-scratch", "Rear-windscreen-Damage", "roof-dent", 
        "RunningBoard-Dent", "Sidemirror-Damage", "Signlight-Damage", "Taillight-Damage"
    ]

    dmg_res = safe_infer(damage_model, frame)
    lic_res = safe_infer(license_model, frame)

    dmg_res["predictions"] = sanitize_predictions(dmg_res.get("predictions", []), "damage")
    lic_res["predictions"] = sanitize_predictions(lic_res.get("predictions", []), "license")

    # Filter damage detections by confidence AND allowed class names
    dmg_dets = sv.Detections.from_inference(dmg_res)
    if len(dmg_dets) > 0:
        # Create a mask to only keep detections found in our DAMAGE_TYPES list
        mask = np.array([str(name) in DAMAGE_TYPES for name in dmg_dets.data.get('class_name', [])])
        dmg_dets = dmg_dets[mask & (dmg_dets.confidence > CONFIDENCE_THRESHOLD)]

    lic_dets = sv.Detections.from_inference(lic_res)
    lic_dets = lic_dets[lic_dets.confidence > CONFIDENCE_THRESHOLD]

    annotated_frame = frame.copy()
    has_damage = len(dmg_dets) > 0

    ocr_license_plates = []
    ocr_trailer_numbers = []

    # Draw Damage Detections
    if len(dmg_dets) > 0:
        if dmg_dets.class_id is None or dmg_dets.class_id.dtype == object:
            dmg_dets.class_id = np.zeros(len(dmg_dets), dtype=int)
        annotated_frame = box_annotator.annotate(scene=annotated_frame, detections=dmg_dets)
        annotated_frame = label_annotator.annotate(scene=annotated_frame, detections=dmg_dets)

    # Draw License Detections & OCR
    # Draw License Detections & optional OCR
    if len(lic_dets) > 0:
        if lic_dets.class_id is None or lic_dets.class_id.dtype == object:
            lic_dets.class_id = np.zeros(len(lic_dets), dtype=int)

        annotated_frame = box_annotator.annotate(scene=annotated_frame, detections=lic_dets)
        annotated_frame = label_annotator.annotate(scene=annotated_frame, detections=lic_dets)

        if ENABLE_OCR:
            h, w = frame.shape[:2]
            class_names = lic_dets.data.get("class_name", [])

            for i in range(len(lic_dets)):
                try:
                    if i >= len(class_names):
                        continue

                    xyxy = np.array(lic_dets.xyxy[i]).flatten()
                    if len(xyxy) != 4:
                        continue

                    x1, y1, x2, y2 = xyxy.astype(int)
                    roi = frame[max(0, y1):min(h, y2), max(0, x1):min(w, x2)]

                    if roi.size > 0:
                        ocr_text = reader.readtext(roi, detail=0)
                        text_found = " ".join(ocr_text).strip()

                        if text_found:
                            if class_names[i] == "license_plate":
                                ocr_license_plates.append(text_found)
                            elif class_names[i] == "trailer_number":
                                ocr_trailer_numbers.append(text_found)
                except Exception:
                    pass

    status_text = "DAMAGE" if has_damage else "CLEAN"
    status_color = (0, 0, 255) if has_damage else (0, 255, 0)

    cv2.rectangle(annotated_frame, (20, 20), (260, 90), status_color, -1)
    cv2.putText(annotated_frame, status_text, (40, 70), cv2.FONT_HERSHEY_SIMPLEX, 1.4, (255, 255, 255), 3)

    return annotated_frame, {
        "damage": dmg_res,
        "license": lic_res,
        "ocr_license_plates": ocr_license_plates,
        "ocr_trailer_numbers": ocr_trailer_numbers
    }, has_damage


def analyze_uploaded_image(image_path):
    start = time.time()
    
    # Re-using the same list logic for consistency
    DAMAGE_TYPES = [
        "0", "1", "2", "bonnet-dent", "damage", "dent", 
        "doorouter-dent", "doorouter-scratch", "fender-dent", "front-bumper-dent", 
        "front-bumper-scratch", "Front-Windscreen-Damage", "Headlight-Damage", 
        "hole", "Major-Rear-Bumper-Dent", "medium-Bodypanel-Dent", "paint-chip", 
        "paint-trace", "pillar-dent", "quaterpanel-dent", "rear-bumper-dent", 
        "rear-bumper-scratch", "Rear-windscreen-Damage", "roof-dent", 
        "RunningBoard-Dent", "Sidemirror-Damage", "Signlight-Damage", "Taillight-Damage"
    ]

    damage_results = get_damage_model().infer(image_path)
    license_results = get_license_model().infer(image_path)

    # Sanitize and Filter based on your NEW multi-class list
    raw_damage_preds = sanitize_predictions(extract_predictions(damage_results), "damage")
    damage_predictions = [
        p for p in raw_damage_preds 
        if str(p.get("class")) in DAMAGE_TYPES and p.get("confidence", 0) >= CONFIDENCE_THRESHOLD
    ]

    license_predictions = filter_predictions(
        sanitize_predictions(extract_predictions(license_results), "license"),
        CONFIDENCE_THRESHOLD
    )

    processing_time = round(time.time() - start, 2)
    top_damage = damage_predictions if damage_predictions else None
    top_plate = license_predictions if license_predictions else None

    return {
        "damage_detected": len(damage_predictions) > 0,
        "damage_predictions": damage_predictions,
        "license_predictions": license_predictions,
        # This will now show the specific class (e.g. '03' or 'dent')
        "damage_type": str(top_damage.get("class", "None")) if top_damage else "None",
        "confidence": top_damage.get("confidence") if top_damage else None,
        "license_plate": top_plate.get("class", "Unknown") if top_plate else "Unknown",
        "processing_time": processing_time,
    }


def run_video_analysis_for_file(video_path, output_root, job_id=None, jobs=None, jobs_lock=None):
    global unknown_truck_counter
    unknown_truck_counter = 0

    truck_registry = {}
    last_damage_crop = None

    image_out = os.path.join(output_root, "Annotated_Images")
    json_cache = os.path.join(output_root, "Detection_Results_Cache")
    os.makedirs(image_out, exist_ok=True)
    os.makedirs(json_cache, exist_ok=True)

    panel_state = {
        "trailer_number": "NONE",
        "license_plate": "NONE",
        "damage_status": "NO DAMAGE",
        "time_seconds": 0.0
    }

    cap = cv2.VideoCapture(video_path)
    print(f"[VIDEO] opening file: {video_path}")
    print(f"[VIDEO] cap opened: {cap.isOpened()}")
    if not cap.isOpened():
        raise RuntimeError("Could not open uploaded video.")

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

    stats = {
        "damaged": 0,
        "clean": 0,
        "saved_samples": 0
    }

    while True:
        ret, frame = cap.read()
        if frame_idx % 30 == 0:
            print(f"[VIDEO] ret={ret}, frame_idx={frame_idx}")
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

        if job_id is not None and jobs is not None and jobs_lock is not None:
            with jobs_lock:
                if job_id in jobs:
                    jobs[job_id]["latest_frame"] = preview_frame.copy()
                    print(f"[VIDEO] preview latest_frame updated frame_idx={frame_idx}")

        current_gray, motion_found = detect_motion(prev_gray, frame)
        prev_gray = current_gray

        if motion_found:
            if not motion_active:
                motion_active = True
                event_id += 1
                next_sample_frame = frame_idx
            frames_since_motion = 0
        else:
            if motion_active:
                frames_since_motion += 1
                if frames_since_motion >= MOTION_RESET_FRAMES:
                    motion_active = False
                    next_sample_frame = None

        if motion_active and next_sample_frame is not None and frame_idx >= next_sample_frame:
            print(f"[VIDEO] processing triggered frame_idx={frame_idx}, motion_active={motion_active}")
            processed, data, has_damage = process_frame_logic(frame)

            time_seconds = frame_idx / fps

            truck_id = build_truck_id(
                data["ocr_trailer_numbers"],
                data["ocr_license_plates"],
                event_id,
                frame_idx,
            )

            panel_state["trailer_number"] = data["ocr_trailer_numbers"][0] if data["ocr_trailer_numbers"] else "NONE"
            panel_state["license_plate"] = data["ocr_license_plates"][0] if data["ocr_license_plates"] else "NONE"
            panel_state["damage_status"] = "DAMAGE" if has_damage else "NO DAMAGE"
            panel_state["time_seconds"] = round(time_seconds, 2)

            if has_damage:
                last_damage_crop = processed.copy()

            processed = draw_side_panel(processed, panel_state, last_damage_crop)

            if job_id is not None and jobs is not None and jobs_lock is not None:
                with jobs_lock:
                    if job_id in jobs:
                        jobs[job_id]["latest_frame"] = processed.copy()
                        print(f"[VIDEO] processed latest_frame updated frame_idx={frame_idx}, has_damage={has_damage}")

            stamp = f"{time_seconds:.1f}s".replace(".", "_")
            safe_id = safe_filename_part(truck_id)
            prefix = "RED_DAMAGE" if has_damage else "GREEN_CLEAN"
            base_name = f"{prefix}_{safe_id}_event{event_id}_frame{frame_idx}_{stamp}"

            image_path = os.path.join(image_out, f"{base_name}.jpg")
            json_path = os.path.join(json_cache, f"{base_name}.json")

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
                truck_registry,
                truck_id,
                data["ocr_trailer_numbers"],
                data["ocr_license_plates"],
                has_damage,
                frame_idx,
                image_path
            )

            stats["saved_samples"] += 1
            if has_damage:
                stats["damaged"] += 1
            else:
                stats["clean"] += 1

            next_sample_frame += sample_interval_frames

        frame_idx += 1
        time.sleep(1 / max(fps, 1))

    cap.release()

    registry_path = os.path.join(output_root, "truck_registry.json")
    with open(registry_path, "w") as f:
        json.dump(truck_registry, f, indent=4)

    summary = {
        "saved_samples": stats["saved_samples"],
        "damaged": stats["damaged"],
        "clean": stats["clean"],
        "truck_count": len(truck_registry),
        "truck_registry_file": "truck_registry.json"
    }

    with open(os.path.join(output_root, "summary.json"), "w") as f:
        json.dump(summary, f, indent=4)

    return summary
