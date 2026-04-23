# ================================
# FULL COMBINED BACKEND (WORKING)
# ================================

import os
import uuid
import time
import shutil
import threading
import functools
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
app.config["SESSION_COOKIE_SECURE"] = False  # True only if HTTPS

db = SQLAlchemy(app)

# -------- PATHS (FIXED) --------
BASE_DIR = os.getcwd()

UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
VIDEO_UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploaded_videos")
RECENT_IMAGES_DIR = os.path.join(BASE_DIR, "recent_images")
DAMAGE_LOGS_FOLDER = os.path.join(BASE_DIR, "damage_logs")

for p in [UPLOAD_FOLDER, VIDEO_UPLOAD_FOLDER, RECENT_IMAGES_DIR, DAMAGE_LOGS_FOLDER]:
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
    timestamp = db.Column(db.DateTime, default=db.func.now())
    filename = db.Column(db.String(200))
    damage_found = db.Column(db.Boolean)
    processing_time = db.Column(db.Float)
    license_plate = db.Column(db.String(50))


class DamageLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    trailer_number = db.Column(db.String(50))
    damaged = db.Column(db.Boolean)
    damage_type = db.Column(db.String(100))
    confidence = db.Column(db.Float)
    image_filename = db.Column(db.String(200))
    uploaded_by = db.Column(db.Integer)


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

        # Coordinates
        x, y = int(pred["x"]), int(pred["y"])
        w, h = int(pred["width"]), int(pred["height"])

        x1 = max(0, int(x - w / 2))
        y1 = max(0, int(y - h / 2))
        x2 = min(width, int(x + w / 2))
        y2 = min(height, int(y + h / 2))

        # 1. THINNER BORDER: Changed thickness from 3 to 1 or 2
        cv2.rectangle(img, (x1, y1), (x2, y2), (0, 0, 255), 1)

        # 2. FORMAT PERCENTAGE: Extract confidence if it exists
        conf = pred.get("confidence", 0)
        label = f"{int(conf * 100)}%" if conf > 0 else "DAMAGE"

        # 3. CLEANER TEXT: Use smaller fontScale and thickness=1 for high resolution
        font = cv2.FONT_HERSHEY_SIMPLEX
        font_scale = 0.5  # Smaller is usually cleaner
        font_thickness = 1
        
        (tw, th), baseline = cv2.getTextSize(label, font, font_scale, font_thickness)

        # Label background position (Top-aligned)
        label_y1 = y1 if y1 - th - 10 < 0 else y1 - 5
        
        # Draw background for text
        cv2.rectangle(
            img,
            (x1, label_y1 - th - 5),
            (x1 + tw + 4, label_y1),
            (0, 0, 255),
            -1
        )

        # Draw text
        cv2.putText(
            img,
            label,
            (x1 + 2, label_y1 - 4),
            font,
            font_scale,
            (255, 255, 255),
            font_thickness,
            lineType=cv2.LINE_AA # Anti-aliased for better resolution
        )

    cv2.imwrite(output_path, img)


