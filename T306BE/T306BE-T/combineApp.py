import os
import uuid
import time
import shutil
import threading
import json
import numpy as np
from PIL import Image
from datetime import datetime, timedelta
from sqlalchemy import func

from flask import Flask, request, jsonify, send_from_directory, Response
from flask_cors import CORS
from flask_login import (
    LoginManager,
    UserMixin,
    login_user,
    login_required,
    logout_user,
    current_user,
)
from flask_sqlalchemy import SQLAlchemy
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash

# -------- Disable unused models --------
os.environ["CORE_MODEL_SAM_ENABLED"] = "False"
os.environ["CORE_MODEL_SAM3_ENABLED"] = "False"
os.environ["CORE_MODEL_GAZE_ENABLED"] = "False"
os.environ["CORE_MODEL_YOLO_WORLD_ENABLED"] = "False"

import cv2
from inference import get_model
from roboflow_services import (
    process_frame_logic,
    detect_motion,
    run_video_analysis_for_file,
)

# -------- APP --------
app = Flask(__name__)
CORS(
    app,
    supports_credentials=True,
    origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
)

app.secret_key = "super-secret-key"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///app.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False

db = SQLAlchemy(app)

# -------- PATHS --------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Get the directory where combineApp.py is located
BASE_DIR = os.path.abspath(os.path.dirname(__file__))

# Define the uploads folder relative to this script
# This assumes the 'uploads' folder is in the same directory as combineApp.py
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

# Create the directory if it doesn't exist
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
VIDEO_UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploaded_videos")
RECENT_IMAGES_DIR = os.path.join(BASE_DIR, "recent_images")
DAMAGE_LOGS_FOLDER = os.path.join(BASE_DIR, "damage_logs")
HISTORY_JSON_DIR = os.path.join(BASE_DIR, "history_json")  # ✅ NEW

for p in [
    UPLOAD_FOLDER,
    VIDEO_UPLOAD_FOLDER,
    RECENT_IMAGES_DIR,
    DAMAGE_LOGS_FOLDER,
    HISTORY_JSON_DIR,
]:
    os.makedirs(p, exist_ok=True)

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

# VIDEO SOURCES
VIDEO_SOURCES = {
    0: 0,  # Mac webcam
    1: 1,  # possible Continuity Camera / iPhone
}

# -------- LOGIN --------
login_manager = LoginManager()
login_manager.init_app(app)


class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True)
    password = db.Column(db.String(200))
    is_admin = db.Column(db.Boolean, default=False)


class Detection(db.Model):
    __tablename__ = "detections"

    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    filename = db.Column(db.String(200))
    damage_found = db.Column(db.Boolean)
    processing_time = db.Column(db.Float)
    license_plate = db.Column(db.String(50))


class DamageLog(db.Model):
    __tablename__ = "damage_logs"
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    trailer_number = db.Column(db.String(50), nullable=True)
    damaged = db.Column(db.Boolean, default=False, nullable=False)
    damage_type = db.Column(db.String(100), nullable=True)
    confidence = db.Column(db.Float, nullable=True)
    image_filename = db.Column(db.String(200), nullable=True)
    bbox_x         = db.Column(db.Float, nullable=True)
    bbox_y         = db.Column(db.Float, nullable=True)
    bbox_width     = db.Column(db.Float, nullable=True)
    bbox_height    = db.Column(db.Float, nullable=True)
    uploaded_by    = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    user = db.relationship('User', backref='damage_logs')
    report = db.Column(db.Boolean, default=False, nullable=False)

class Report(db.Model):
    __tablename__ = "reports"
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    trailer_number = db.Column(db.String(50))
    license_plate = db.Column(db.String(50))
    damage_type = db.Column(db.String(100))
    severity = db.Column(db.String(50))
    inspector = db.Column(db.String(100))
    notes = db.Column(db.Text)
    action_taken = db.Column(db.String(100), default="Under Review")
    image_filename = db.Column(db.String(200))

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
        label = (
            f"{pred.get('class_name', 'Damage')}: {int(conf * 100)}%"
            if conf > 0
            else "DAMAGE"
        )

        font = cv2.FONT_HERSHEY_SIMPLEX
        font_scale = 0.5
        font_thickness = 1

        (tw, th), baseline = cv2.getTextSize(label, font, font_scale, font_thickness)

        label_y1 = y1 if y1 - th - 10 < 0 else y1 - 5

        cv2.rectangle(
            img, (x1, label_y1 - th - 5), (x1 + tw + 4, label_y1), (0, 0, 255), -1
        )

        cv2.putText(
            img,
            label,
            (x1 + 2, label_y1 - 4),
            font,
            font_scale,
            (255, 255, 255),
            font_thickness,
            lineType=cv2.LINE_AA,
        )

    cv2.imwrite(output_path, img)


