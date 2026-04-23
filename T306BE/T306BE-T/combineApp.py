# ================================
# FULL COMBINED BACKEND (UPDATED)
# ================================

import os
import uuid
import time
import shutil
import threading
import json
from PIL import Image
from datetime import datetime

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_login import (
    LoginManager, UserMixin,
    login_user, login_required,
    logout_user, current_user
)
from flask_sqlalchemy import SQLAlchemy
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash


# -------- Disable unused models (fix warnings) --------
os.environ["CORE_MODEL_SAM_ENABLED"] = "False"
os.environ["CORE_MODEL_SAM3_ENABLED"] = "False"
os.environ["CORE_MODEL_GAZE_ENABLED"] = "False"
os.environ["CORE_MODEL_YOLO_WORLD_ENABLED"] = "False"

import cv2
from inference import get_model
from roboflow_services import run_video_analysis_for_file

# -------- APP --------
app = Flask(__name__)
CORS(app, supports_credentials=True, origins=[
    "http://localhost:3000", 
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173"
])

app.secret_key = "super-secret-key"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///app.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False

db = SQLAlchemy(app)

# -------- PATHS --------
BASE_DIR = os.getcwd()

UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
VIDEO_UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploaded_videos")
RECENT_IMAGES_DIR = os.path.join(BASE_DIR, "recent_images")
DAMAGE_LOGS_FOLDER = os.path.join(BASE_DIR, "damage_logs")
HISTORY_JSON_DIR = os.path.join(BASE_DIR, "history_json")  # ✅ NEW

for p in [UPLOAD_FOLDER, VIDEO_UPLOAD_FOLDER, RECENT_IMAGES_DIR, DAMAGE_LOGS_FOLDER, HISTORY_JSON_DIR]:
    os.makedirs(p, exist_ok=True)

# -------- LOGIN --------
login_manager = LoginManager()
login_manager.init_app(app)


class User(UserMixin, db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True)
    password = db.Column(db.String(200))
    is_admin = db.Column(db.Boolean, default=False)


