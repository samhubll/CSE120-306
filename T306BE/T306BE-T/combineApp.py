import os
import uuid
import functools
import threading
import time
from datetime import datetime

from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from flask_login import (
    LoginManager,
    UserMixin,
    login_user,
    login_required,
    current_user,
    logout_user,
)
from flask_sqlalchemy import SQLAlchemy
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash

# Set inference env flags BEFORE importing get_model
os.environ["CORE_MODEL_SAM_ENABLED"] = "False"
os.environ["CORE_MODEL_SAM3_ENABLED"] = "False"
os.environ["CORE_MODEL_GAZE_ENABLED"] = "False"
os.environ["CORE_MODEL_YOLO_WORLD_ENABLED"] = "False" #


import cv2  # noqa: E402
from inference import get_model  # noqa: E402
from roboflow_services import run_video_analysis_for_file  # noqa: E402

load_dotenv()

app = Flask(__name__)

app.secret_key = os.getenv("SECRET_KEY", "fallback-secret")
app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL", "sqlite:///app.db")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

CORS(app, supports_credentials=True)

db = SQLAlchemy(app)

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

VIDEO_UPLOAD_FOLDER = "uploaded_videos"
DAMAGE_LOGS_FOLDER = "damage_logs"

os.makedirs(VIDEO_UPLOAD_FOLDER, exist_ok=True)
os.makedirs(DAMAGE_LOGS_FOLDER, exist_ok=True)

jobs = {}
jobs_lock = threading.Lock()

# -------- Roboflow / AI config --------
DAMAGE_MODEL_ID = "trailer-damage-cf1wf/4"
LICENSE_MODEL_ID = "trailer-l9vad-7qr6p/2"
ROBOFLOW_API_KEY = os.getenv("ROBOFLOW_API_KEY", "ROBOFLOW_API_KEY")
CONFIDENCE_THRESHOLD = 0.40

damage_model = None
license_model = None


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


# -------- Auth / DB Models --------
login_manager = LoginManager()
login_manager.init_app(app)


class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)

    logs = db.relationship('DamageLog', backref='author', lazy=True)

class Detection(db.Model):
    """
    Records every time a truck is analyzed by the AI.
    Contains timing, severity, and license data.
    """
    __tablename__ = "detections"

    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=db.func.now())
    filename = db.Column(db.String(200))
    damage_found = db.Column(db.Boolean, default=False)
    
    # Severity categorization (None, Minor, Moderate, Critical)
    severity = db.Column(db.String(20), default="None") 
    
    # Speed metric (How many seconds the AI took)
    processing_time = db.Column(db.Float) 
    
    confidence = db.Column(db.Float)
    license_plate = db.Column(db.String(20))


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


@login_manager.unauthorized_handler
def unauthorized():
    return jsonify({
        "success": False,
        "message": "Authentication required"
    }), 401


def admin_required(func):
    @functools.wraps(func)
    def decorated_view(*args, **kwargs):
        if not current_user.is_authenticated:
            return jsonify({
                "success": False,
                "message": "Authentication required"
            }), 401

        if not current_user.is_admin:
            return jsonify({
                "success": False,
                "message": "Admin access required"
            }), 403

        return func(*args, **kwargs)
    return decorated_view

def process_video_job(job_id, video_path, run_folder):
    try:
        summary = run_video_analysis_for_file(
            video_path=video_path,
            output_root=run_folder,
            job_id=job_id,
            jobs=jobs,
            jobs_lock=jobs_lock
        )

        with jobs_lock:
            if job_id in jobs:
                jobs[job_id]["summary"] = summary
                jobs[job_id]["processing_done"] = True

    except Exception as e:
        import traceback
        traceback.print_exc()
        with jobs_lock:
            if job_id in jobs:
                jobs[job_id]["error"] = str(e)
                jobs[job_id]["processing_done"] = True

    finally:
        if os.path.exists(video_path):
            try:
                os.remove(video_path)
            except OSError:
                pass


# -------- Basic routes --------
@app.route("/")
def index():
    return jsonify({
        "message": "Flask API is running"
    }), 200


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()

    if not data:
        return jsonify({
            "success": False,
            "message": "Missing JSON body"
        }), 400

    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        return jsonify({
            "success": False,
            "message": "Username and password are required"
        }), 400

    user = User.query.filter_by(username=username).first()

    if user and check_password_hash(user.password, password):
        login_user(user)
        return jsonify({
            "success": True,
            "message": "Login successful",
            "user": {
                "id": user.id,
                "username": user.username,
                "is_admin": user.is_admin
            }
        }), 200

    return jsonify({
        "success": False,
        "message": "Invalid credentials"
    }), 401