def get_enhanced_metadata(box, img_w, img_h):
    x_center = box["x"] + (box["w"] / 2)
    y_center = box["y"] + (box["h"] / 2)

    horizontal = (
        "Left"
        if x_center < img_w / 3
        else "Right" if x_center > 2 * img_w / 3 else "Center"
    )
    vertical = (
        "Top"
        if y_center < img_h / 3
        else "Bottom" if y_center > 2 * img_h / 3 else "Middle"
    )

    location_context = f"{vertical} {horizontal}"

    box_area = box["w"] * box["h"]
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
        name_parts = filename.split("_")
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
        all_entries = [
            f
            for f in os.listdir(RECENT_IMAGES_DIR)
            if os.path.isfile(os.path.join(RECENT_IMAGES_DIR, f))
        ]
        all_entries.sort(
            key=lambda x: os.path.getmtime(os.path.join(RECENT_IMAGES_DIR, x)),
            reverse=True,
        )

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
        print(f"CRITICAL ERROR IN HISTORY SAVE: {e}")


# -------- VIDEO PIPELINE --------
jobs = {}
jobs_lock = threading.Lock()


@app.route("/")
def index():
    return jsonify({"status": "Backend is running"})

# -------- Report Page --------
@app.route("/api/reports", methods=["POST"])
@login_required
def create_report():
    data = request.get_json()
    report = Report(
        trailer_number=data.get("trailer_number"),
        license_plate=data.get("license_plate"),  # ADD THIS
        damage_type=data.get("damage_type"),
        severity=data.get("severity"),
        inspector=data.get("inspector"),
        notes=data.get("notes"),
        action_taken=data.get("action_taken", "Under Review"),
        image_filename=data.get("image_filename"),  # Optional
    )

    db.session.add(report)
    db.session.commit()

    return jsonify(
        {
            "success": True,
            "report": {
                "id": report.id,
                "plate": report.trailer_number,
                "type": report.severity,
                "date": report.timestamp.isoformat(),
                "location": report.damage_type,
                "img": (
                    f"/history_images/{report.image_filename}"
                    if report.image_filename
                    else None
                ),
                "desc": report.notes,
            },
        }
    )


@app.route("/api/reports", methods=["GET"])
@login_required
def get_reports():
    reports = Report.query.order_by(Report.timestamp.desc()).all()
    result = []
    for r in reports:
        result.append(
            {
                "id": r.id,
                "plate": r.trailer_number,
                "type": r.severity,
                "date": r.timestamp.isoformat(),
                "location": r.damage_type,
                "img": (
                    f"/history_images/{r.image_filename}" if r.image_filename else None
                ),
                "desc": r.notes,
                "action_taken": r.action_taken,  # <--- MAKE SURE THIS LINE IS HERE
            }
        )
    return jsonify(result)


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
        return (
            jsonify({"success": False, "message": f"Damage model error: {str(e)}"}),
            500,
        )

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
            "x": p.get("x"),
            "y": p.get("y"),
            "w": p.get("width"),
            "h": p.get("height"),
        }

        # Get semantic location and severity
        loc_context, severity = get_enhanced_metadata(box, img_w, img_h)

        enhanced_details.append(
            {
                "type": p.get("class_name") or p.get("class") or "damage",
                "confidence": round(p.get("confidence", 0), 2),
                "severity": severity,
                "location_context": loc_context,
                "location": box,
                "remediation": (
                    "Requires Inspection" if severity != "Minor" else "Surface Repair"
                ),
            }
        )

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
            "highest_confidence": (
                round(max([d["confidence"] for d in enhanced_details]), 2)
                if enhanced_details
                else 0
            ),
            "primary_location": (
                ", ".join(set(d["location_context"] for d in enhanced_details))
                if enhanced_details
                else "N/A"
            ),
            "max_severity": (
                "None"
                if not enhanced_details
                else (
                    "Critical"
                    if any(d["severity"] == "Critical" for d in enhanced_details)
                    else (
                        "Moderate"
                        if any(d["severity"] == "Moderate" for d in enhanced_details)
                        else "Minor"
                    )
                )
            ),
        },
        "details": enhanced_details,
        "license_plate_raw": license_preds,
        "processing_time": round(time.time() - start, 2),
        "annotated_image_name": annotated_name,
        "timestamp": datetime.now().isoformat(),
    }

    # ✅ SAVE JSON
    json_path = os.path.join(HISTORY_JSON_DIR, f"{annotated_name}.json")
    with open(json_path, "w") as f:
        json.dump(result_payload, f)

    detection = Detection(
        filename=unique,
        damage_found=len(damage_preds) > 0,
        processing_time=time.time() - start,
        license_plate=str(license_preds),
    )
    db.session.add(detection)

    try:
        trailer_number = None
        if license_preds:
            trailer_number = license_preds[0].get("class") or license_preds[0].get(
                "label"
            )
    except Exception as e:
        print(f"[WARN] Failed to build DamageLog entry: {e}")

    # ✅ SAVE TO DATABASE (So it shows up in DamageLogs/ReportsPage)
    new_log = DamageLog(
        timestamp=datetime.utcnow(),
        trailer_number=license_preds[0].get("class") if license_preds else None,
        damaged=len(enhanced_details) > 0,
        damage_type=result_payload["summary"]["max_severity"],
        confidence=result_payload["summary"]["highest_confidence"],
        image_filename=annotated_name,
        uploaded_by=current_user.id,
    )
    db.session.add(new_log)
    db.session.commit()

    return jsonify({"success": True, "result": result_payload})