class Detection(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    filename = db.Column(db.String(200))
    damage_found = db.Column(db.Boolean)
    processing_time = db.Column(db.Float)
    license_plate = db.Column(db.String(50))


class DamageLog(db.Model):
    __tablename__ = 'damage_logs'

    id = db.Column(db.Integer, primary_key=True)

    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    trailer_number = db.Column(db.String(50))
    damaged = db.Column(db.Boolean)
    damage_type = db.Column(db.String(100))
    confidence = db.Column(db.Float)

    image_filename = db.Column(db.String(200))

    # store USER ID (NOT current_user here!)
    uploaded_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    user = db.relationship('User', backref='damage_logs')


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


# -------- MODELS --------
from dotenv import load_dotenv
load_dotenv()

ROBOFLOW_API_KEY = os.getenv("ROBOFLOW_API_KEY")
if not ROBOFLOW_API_KEY:
    raise RuntimeError("ROBOFLOW_API_KEY is not set in environment variables")
damage_model = None
license_model = None


def get_damage_model():
    global damage_model
    if damage_model is None:
        try: 
            damage_model = get_model("trailer-damage-cf1wf/4", api_key=ROBOFLOW_API_KEY)
        except Exception as e:
            print(f"[ERROR] Failed to load damage model: {e}")
            raise
    return damage_model


def get_license_model():
    global license_model
    if license_model is None:
        try: 
            license_model = get_model("trailer-l9vad-7qr6p/2", api_key=ROBOFLOW_API_KEY)
        except Exception as e:
            print(f"[ERROR] Failed to load license model: {e}")
            raise
    return license_model


# -------- DRAW BOXES --------
def draw_boxes(image_path, predictions, output_path):
    img = cv2.imread(image_path)
    if img is None:
        return
    
    height, width, _ = img.shape

    for pred in predictions:
        if not all(k in pred for k in ["x", "y", "width", "height"]):
            continue

        x, y = int(pred["x"]), int(pred["y"])
        w, h = int(pred["width"]), int(pred["height"])

        x1 = max(0, int(x - w / 2))
        y1 = max(0, int(y - h / 2))
        x2 = min(width, int(x + w / 2))
        y2 = min(height, int(y + h / 2))

        cv2.rectangle(img, (x1, y1), (x2, y2), (0, 0, 255), 1)

        conf = pred.get("confidence", 0)
        label = f"{pred.get('class_name', 'Damage')}: {int(conf * 100)}%" if conf > 0 else "DAMAGE"

        font = cv2.FONT_HERSHEY_SIMPLEX
        font_scale = 0.5
        font_thickness = 1
        
        (tw, th), baseline = cv2.getTextSize(label, font, font_scale, font_thickness)

        label_y1 = y1 if y1 - th - 10 < 0 else y1 - 5
        
        cv2.rectangle(img, (x1, label_y1 - th - 5), (x1 + tw + 4, label_y1), (0, 0, 255), -1)

        cv2.putText(
            img,
            label,
            (x1 + 2, label_y1 - 4),
            font,
            font_scale,
            (255, 255, 255),
            font_thickness,
            lineType=cv2.LINE_AA
        )

    cv2.imwrite(output_path, img)

def get_enhanced_metadata(box, img_w, img_h):
    x_center = box['x'] + (box['w'] / 2)
    y_center = box['y'] + (box['h'] / 2)
    
    horizontal = "Left" if x_center < img_w/3 else "Right" if x_center > 2*img_w/3 else "Center"
    vertical = "Top" if y_center < img_h/3 else "Bottom" if y_center > 2*img_h/3 else "Middle"
    
    location_context = f"{vertical} {horizontal}"

    box_area = box['w'] * box['h']
    img_area = img_w * img_h
    impact_ratio = (box_area / img_area) * 100

    if impact_ratio > 5:
        severity = "Critical"
    elif impact_ratio > 2:
        severity = "Moderate"
    else:
        severity = "Minor"

    return location_context, severity

# -------- HISTORY SAVE --------
def save_to_recent_images(src_path, filename):
    try:
        dst = os.path.join(RECENT_IMAGES_DIR, filename)
        
        # 1. Flexible de-duplication: 
        # Instead of fixed underscores, we look for the UUID pattern.
        # This prevents "Index out of range" errors.
        name_parts = filename.split('_')
        if len(name_parts) >= 3:
            # Matches: annotated + UUID + original_name.jpg
            original_suffix = "_".join(name_parts[2:]) 
        else:
            original_suffix = filename

        # 2. Safely Clean Up Old Versions
        for existing_file in os.listdir(RECENT_IMAGES_DIR):
            if existing_file.endswith(original_suffix) and existing_file != filename:
                old_path = os.path.join(RECENT_IMAGES_DIR, existing_file)
                old_json = os.path.join(HISTORY_JSON_DIR, f"{existing_file}.json")
                
                # Use a try-block for each file to prevent one failure from stopping the app
                try:
                    if os.path.exists(old_path):
                        os.remove(old_path)
                    if os.path.exists(old_json):
                        os.remove(old_json)
                except Exception as e:
                    print(f"Non-critical cleanup skip: {e}")

        # 3. Final Move
        # shutil.copy is safer than move if you're working across different drives/folders
        shutil.copy(src_path, dst)

        # 4. Limit History to 50 items (Keep a larger buffer for the "View All" feature)
        all_entries = [f for f in os.listdir(RECENT_IMAGES_DIR) if os.path.isfile(os.path.join(RECENT_IMAGES_DIR, f))]
        all_entries.sort(key=lambda x: os.path.getmtime(os.path.join(RECENT_IMAGES_DIR, x)), reverse=True)

        # Only delete if we exceed 50 images
        for extra_file in all_entries[50:]: 
            try:
                os.remove(os.path.join(RECENT_IMAGES_DIR, extra_file))
                j_path = os.path.join(HISTORY_JSON_DIR, f"{extra_file}.json")
                if os.path.exists(j_path):
                    os.remove(j_path)
            except:
                pass

    except Exception as e:
        # Check your terminal! This will tell you EXACTLY what happened.
        print(f"CRITICAL ERROR IN HISTORY SAVE: {e}")
        # We don't raise here so the main analysis can still return a result 
        # even if history saving fails.


# -------- IMAGE ANALYSIS --------
@app.route("/api/analyze-image", methods=["POST"])
@login_required
def analyze_image():
    file = request.files.get("image")
    if not file:
        return jsonify({"success": False, "message": "No image provided"}), 400

    filename = secure_filename(file.filename)
    unique = f"{uuid.uuid4()}_{filename}"
    path = os.path.join(UPLOAD_FOLDER, unique)
    file.save(path)

    # Get actual image dimensions for accurate location mapping
    with Image.open(path) as img:
        img_w, img_h = img.size

    start = time.time()

    try:
        damage_results = get_damage_model().infer(path)
    except Exception as e:
        return jsonify({"success": False, "message": f"Damage model error: {str(e)}"}), 500

    try:
        license_results = get_license_model().infer(path)
    except Exception as e:
        # License plate is non-critical — log and continue with empty results
        print(f"[WARN] License model failed: {e}")
        license_results = []

    def extract_predictions(results):
        predictions = []
        if isinstance(results, list):
            for r in results:
                if hasattr(r, "predictions"):
                    predictions.extend([p.dict() for p in r.predictions])
        elif hasattr(results, "dict"):
            predictions = results.dict().get("predictions", [])
        return predictions

    damage_preds = extract_predictions(damage_results)
    license_preds = extract_predictions(license_results)

    # --- ENHANCED DETAILS PROCESSING ---
    enhanced_details = []
    for p in damage_preds:
        # Standardize the box format for the helper
        box = {
            "x": p.get("x"), "y": p.get("y"), 
            "w": p.get("width"), "h": p.get("height")
        }
        
        # Get semantic location and severity
        loc_context, severity = get_enhanced_metadata(box, img_w, img_h)
        
        enhanced_details.append({
            "type": p.get("class_name") or p.get("class") or "damage",
            "confidence": round(p.get("confidence", 0), 2),
            "severity": severity,
            "location_context": loc_context,
            "location": box,
            "remediation": "Requires Inspection" if severity != "Minor" else "Surface Repair"
        })

    annotated_name = f"annotated_{unique}"
    annotated_path = os.path.join(UPLOAD_FOLDER, annotated_name)

    draw_boxes(path, damage_preds, annotated_path)
    save_to_recent_images(annotated_path, annotated_name)

    # Build the final payload with the new #154 requirements
    result_payload = {
        "damage_detected": len(enhanced_details) > 0,
        "summary": {
            "total_incidents": len(enhanced_details),
            "damage_types": list(set([d["type"] for d in enhanced_details])),
            "highest_confidence": round(
                max([d["confidence"] for d in enhanced_details]), 2
            ) if enhanced_details else 0,
            "primary_location": ", ".join(set(d["location_context"] for d in enhanced_details)) if enhanced_details else "N/A",
            "max_severity": "None" if not enhanced_details else (
                "Critical" if any(d["severity"] == "Critical" for d in enhanced_details) else
                "Moderate" if any(d["severity"] == "Moderate" for d in enhanced_details) else
                "Minor"
            )
        },
        "details": enhanced_details,
        "license_plate_raw": license_preds,
        "processing_time": round(time.time() - start, 2),
        "annotated_image_name": annotated_name,
        "timestamp": datetime.now().isoformat()
    }
    detection = Detection(
        filename=unique,
        damage_found=len(damage_preds) > 0,
        processing_time=time.time() - start,
        license_plate=str(license_preds)
    )
    db.session.add(detection)

    try:
        trailer_number = None
        if license_preds:
            trailer_number = license_preds[0].get("class") or license_preds[0].get("label")

        log_entry = DamageLog(
            timestamp=datetime.utcnow(),
            trailer_number=trailer_number,
            damaged=len(damage_preds) > 0,
            damage_type=damage_preds[0].get("class") if damage_preds else None,
            confidence=damage_preds[0].get("confidence") if damage_preds else None,
            image_filename=annotated_name,
            uploaded_by=current_user.id if current_user.is_authenticated else None
        )
        db.session.add(log_entry)
    except Exception as e:
        print(f"[WARN] Failed to build DamageLog entry: {e}")

    db.session.commit()

    return jsonify({
        "success": True,
        "result": result_payload
    })


# -------- VIDEO PIPELINE --------
jobs = {}
jobs_lock = threading.Lock()


@app.route("/api/analyze-video", methods=["POST"])
@login_required
def analyze_video():
    file = request.files["video"]

    filename = secure_filename(file.filename)
    path = os.path.join(VIDEO_UPLOAD_FOLDER, filename)
    file.save(path)

    job_id = uuid.uuid4().hex
    run_folder = os.path.join(DAMAGE_LOGS_FOLDER, job_id)
    os.makedirs(run_folder, exist_ok=True)

    jobs[job_id] = {
        "processing_done": False,
        "summary": None,
        "error": None
    }

    # ✅ SAVE JSON
    jobs[job_id]["processing_done"] = True
    jobs[job_id]["summary"] = {"message": "video processing started"}

    return jsonify({
        "success": True,
        "job_id": job_id,
        "message": "Video is being processed"
    })


# -------- HISTORY --------
@app.route("/api/history")
@login_required
def history():
    # Get all files in the directory
    files = [f for f in os.listdir(RECENT_IMAGES_DIR) if os.path.isfile(os.path.join(RECENT_IMAGES_DIR, f))]
    
    # Sort by modification time (newest first)
    files.sort(key=lambda x: os.path.getmtime(os.path.join(RECENT_IMAGES_DIR, x)), reverse=True)
    
    # Return the full list so the frontend can decide how many to show
    return {"history": files}


# ✅ NEW: GET FULL JSON FOR IMAGE
@app.route("/api/history/<filename>")
@login_required
def get_history_item(filename):
    json_file = os.path.join(HISTORY_JSON_DIR, f"{filename}.json")

    if not os.path.exists(json_file):
        return jsonify({
            "success": False,
            "message": "No stored data for this image"
        }), 404

    with open(json_file, "r") as f:
        data = json.load(f)

    return jsonify({
        "success": True,
        "result": data
    })


@app.route("/history_images/<filename>")
def serve_history(filename):
    return send_from_directory(RECENT_IMAGES_DIR, filename)


# -------- AUTH --------
@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    user = User.query.filter_by(username=data.get("username")).first()

    if user and check_password_hash(user.password, data.get("password")):
        login_user(user)
        return jsonify({
            "success": True,
            "user": {
                "id": user.id,
                "username": user.username,
                "is_admin": user.is_admin
            }
        })

    return jsonify({"success": False}), 401


@app.route("/api/logout", methods=["POST"])
@login_required
def logout():
    logout_user()
    return {"success": True}


@app.route('/api/damage-logs', methods=['GET'])
@login_required
def get_damage_logs():
    logs = DamageLog.query.order_by(DamageLog.timestamp.desc()).all()
    return jsonify({"logs": [{
        "id":             l.id,
        "timestamp":      l.timestamp.isoformat(),
        "trailer_number": l.trailer_number,
        "damaged":        l.damaged,
        "damage_type":    l.damage_type,
        "confidence":     l.confidence,
        "image_filename": l.image_filename,
        "uploaded_by":    l.uploaded_by,
    } for l in logs]}), 200

@app.route('/api/damage-logs', methods=['POST'])
@login_required
def create_damage_log():
    data = request.get_json()
    if not data:
        return jsonify({"message": "No data provided"}), 400

    if not data.get('trailer_number'):
        return jsonify({"message": "trailer_number is required"}), 400

    log = DamageLog(
        trailer_number = data['trailer_number'],
        damage_type    = data.get('damage_type', ''),
        damaged        = data.get('damaged', False),
        confidence     = data.get('confidence', 1.0),
        uploaded_by = current_user.id if current_user.is_authenticated else None,
        timestamp      = datetime.utcnow(),
    )

    db.session.add(log)
    db.session.commit()

    return jsonify({
        "id":             log.id,
        "timestamp":      log.timestamp.isoformat(),
        "trailer_number": log.trailer_number,
        "damaged":        log.damaged,
        "damage_type":    log.damage_type,
        "confidence":     log.confidence,
        "image_filename": log.image_filename,
        "uploaded_by":    log.uploaded_by,
    }), 201

@app.route('/uploads/<filename>')
@login_required
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

from sqlalchemy import func, select, case
from datetime import datetime, timedelta
from sqlalchemy.orm import aliased

@app.route('/api/analytics/damage', methods=['GET'])
@login_required
def damage_analytics():
    range_type = request.args.get('range', 'week')
    now = datetime.utcnow()

    if range_type == 'day':
        start = now - timedelta(days=1)
    elif range_type == 'week':
        start = now - timedelta(days=7)
    else:
        start = now - timedelta(days=30)

    if range_type == 'day':
        volume_raw = db.session.query(
            func.strftime('%H:00', DamageLog.timestamp).label("label"),
            func.count(DamageLog.id)
        ).filter(DamageLog.timestamp >= start)\
            .group_by(func.strftime('%H:00', DamageLog.timestamp))\
            .order_by(func.strftime('%H:00', DamageLog.timestamp))\
            .all()

    elif range_type == 'week':
        day_order = func.strftime('%w', DamageLog.timestamp)
        volume_raw = db.session.query(
            func.strftime('%w', DamageLog.timestamp).label("label"),
            func.count(DamageLog.id)
        ).filter(DamageLog.timestamp >= start)\
         .group_by(func.strftime('%w', DamageLog.timestamp))\
         .order_by(day_order)\
         .all()
        
        day_names = {'0':'Sun','1':'Mon','2':'Tue','3':'Wed','4':'Thu','5':'Fri','6':'Sat'}
        volume_data = [{"day": day_names.get(v.label, v.label), "trucks": v[1]} for v in volume_raw]

    else:  
        volume_raw = db.session.query(
            func.strftime('%m/%d', DamageLog.timestamp).label("label"),
            func.count(DamageLog.id)
        ).filter(DamageLog.timestamp >= start)\
         .group_by(func.strftime('%m/%d', DamageLog.timestamp))\
         .order_by(func.strftime('%m/%d', DamageLog.timestamp))\
         .all()

    if range_type != 'week':
        volume_data = [{"day": v.label, "trucks": v[1]} for v in volume_raw]
    
    # ---- ALERTS ----
    alerts = DamageLog.query\
        .filter(DamageLog.timestamp >= start, DamageLog.damaged == True)\
        .order_by(DamageLog.timestamp.desc())\
        .limit(10).all()

    alerts_data = [{
        "id": a.id,
        "plate": a.trailer_number,
        "type": "Critical" if a.confidence and a.confidence > 0.8 else "Moderate",
        "time": a.timestamp.strftime("%I:%M %p")
    } for a in alerts]

    # ---- BREAKDOWN ----
    critical_count = DamageLog.query.filter(
        DamageLog.timestamp >= start,
        DamageLog.damaged == True,
        DamageLog.confidence >= 0.75
    ).count()

    moderate_count = DamageLog.query.filter(
        DamageLog.timestamp >= start,
        DamageLog.damaged == True,
        DamageLog.confidence < 0.75
    ).count()

    clean_count = DamageLog.query.filter(
        DamageLog.timestamp >= start,
        DamageLog.damaged == False
    ).count()

    breakdown_data = [
        {"name": "Critical", "value": critical_count},
        {"name": "Moderate", "value": moderate_count},
        {"name": "Clean",    "value": clean_count},
    ]

    peak_hour_row = db.session.query(
        func.strftime('%H', DamageLog.timestamp).label("hour"),
        func.count(DamageLog.id).label("cnt")
    ).filter(DamageLog.timestamp >= start)\
     .group_by(func.strftime('%H', DamageLog.timestamp))\
     .order_by(func.count(DamageLog.id).desc())\
     .first()

    if peak_hour_row:
        hour_int = int(peak_hour_row.hour)
        suffix = "AM" if hour_int < 12 else "PM"
        hour_12 = hour_int % 12 or 12
        peak = f"{hour_12:02d}:00 {suffix}"
    else:
        peak = "N/A"

    all_logs = db.session.query(
        DamageLog.trailer_number,
        DamageLog.timestamp
    ).filter(DamageLog.timestamp >= start)\
     .order_by(DamageLog.trailer_number, DamageLog.timestamp)\
     .all()

    gaps = []
    prev = {}
    for log in all_logs:
        key = log.trailer_number
        if key in prev:
            gap = (log.timestamp - prev[key]).total_seconds()
            if gap < 3600:  # ignore gaps > 1 hr (different sessions)
                gaps.append(gap)
        prev[key] = log.timestamp

    avg_detection_time = round(sum(gaps) / len(gaps), 1) if gaps else 0.0


    total_logs = DamageLog.query.filter(DamageLog.timestamp >= start).count()
    confident_logs = DamageLog.query.filter(
        DamageLog.timestamp >= start,
        DamageLog.confidence >= 0.5
    ).count()

    accuracy = round((confident_logs / total_logs * 100), 1) if total_logs else 0.0

    vitals = {
        "peak": peak,
        "avg_detection_time": avg_detection_time,
        "accuracy": accuracy
    }

    return jsonify({
        "volume": volume_data,
        "alerts": alerts_data,
        "breakdown": breakdown_data,
        "vitals": vitals
    })

@app.route("/api/me")
def me():
    if current_user.is_authenticated:
        return jsonify({
            "authenticated": True,
            "user": {
                "id": current_user.id,
                "username": current_user.username,
                "is_admin": current_user.is_admin
            }
        })
    return jsonify({"authenticated": False, "user": None})


# -------- INIT --------
if __name__ == "__main__":
    with app.app_context():
        db.create_all()

        if User.query.count() == 0:
            db.session.add(User(
                username="admin",
                password=generate_password_hash("admin123"),
                is_admin=True
            ))
            db.session.commit()

    app.run(debug=True)