@app.route("/api/logout", methods=["POST"])
@login_required
def logout():
    logout_user()
    return jsonify({
        "success": True,
        "message": "Logged out successfully"
    }), 200


@app.route("/api/me", methods=["GET"])
def get_current_user():
    if current_user.is_authenticated:
        return jsonify({
            "success": True,
            "authenticated": True,
            "user": {
                "id": current_user.id,
                "username": current_user.username,
                "is_admin": current_user.is_admin
            }
        }), 200

    return jsonify({
        "success": True,
        "authenticated": False,
        "user": None
    }), 200


@app.route("/api/admin", methods=["GET"])
@login_required
def admin_panel():
    return jsonify({
        "success": True,
        "message": "Welcome, admin! This is restricted content."
    }), 200

@app.route("/api/analyze-video", methods=["POST"])
@login_required
def analyze_video_route():
    if "video" not in request.files:
        return jsonify({"success": False, "message": "No video uploaded"}), 400

    file = request.files["video"]
    if file.filename == "":
        return jsonify({"success": False, "message": "No file selected"}), 400

    filename = secure_filename(file.filename)
    unique_video_name = f"{uuid.uuid4()}_{filename}"
    uploaded_video_path = os.path.join(VIDEO_UPLOAD_FOLDER, unique_video_name)
    file.save(uploaded_video_path)

    job_id = uuid.uuid4().hex
    run_id = datetime.now().strftime("%Y-%m-%d_%H-%M-%S") + "_" + uuid.uuid4().hex[:6]
    run_folder = os.path.join(DAMAGE_LOGS_FOLDER, run_id)
    os.makedirs(run_folder, exist_ok=True)

    with jobs_lock:
        jobs[job_id] = {
            "latest_frame": None,
            "processing_done": False,
            "error": None,
            "summary": None,
            "run_id": run_id,
            "run_folder": run_folder,
        }

    thread = threading.Thread(
        target=process_video_job,
        args=(job_id, uploaded_video_path, run_folder),
        daemon=True
    )
    thread.start()

    return jsonify({
        "success": True,
        "job_id": job_id,
        "run_id": run_id,
        "live_url": f"/api/jobs/{job_id}/live",
        "status_url": f"/api/jobs/{job_id}/status"
    }), 202

@app.route("/api/jobs/<job_id>/live")
@login_required
def stream_job_live(job_id):
    def generate():
        while True:
            with jobs_lock:
                job = jobs.get(job_id)
                if not job:
                    break
                frame = None if job["latest_frame"] is None else job["latest_frame"].copy()
                done = job["processing_done"]

            if frame is None:
                if done:
                    break
                time.sleep(0.05)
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

            if done:
                time.sleep(0.5)

    return send_from_directory(".", ".") if False else app.response_class(
        generate(),
        mimetype="multipart/x-mixed-replace; boundary=frame"
    )


@app.route("/api/jobs/<job_id>/status")
@login_required
def job_status(job_id):
    with jobs_lock:
        job = jobs.get(job_id)

        if not job:
            return jsonify({
                "success": False,
                "message": "Job not found"
            }), 404

        return jsonify({
            "success": True,
            "processing_done": job["processing_done"],
            "error": job["error"],
            "summary": job["summary"],
            "run_id": job["run_id"]
        }), 200
    


# -------- Video Sources --------
VIDEO_SOURCES = {
    0: "videos/guard_shack2-Channel1.mp4",
    1: "videos/guard_shack2-Channel2.mp4",
    2: "videos/guard_shack2-Channel3.mp4",
    4: "videos/video5.mp4",
    5: "videos/video6.mp4",
}


@app.route("/api/camera/<int:camera_id>/video")
@login_required
def camera_video(camera_id):
    source = VIDEO_SOURCES.get(camera_id)
    if source is None:
        return "Not found", 404

    directory = os.path.dirname(os.path.abspath(source))
    filename = os.path.basename(source)
    return send_from_directory(directory, filename)