# -------- VIDEO PIPELINE --------
@app.route("/api/analyze-video", methods=["POST"])
@login_required
def analyze_video():
    file = request.files.get("video")
    if not file:
        return jsonify({"success": False, "message": "No video provided"}), 400

    filename = secure_filename(file.filename)
    path = os.path.join(VIDEO_UPLOAD_FOLDER, filename)
    file.save(path)

    job_id = uuid.uuid4().hex
    run_folder = os.path.join(DAMAGE_LOGS_FOLDER, job_id)
    os.makedirs(run_folder, exist_ok=True)

    with jobs_lock:
        jobs[job_id] = {
            "processing_done": False,
            "summary": None,
            "error": None,
            "latest_frame": None,
            "run_id": job_id,
        }

    print(f"[ANALYZE_VIDEO] saved to {path}")
    print(f"[ANALYZE_VIDEO] job_id={job_id}")

    def run():
        try:
            summary = run_video_analysis_for_file(
                path, run_folder, job_id, jobs, jobs_lock
            )
            with jobs_lock:
                jobs[job_id]["summary"] = summary
                jobs[job_id]["processing_done"] = True
        except Exception as e:
            with jobs_lock:
                jobs[job_id]["error"] = str(e)
                jobs[job_id]["processing_done"] = True

    threading.Thread(target=run, daemon=True).start()

    return jsonify({
        "success": True,
        "job_id": job_id,
        "live_url": f"/api/jobs/{job_id}/live"
    })


# -------- Job Status --------
@app.route("/api/jobs/<job_id>/status")
@login_required
def job_status(job_id):
    with jobs_lock:
        job = jobs.get(job_id, {})

    return jsonify({"success": True, **job})

@app.route("/api/jobs/<job_id>/live")
@login_required
def job_live(job_id):
    def generate():
        
        done_seen_at = None

        while True:
            with jobs_lock:
                job = jobs.get(job_id)

                if not job:
                    break

                latest_frame = job.get("latest_frame")
                processing_done = job.get("processing_done", False)

            print(f"[LIVE] latest_frame is None? {latest_frame is None}, processing_done={processing_done}")

            if latest_frame is not None:
                ok, buffer = cv2.imencode(".jpg", latest_frame)
                if ok:
                    yield (
                        b"--frame\r\n"
                        b"Content-Type: image/jpeg\r\n\r\n" +
                        buffer.tobytes() +
                        b"\r\n"
                    )

            if processing_done:
                if done_seen_at is None:
                    done_seen_at = time.time()
                elif time.time() - done_seen_at > 2.0:
                    break

            time.sleep(0.1)

    return Response(generate(), mimetype="multipart/x-mixed-replace; boundary=frame")


# -------- HISTORY --------
@app.route("/api/history")
@login_required
def history():
    files = [
        f
        for f in os.listdir(RECENT_IMAGES_DIR)
        if os.path.isfile(os.path.join(RECENT_IMAGES_DIR, f))
    ]

    files.sort(
        key=lambda x: os.path.getmtime(os.path.join(RECENT_IMAGES_DIR, x)), reverse=True
    )

    return jsonify({"history": files})