# -------- HISTORY SAVE --------
def save_to_recent_images(src_path, filename):
    dst = os.path.join(RECENT_IMAGES_DIR, filename)

    if os.path.exists(dst):
        os.remove(dst)

    shutil.copy(src_path, dst)

    files = sorted(
        os.listdir(RECENT_IMAGES_DIR),
        key=lambda x: os.path.getmtime(os.path.join(RECENT_IMAGES_DIR, x)),
        reverse=True
    )

    for f in files[4:]:
        os.remove(os.path.join(RECENT_IMAGES_DIR, f))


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

    annotated_name = f"annotated_{unique}"
    annotated_path = os.path.join(UPLOAD_FOLDER, annotated_name)

    draw_boxes(path, damage_preds, annotated_path)
    save_to_recent_images(annotated_path, annotated_name)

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
            timestamp      = datetime.utcnow(),
            trailer_number = trailer_number,
            damaged        = len(damage_preds) > 0,
            damage_type    = damage_preds[0].get("class") if damage_preds else None,
            confidence     = damage_preds[0].get("confidence") if damage_preds else None,
            image_filename = annotated_name,
            uploaded_by    = current_user.username if current_user.is_authenticated else "system"
        )
        db.session.add(log_entry)
    except Exception as e:
        print(f"[WARN] Failed to build DamageLog entry: {e}")

    db.session.commit()

    return jsonify({
        "success": True,
        "result": {
            "damage_detected": len(damage_preds) > 0,
            "damage_predictions": damage_preds,
            "license_predictions": license_preds,
            "processing_time": round(time.time() - start, 2),
            "annotated_image_name": annotated_name
        }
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
    jobs[job_id]["processing_done"] = True
    def run():
        summary = run_video_analysis_for_file(path, run_folder, job_id, jobs, jobs_lock)
        jobs[job_id]["summary"] = summary
        jobs[job_id]["done"] = True

    threading.Thread(target=run, daemon=True).start()

    return jsonify({
        "success": True,
        "job_id": job_id,
        "live_url": f"/api/jobs/{job_id}/live"
    })


@app.route("/api/jobs/<job_id>/status")
@login_required
def job_status(job_id):
    return jsonify({"success": True, **jobs.get(job_id, {})})


# -------- HISTORY --------
@login_required
@app.route("/api/history")
def history():
    files = sorted(
        os.listdir(RECENT_IMAGES_DIR),
        key=lambda x: os.path.getmtime(os.path.join(RECENT_IMAGES_DIR, x)),
        reverse=True
    )
    return {"history": files[:4]}


@app.route("/history_images/<filename>")
def serve_history(filename):
    return send_from_directory(RECENT_IMAGES_DIR, filename)


# -------- AUTH --------
@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()
    data = request.get_json() or {}
    user = User.query.filter_by(username=data.get("username")).first()

    if user and check_password_hash(user.password, data.get("password")):
        login_user(user)

        print(f"[LOGIN SUCCESS] {user.username}")

        return jsonify({
            "success": True,
            "user": {
                "id": user.id,
                "username": user.username,
                "is_admin": user.is_admin
            }
        })

    return jsonify({"success": False, "message": "Invalid credentials"}), 401


@app.route("/api/logout", methods=["POST"])
@login_required
def logout():
    logout_user()
    return {"success": True}


class DamageLog(db.Model):
    __tablename__ = 'damage_logs'
    id             = db.Column(db.Integer, primary_key=True)
    
    timestamp      = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    trailer_number = db.Column(db.String(50), nullable=True)
    damaged        = db.Column(db.Boolean, default=False, nullable=False)
    damage_type    = db.Column(db.String(100), nullable=True)
    confidence     = db.Column(db.Float, nullable=True)
    image_filename = db.Column(db.String(200), nullable=True)
    bbox_x         = db.Column(db.Float, nullable=True)
    bbox_y         = db.Column(db.Float, nullable=True)
    bbox_width     = db.Column(db.Float, nullable=True)
    bbox_height    = db.Column(db.Float, nullable=True)
    uploaded_by    = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)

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
        uploaded_by    = current_user.id,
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

# Inside analyze_image_route, after result = analyze_uploaded_image(filepath)
# for pred in result.get("damage_predictions", []):
#     log = DamageLog(
#         trailer_number = result.get("license_predictions", [{}])[0].get("class_name") if result.get("license_predictions") else None,
#         damaged        = result["damage_detected"],
#         damage_type    = pred.get("class_name"),
#         confidence     = pred.get("confidence"),
#         image_filename = unique_filename,
#         bbox_x         = pred.get("x"),
#         bbox_y         = pred.get("y"),
#         bbox_width     = pred.get("width"),
#         bbox_height    = pred.get("height"),
#         uploaded_by    = current_user.id,
#     )
#     db.session.add(log)
# db.session.commit()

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
    return jsonify({
        "authenticated": False,
        "user": None
    })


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