# -------- AI Analysis Helpers --------
def filter_predictions(predictions, threshold=0.40):
    filtered = []
    for pred in predictions:
        confidence = pred.get("confidence", 0)
        if confidence >= threshold:
            filtered.append(pred)
    return filtered


def analyze_uploaded_image(image_path):
    import time
    start_time = time.time()

    damage_results = get_damage_model().infer(image_path)
    license_results = get_license_model().infer(image_path)

    def extract_predictions(results):
        predictions = []
        if isinstance(results, list):
            for r in results:
                if hasattr(r, 'predictions'):
                    predictions.extend([p.dict() for p in r.predictions])
        elif hasattr(results, 'dict'):
            predictions = results.dict().get("predictions", [])
        return predictions

    damage_predictions = filter_predictions(extract_predictions(damage_results), CONFIDENCE_THRESHOLD)
    license_predictions = filter_predictions(extract_predictions(license_results), CONFIDENCE_THRESHOLD)

    damage_detected = len(damage_predictions) > 0
    end_time = time.time()

    return {
        "damage_detected": damage_detected,
        "damage_predictions": damage_predictions,
        "license_predictions": license_predictions,
        "processing_time": round(end_time - start_time, 2)
    }


@app.route("/api/analyze-image", methods=["POST"])
@login_required
def analyze_image_route():
    if "image" not in request.files:
        return jsonify({"success": False, "message": "No image uploaded"}), 400

    file = request.files["image"]
    if file.filename == "":
        return jsonify({"success": False, "message": "No file selected"}), 400

    filename = secure_filename(file.filename)
    unique_filename = f"{uuid.uuid4()}_{filename}"
    filepath = os.path.join(app.config["UPLOAD_FOLDER"], unique_filename)
    file.save(filepath)

    try:
        result = analyze_uploaded_image(filepath)
        
        # Save to database
        new_detection = Detection(
            filename=unique_filename,
            damage_found=result["damage_detected"],
            processing_time=result["processing_time"],
            license_plate=(
                result["license_predictions"][0].get("class", "Unknown")
                if result["license_predictions"] else "Unknown"
        )
        )
        db.session.add(new_detection)
        db.session.commit()

        #extract trailer number once
        license_preds = result.get("license_predictions", [])
        trailer_num = license_preds[0].get("class_name") if license_preds else "Unknown"

        #save to DB
        damage_preds = result.get("damage_predictions", [])

        #if no damage detected, save one 'clean' log
        if not damage_preds:
            log = DamageLog(
                trailer_number = trailer_num,
                damaged        = False,
                image_filename = unique_filename,
                uploaded_by    = current_user.id
            )
            db.session.add(log)
        else:
            #if damage detected, log each specific instance
            for pred in damage_preds:
                log = DamageLog(
                    trailer_number = trailer_num,
                    damaged        = True,
                    damage_type    = pred.get("class_name"),
                    confidence     = pred.get("confidence"),
                    image_filename = unique_filename,
                    bbox_x         = pred.get("x"),
                    bbox_y         = pred.get("y"),
                    bbox_width     = pred.get("width"),
                    bbox_height    = pred.get("height"),
                    uploaded_by    = current_user.id,
                )
                db.session.add(log)
        
        db.session.commit()

        return jsonify({
            "success": True,
            "filename": filename,
            "result": result
        }), 200

    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

    # finally:
    #     if os.path.exists(filepath):
    #         try:
    #             os.remove(filepath)
    #         except OSError:
    #             pass


# -------- User Management --------
@app.route("/api/seed", methods=["POST"])
def seed():
    if User.query.count() > 0:
        return jsonify({"message": "Already seeded"}), 400

    users = [
        User(username="admin", password=generate_password_hash("admin123"), is_admin=True),
        User(username="user", password=generate_password_hash("user123"), is_admin=False),
    ]

    db.session.add_all(users)
    db.session.commit()
    return jsonify({"message": "Users seeded!"}), 201


@app.route("/api/users", methods=["GET"])
@login_required
def get_users():
    users = User.query.all()
    return jsonify({
        "users": [{"id": u.id, "username": u.username, "is_admin": u.is_admin} for u in users]
    }), 200


@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        return jsonify({"success": False, "message": "Username and password required"}), 400

    if User.query.filter_by(username=username).first():
        return jsonify({"success": False, "message": "Username exists"}), 409

    new_user = User(username=username, password=generate_password_hash(password), is_admin=False)
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"success": True, "message": "Account created!"}), 201