# ✅ NEW: GET FULL JSON FOR IMAGE
@app.route("/api/history/<filename>")
@login_required
def get_history_item(filename):
    json_file = os.path.join(HISTORY_JSON_DIR, f"{filename}.json")

    if not os.path.exists(json_file):
        return (
            jsonify({"success": False, "message": "No stored data for this image"}),
            404,
        )

    with open(json_file, "r") as f:
        data = json.load(f)

    return jsonify({"success": True, "result": data})


@app.route("/history_images/<filename>")
def serve_history(filename):
    return send_from_directory(RECENT_IMAGES_DIR, filename)


@app.route("/uploads/<filename>")
@login_required
def uploaded_file(filename):
    return send_from_directory(app.config["UPLOAD_FOLDER"], filename)


# -------- AUTH --------
@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    user = User.query.filter_by(username=data.get("username")).first()

    if user and check_password_hash(user.password, data.get("password")):
        login_user(user)
        return jsonify(
            {
                "success": True,
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "is_admin": user.is_admin,
                },
            }
        )

    return jsonify({"success": False}), 401


@app.route("/api/logout", methods=["POST"])
@login_required
def logout():
    logout_user()
    return {"success": True}

@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json() or {}

    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        return jsonify({"success": False, "message": "Username and password required"}), 400

    existing_user = User.query.filter_by(username=username).first()
    if existing_user:
        return jsonify({"success": False, "message": "Username already exists"}), 409

    new_user = User(
        username=username,
        password=generate_password_hash(password),
        is_admin=False
    )

    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Account created successfully",
        "user": {
            "id": new_user.id,
            "username": new_user.username,
            "is_admin": new_user.is_admin
        }
    }), 201

@app.route("/api/users", methods=["GET"])
@login_required
def get_users():
    if not current_user.is_admin:
        return jsonify({
            "success": False,
            "message": "Admin access required"
        }), 403

    users = User.query.order_by(User.id.asc()).all()

    return jsonify({
        "success": True,
        "users": [
            {
                "id": u.id,
                "username": u.username,
                "is_admin": u.is_admin
            }
            for u in users
        ]
    }), 200

@app.route("/api/users/<int:user_id>/toggle-admin", methods=["POST"])
@login_required
def toggle_admin(user_id):
    if not current_user.is_admin:
        return jsonify({"success": False, "message": "Admin access required"}), 403

    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404

    # Prevent admin from demoting themselves
    if user.id == current_user.id:
        return jsonify({"success": False, "message": "Cannot change your own role"}), 400

    user.is_admin = not user.is_admin
    db.session.commit()

    return jsonify({"success": True, "user": {"id": user.id, "is_admin": user.is_admin}})


@app.route("/api/users/<int:user_id>", methods=["DELETE"])
@login_required
def delete_user(user_id):
    if not current_user.is_admin:
        return jsonify({"success": False, "message": "Admin access required"}), 403

    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404

    # Prevent admin from deleting themselves
    if user.id == current_user.id:
        return jsonify({"success": False, "message": "Cannot delete your own account"}), 400

    db.session.delete(user)
    db.session.commit()

    return jsonify({"success": True, "message": f"User {user.username} deleted"})

@app.route("/api/user/update", methods=["POST"])
@login_required
def update_user():
    data = request.get_json() or {}

    new_username = data.get("username")
    current_password = data.get("current_password")
    new_password = data.get("new_password")

    user = current_user

    # ---- Update Username ----
    if new_username and new_username != user.username:
        existing = User.query.filter_by(username=new_username).first()
        if existing:
            return jsonify({
                "success": False,
                "message": "Username already taken"
            }), 409
        user.username = new_username

    # ---- Update Password ----
    if new_password:
        if not current_password or not check_password_hash(user.password, current_password):
            return jsonify({
                "success": False,
                "message": "Current password is incorrect"
            }), 401

        user.password = generate_password_hash(new_password)

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Account updated successfully",
        "user": {
            "id": user.id,
            "username": user.username,
            "is_admin": user.is_admin
        }
    })

@app.route("/api/me")
def me():
    if current_user.is_authenticated:
        return jsonify(
            {
                "authenticated": True,
                "user": {
                    "id": current_user.id,
                    "username": current_user.username,
                    "is_admin": current_user.is_admin,
                },
            }
        )
    return jsonify({"authenticated": False, "user": None})


# -------- DAMAGE LOG ROUTES --------
@app.route("/api/uploads/<filename>")
def serve_upload(filename):
    return send_from_directory(app.config["UPLOAD_FOLDER"], filename)


@app.route("/api/damage-logs", methods=["GET"])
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
        "report":         l.report,   
    } for l in logs]}), 200

@app.route('/api/damage-logs/reported', methods=['GET'])
@login_required
def get_reported_logs():
    logs = DamageLog.query.filter_by(report=True).order_by(DamageLog.timestamp.desc()).all()
    return jsonify({"logs": [{
        "id":             l.id,
        "timestamp":      l.timestamp.isoformat(),
        "trailer_number": l.trailer_number,
        "damaged":        l.damaged,
        "damage_type":    l.damage_type,
        "confidence":     l.confidence,
        "image_filename": l.image_filename,
        "uploaded_by":    l.uploaded_by,
        "report":         l.report,
    } for l in logs]}), 200

@app.route('/api/damage-logs/<int:log_id>/report', methods=['PATCH'])
@login_required
def mark_log_reported(log_id):
    log = DamageLog.query.get_or_404(log_id)
    log.report = True
    db.session.commit()
    return jsonify({"id": log.id, "report": log.report}), 200

@app.route("/api/damage-logs", methods=["POST"])
@login_required
def create_damage_log():
    # ✅ Use form instead of JSON
    form = request.form
    file = request.files.get("image")

    if not form.get("trailer_number"):
        return jsonify({"message": "trailer_number is required"}), 400

    filename = None

    # ✅ HANDLE IMAGE UPLOAD
    if file:
        safe_name = secure_filename(file.filename)
        filename = f"{uuid.uuid4()}_{safe_name}"
        file_path = os.path.join(app.config["UPLOAD_FOLDER"], filename)
        file.save(file_path)

    # ✅ CREATE LOG
    log = DamageLog(
        trailer_number=form.get("trailer_number"),
        damage_type=form.get("damage_type", ""),
        damaged=form.get("damaged") == "true",
        confidence=float(form.get("confidence") or 1.0),
        image_filename=filename,  # 🔥 SAVE IMAGE NAME
        uploaded_by=current_user.id,
        timestamp=datetime.utcnow(),
    )

    db.session.add(log)
    db.session.commit()

    return (
        jsonify(
            {
                "id": log.id,
                "timestamp": log.timestamp.isoformat(),
                "trailer_number": log.trailer_number,
                "damaged": log.damaged,
                "damage_type": log.damage_type,
                "confidence": log.confidence,
                "image_filename": log.image_filename,
                "uploaded_by": log.uploaded_by,
            }
        ),
        201,
    )