@app.route('/api/users/<int:user_id>/toggle-admin', methods=['POST'])
@login_required
@admin_required
def toggle_admin(user_id):
    user = User.query.get(user_id)
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404
    user.is_admin = not user.is_admin
    db.session.commit()
    return jsonify({"success": True, "user": {"id": user.id, "is_admin": user.is_admin}}), 200


@app.route('/api/users/<int:user_id>', methods=['DELETE'])
@login_required
@admin_required
def delete_user(user_id):
    if user_id == current_user.id:
        return jsonify({"success": False, "message": "Cannot delete yourself"}), 400
    user = User.query.get(user_id)
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404
    db.session.delete(user)
    db.session.commit()
    return jsonify({"success": True, "message": "User deleted"}), 200

from datetime import datetime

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
        group_format = func.to_char(DamageLog.timestamp, 'HH24:00')
    elif range_type == 'week':
        start = now - timedelta(days=7)
        group_format = func.to_char(DamageLog.timestamp, 'Dy')
    else:
        start = now - timedelta(days=30)
        group_format = func.to_char(DamageLog.timestamp, 'IW')

    logs = DamageLog.query.filter(DamageLog.timestamp >= start)

    # ---- VOLUME ----
    if range_type == 'day':
        volume_raw = db.session.query(
            func.to_char(DamageLog.timestamp, 'HH24:00').label("label"),
            func.count(DamageLog.id)
        ).filter(DamageLog.timestamp >= start)\
        .group_by(func.to_char(DamageLog.timestamp, 'HH24:00'))\
        .order_by(func.to_char(DamageLog.timestamp, 'HH24:00'))\
        .all()

    elif range_type == 'week':
        day_order = case(
            (func.to_char(DamageLog.timestamp, 'Dy') == 'Mon', 1),
            (func.to_char(DamageLog.timestamp, 'Dy') == 'Tue', 2),
            (func.to_char(DamageLog.timestamp, 'Dy') == 'Wed', 3),
            (func.to_char(DamageLog.timestamp, 'Dy') == 'Thu', 4),
            (func.to_char(DamageLog.timestamp, 'Dy') == 'Fri', 5),
            (func.to_char(DamageLog.timestamp, 'Dy') == 'Sat', 6),
            (func.to_char(DamageLog.timestamp, 'Dy') == 'Sun', 7),
            else_=8
        )
        volume_raw = db.session.query(
            func.to_char(DamageLog.timestamp, 'Dy').label("label"),
            func.count(DamageLog.id)
        ).filter(DamageLog.timestamp >= start)\
        .group_by(func.to_char(DamageLog.timestamp, 'Dy'))\
        .order_by(day_order)\
        .all()

    else:  # month
        volume_raw = db.session.query(
            func.to_char(DamageLog.timestamp, 'MM/DD').label("label"),
            func.count(DamageLog.id)
        ).filter(DamageLog.timestamp >= start)\
        .group_by(func.to_char(DamageLog.timestamp, 'MM/DD'))\
        .order_by(func.to_char(DamageLog.timestamp, 'MM/DD'))\
        .all()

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
    total_in_range = DamageLog.query.filter(DamageLog.timestamp >= start).count() or 1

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
        func.to_char(DamageLog.timestamp, 'HH12 AM').label("hour"),
        func.count(DamageLog.id).label("cnt")
    ).filter(DamageLog.timestamp >= start)\
    .group_by(func.to_char(DamageLog.timestamp, 'HH12 AM'))\
    .order_by(func.count(DamageLog.id).desc())\
    .first()

    peak = peak_hour_row.hour.strip() if peak_hour_row else "N/A"

    LogA = aliased(DamageLog, name="log_a")
    LogB = aliased(DamageLog, name="log_b")

    detection_times = db.session.query(
        func.avg(
            func.extract('epoch', LogB.timestamp) - func.extract('epoch', LogA.timestamp)
        )
    ).select_from(LogA)\
    .join(LogB, (LogA.trailer_number == LogB.trailer_number) & (LogB.timestamp > LogA.timestamp))\
    .filter(
        LogA.timestamp >= start,
        LogB.timestamp >= start
    ).scalar()

    avg_detection_time = round(detection_times, 1) if detection_times else 0.0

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

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
    app.run(debug=True, threaded=True)