@app.route("/api/damage-logs/<int:log_id>", methods=["DELETE"])
@login_required
def delete_damage_log(log_id):
    log = DamageLog.query.get(log_id)

    if not log:
        return jsonify({"message": "Log not found"}), 404

    try:
        # Optional: delete image file too
        if log.image_filename:
            img_path = os.path.join(UPLOAD_FOLDER, log.image_filename)
            if os.path.exists(img_path):
                os.remove(img_path)

        db.session.delete(log)
        db.session.commit()
        return jsonify({"message": "Deleted successfully"}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500


# -------- REPORTS & LOGGING --------
@app.route("/api/logs", methods=["GET"])
@login_required
def get_reports_logs():
    """Fetches all damage records from the SQL database for the ReportsPage."""
    logs = DamageLog.query.order_by(DamageLog.timestamp.desc()).all()

    result = []
    for log in logs:
        result.append(
            {
                "id": log.id,
                "date": log.timestamp.isoformat(),
                "plate": log.trailer_number or "Unknown",
                "type": log.damage_type or "General",
                "location": "Main Chassis",  # Or pull from your metadata logic
                "img": (
                    f"/history_images/{log.image_filename}"
                    if log.image_filename
                    else None
                ),
                "description": f"Damage detected with {int((log.confidence or 0) * 100)}% confidence.",
            }
        )

    return jsonify(result)


# Route to delete a report
@app.route("/api/reports/<int:report_id>", methods=["DELETE"])
def delete_report(report_id):
    report = Report.query.get_or_404(report_id)
    try:
        db.session.delete(report)
        db.session.commit()
        return jsonify({"message": "Report deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


# Route to mark inspection as complete
# In combineApp.py
# --- ADD THESE TO combineApp.py ---


@app.route("/api/reports/<int:report_id>/complete", methods=["PATCH"])
@login_required
def complete_report(report_id):
    report = Report.query.get_or_404(report_id)
    try:
        report.action_taken = "Inspection Completed"
        db.session.commit()  # This saves it permanently to app.db
        return jsonify({"success": True, "message": "Marked as completed"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/reports/<int:report_id>/reopen", methods=["PATCH"])
@login_required
def reopen_report(report_id):
    report = Report.query.get_or_404(report_id)
    try:
        # Changes status back so it leaves the "Completed" filter
        report.action_taken = "Under Review"
        db.session.commit()  # This saves it permanently to app.db
        return jsonify({"success": True, "message": "Report reopened"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/stats/summary", methods=["GET"])
@login_required
def get_stats_summary():
    """Provides high-level stats for the top of the ReportsPage."""
    total_incidents = DamageLog.query.count()
    critical_count = DamageLog.query.filter_by(damage_type="Critical").count()

    return jsonify({
        "unresolved_critical": critical_count,
        "total_history": total_incidents,
        "daily_avg": round(total_incidents / 30, 1) if total_incidents > 0 else 0
    })


@app.route("/api/analytics/damage", methods=["GET"])
@login_required
def damage_analytics():
    range_type = request.args.get("range", "week")
    now = datetime.utcnow()

    if range_type == "day":
        start = now - timedelta(days=1)
    elif range_type == "week":
        start = now - timedelta(days=7)
    else:
        start = now - timedelta(days=30)

    if range_type == "day":
        volume_raw = (
            db.session.query(
                func.strftime("%H:00", DamageLog.timestamp).label("label"),
                func.count(DamageLog.id),
            )
            .filter(DamageLog.timestamp >= start)
            .group_by(func.strftime("%H:00", DamageLog.timestamp))
            .order_by(func.strftime("%H:00", DamageLog.timestamp))
            .all()
        )

        volume_data = [{"day": v.label, "trucks": v[1]} for v in volume_raw]

    elif range_type == "week":
        day_order = func.strftime("%w", DamageLog.timestamp)
        volume_raw = (
            db.session.query(
                func.strftime("%w", DamageLog.timestamp).label("label"),
                func.count(DamageLog.id),
            )
            .filter(DamageLog.timestamp >= start)
            .group_by(func.strftime("%w", DamageLog.timestamp))
            .order_by(day_order)
            .all()
        )

        day_names = {
            "0": "Sun",
            "1": "Mon",
            "2": "Tue",
            "3": "Wed",
            "4": "Thu",
            "5": "Fri",
            "6": "Sat",
        }
        volume_data = [
            {"day": day_names.get(v.label, v.label), "trucks": v[1]} for v in volume_raw
        ]

    else:
        volume_raw = (
            db.session.query(
                func.strftime("%m/%d", DamageLog.timestamp).label("label"),
                func.count(DamageLog.id),
            )
            .filter(DamageLog.timestamp >= start)
            .group_by(func.strftime("%m/%d", DamageLog.timestamp))
            .order_by(func.strftime("%m/%d", DamageLog.timestamp))
            .all()
        )

        volume_data = [{"day": v.label, "trucks": v[1]} for v in volume_raw]

    # ---- ALERTS ----
    alerts = (
        DamageLog.query.filter(DamageLog.timestamp >= start, DamageLog.damaged == True)
        .order_by(DamageLog.timestamp.desc())
        .limit(10)
        .all()
    )

    alerts_data = [
        {
            "id": a.id,
            "plate": a.trailer_number,
            "type": "Critical" if a.confidence and a.confidence > 0.8 else "Moderate",
            "time": a.timestamp.strftime("%I:%M %p"),
        }
        for a in alerts
    ]

    # ---- BREAKDOWN ----
    critical_count = DamageLog.query.filter(
        DamageLog.timestamp >= start,
        DamageLog.damaged == True,
        DamageLog.confidence >= 0.75,
    ).count()

    moderate_count = DamageLog.query.filter(
        DamageLog.timestamp >= start,
        DamageLog.damaged == True,
        DamageLog.confidence < 0.75,
    ).count()

    clean_count = DamageLog.query.filter(
        DamageLog.timestamp >= start, DamageLog.damaged == False
    ).count()

    breakdown_data = [
        {"name": "Critical", "value": critical_count},
        {"name": "Moderate", "value": moderate_count},
        {"name": "Clean", "value": clean_count},
    ]

    peak_hour_row = (
        db.session.query(
            func.strftime("%H", DamageLog.timestamp).label("hour"),
            func.count(DamageLog.id).label("cnt"),
        )
        .filter(DamageLog.timestamp >= start)
        .group_by(func.strftime("%H", DamageLog.timestamp))
        .order_by(func.count(DamageLog.id).desc())
        .first()
    )

    if peak_hour_row:
        hour_int = int(peak_hour_row.hour)
        suffix = "AM" if hour_int < 12 else "PM"
        hour_12 = hour_int % 12 or 12
        peak = f"{hour_12:02d}:00 {suffix}"
    else:
        peak = "N/A"

    all_logs = (
        db.session.query(DamageLog.trailer_number, DamageLog.timestamp)
        .filter(DamageLog.timestamp >= start)
        .order_by(DamageLog.trailer_number, DamageLog.timestamp)
        .all()
    )

    gaps = []
    prev = {}
    for log in all_logs:
        key = log.trailer_number
        if key in prev:
            gap = (log.timestamp - prev[key]).total_seconds()
            if gap < 3600:
                gaps.append(gap)
        prev[key] = log.timestamp

    avg_detection_time = round(sum(gaps) / len(gaps), 1) if gaps else 0.0

    total_logs = DamageLog.query.filter(DamageLog.timestamp >= start).count()
    confident_logs = DamageLog.query.filter(
        DamageLog.timestamp >= start, DamageLog.confidence >= 0.5
    ).count()

    accuracy = round((confident_logs / total_logs * 100), 1) if total_logs else 0.0

    vitals = {
        "peak": peak,
        "avg_detection_time": avg_detection_time,
        "accuracy": accuracy,
    }

    return jsonify(
        {
            "volume": volume_data,
            "alerts": alerts_data,
            "breakdown": breakdown_data,
            "vitals": vitals,
        }
    )


@app.route("/api/camera/<int:camera_id>/live-processed")  # process live footage route
@login_required  # login required
def camera_live_processed(camera_id):
    source = VIDEO_SOURCES.get(camera_id)  # get camera source
    if source is None:
        return "Not found", 404

    def generate():
        cap = cv2.VideoCapture(
            source, cv2.CAP_AVFOUNDATION
        )  # splice camera live into frames
        print(f"[PROC] Trying camera source: {source}")
        print(f"[PROC] isOpened: {cap.isOpened()}")

        if not cap.isOpened():
            return

        prev_gray = None  # gray frame for motion detection
        frame_idx = 0  # frame we are currently on
        motion_active = False  # motion active initialization
        frames_since_motion = 0

        last_processed = None  # initialize last processed frame
        last_has_damage = False  # initialize last damage frame
        last_data = {"ocr_license_plates": [], "ocr_trailer_numbers": []}

        last_infer_time = 0.0  # time for running model for motion

        # two-mode system
        tracking_active = False
        tracking_miss_count = 0
        tracking_miss_limit = 5

        # timing
        search_interval_seconds = 1.0  # while motion exists but nothing found yet
        tracking_interval_seconds = 0.35  # faster once something is found
        motion_reset_frames = 15

        try:
            while True:
                ret, frame = cap.read()  # run frames
                if not ret:
                    print(f"[PROC] Failed to read frame from source: {source}")
                    break

                frame_idx += 1  # update current frames
                display_frame = frame.copy()  # display frames

                cv2.putText(  # display frame number
                    display_frame,
                    f"Frame: {frame_idx}",
                    (20, 130),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    1.0,
                    (255, 255, 255),
                    2,
                )

                # cheap motion detection every frame
                current_gray, motion_found = detect_motion(prev_gray, frame)
                prev_gray = current_gray

                if motion_found:
                    if not motion_active:  # if motion is not active
                        motion_active = True
                        print(f"[PROC] Motion started at frame {frame_idx}")
                    frames_since_motion = 0
                else:
                    if motion_active:
                        frames_since_motion += (
                            1  # detect if motion is active with comparing
                        )
                        if frames_since_motion >= motion_reset_frames:
                            motion_active = False
                            tracking_active = False
                            tracking_miss_count = 0
                            print(f"[PROC] Motion ended near frame {frame_idx}")

                # choose interval based on state
                current_interval = (
                    tracking_interval_seconds
                    if tracking_active
                    else search_interval_seconds
                )

                now = time.time()

                # only run heavy pipeline when motion is active
                if motion_active and (now - last_infer_time >= current_interval):
                    try:
                        # resize for speed
                        small_frame = cv2.resize(
                            frame, (960, 540)
                        )  # change config if you want to be faster

                        processed, data, has_damage = process_frame_logic(
                            small_frame
                        )  # run model

                        # found something worth tracking
                        found_target = (
                            has_damage
                            or len(data.get("ocr_license_plates", [])) > 0
                            or len(data.get("ocr_trailer_numbers", [])) > 0
                        )

                        # tracking logic
                        if found_target:
                            if not tracking_active:
                                print(f"[PROC] Tracking started at frame {frame_idx}")
                            tracking_active = True
                            tracking_miss_count = 0
                        else:
                            if tracking_active:
                                tracking_miss_count += 1
                                print(
                                    f"[PROC] Tracking miss {tracking_miss_count}/"
                                    f"{tracking_miss_limit} at frame {frame_idx}"
                                )
                                if tracking_miss_count >= tracking_miss_limit:
                                    tracking_active = False
                                    tracking_miss_count = 0
                                    print(
                                        f"[PROC] Tracking stopped at frame {frame_idx}"
                                    )

                        processed = cv2.resize(
                            processed, (frame.shape[1], frame.shape[0])
                        )

                        last_processed = processed
                        last_has_damage = has_damage
                        last_data = data
                        last_infer_time = now

                        print(  # prints for debugging
                            f"[PROC] frame={frame_idx} "
                            f"motion={motion_active} "
                            f"tracking={tracking_active} "
                            f"damage={has_damage} "
                            f"plates={data.get('ocr_license_plates', [])} "
                            f"trailers={data.get('ocr_trailer_numbers', [])}"
                        )

                    except Exception as e:
                        print("[PROC] Processing error:", e)

                # show latest processed frame only while tracking,
                # otherwise show live raw frame
                if tracking_active and last_processed is not None:
                    display_frame = last_processed.copy()

                # damage/clean banner from latest inference
                status_text = "DAMAGE" if last_has_damage else "CLEAN"
                status_color = (0, 0, 255) if last_has_damage else (0, 255, 0)

                cv2.rectangle(
                    display_frame, (20, 20), (260, 90), status_color, -1
                )  # annotations
                cv2.putText(
                    display_frame,
                    status_text,
                    (40, 65),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    1.2,
                    (255, 255, 255),
                    3,
                )

                # small info overlay
                mode_text = (
                    "TRACKING"
                    if tracking_active
                    else ("SEARCHING" if motion_active else "IDLE")
                )
                cv2.putText(
                    display_frame,
                    mode_text,
                    (20, 170),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.9,
                    (255, 255, 255),
                    2,
                )

                trailer_text = (
                    last_data["ocr_trailer_numbers"][0]
                    if last_data.get("ocr_trailer_numbers")
                    else "NONE"
                )
                plate_text = (
                    last_data["ocr_license_plates"][0]
                    if last_data.get("ocr_license_plates")
                    else "NONE"
                )

                cv2.putText(
                    display_frame,
                    f"Trailer: {trailer_text}",
                    (20, 210),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.75,
                    (255, 255, 255),
                    2,
                )
                cv2.putText(
                    display_frame,
                    f"Plate: {plate_text}",
                    (20, 245),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.75,
                    (255, 255, 255),
                    2,
                )

                ok, buffer = cv2.imencode(".jpg", display_frame)
                if not ok:
                    continue

                yield (
                    b"--frame\r\n"
                    b"Content-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n"
                )

                time.sleep(0.02)

        finally:
            cap.release()

    return Response(generate(), mimetype="multipart/x-mixed-replace; boundary=frame")


# -------- INIT --------
if __name__ == "__main__":
    with app.app_context():
        db.create_all()

        if User.query.count() == 0:
            db.session.add_all([
                User(username="admin", password=generate_password_hash("admin123"), is_admin=True),
            ])
            db.session.commit()
            print("[INIT] Default users created")
        else:
            print("[INIT] Database already exists, skipping seed")

    try:
        process_frame_logic(np.zeros((360, 640, 3), dtype=np.uint8))
        print("[INIT] Model warmup complete")
    except Exception as e:
        print("[INIT] Model warmup failed:", e)

    app.run(debug=True, use_reloader=False)
