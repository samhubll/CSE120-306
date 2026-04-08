import os
import uuid
import functools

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
os.environ["CORE_MODEL_YOLO_WORLD_ENABLED"] = "False"

import cv2  # noqa: E402
from inference import get_model  # noqa: E402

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

# -------- Roboflow / AI config --------
DAMAGE_MODEL_ID = "trailer-damage-cf1wf/4"
LICENSE_MODEL_ID = "trailer-l9vad-7qr6p/2"
ROBOFLOW_API_KEY = "REDACTED_ROBOFLOW_KEY"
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


# -------- Auth / DB --------
login_manager = LoginManager()
login_manager.init_app(app)


class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)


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


# -------- Optional video routes from current backend 
_cameras = {}

VIDEO_SOURCES = {
    0: "videos/guard_shack2-Channel1.mp4",
    1: "videos/guard_shack2-Channel2.mp4",
    2: "videos/guard_shack2-Channel3.mp4",
    4: "videos/video5.mp4",
    5: "videos/video6.mp4",
}


def _get_camera(camera_id):
    if camera_id not in _cameras:
        source = VIDEO_SOURCES.get(camera_id)
        if source is None:
            return None
        cap = cv2.VideoCapture(source)
        if not cap.isOpened():
            return None
        _cameras[camera_id] = cap
    return _cameras[camera_id]


@app.route("/api/camera/<int:camera_id>/video")
@login_required
def camera_video(camera_id):
    source = VIDEO_SOURCES.get(camera_id)
    if source is None:
        return "Not found", 404

    directory = os.path.dirname(os.path.abspath(source))
    filename = os.path.basename(source)
    return send_from_directory(directory, filename)



def filter_predictions(predictions, threshold=0.40):
    filtered = []
    for pred in predictions:
        confidence = pred.get("confidence", 0)
        if confidence >= threshold:
            filtered.append(pred)
    return filtered


def analyze_uploaded_image(image_path):
    damage_results = get_damage_model().infer(image_path)[0]
    license_results = get_license_model().infer(image_path)[0]

    damage_data = damage_results.dict()
    license_data = license_results.dict()

    damage_predictions = filter_predictions(
        damage_data.get("predictions", []),
        CONFIDENCE_THRESHOLD
    )
    license_predictions = filter_predictions(
        license_data.get("predictions", []),
        CONFIDENCE_THRESHOLD
    )

    damage_detected = len(damage_predictions) > 0

    return {
        "damage_detected": damage_detected,
        "damage_predictions": damage_predictions,
        "license_predictions": license_predictions
    }


# -------- Damage monitor route --------
@app.route("/api/analyze-image", methods=["POST"])
@login_required
def analyze_image_route():
    if "image" not in request.files:
        return jsonify({
            "success": False,
            "message": "No image uploaded"
        }), 400

    file = request.files["image"]

    if file.filename == "":
        return jsonify({
            "success": False,
            "message": "No file selected"
        }), 400

    filename = secure_filename(file.filename)
    unique_filename = f"{uuid.uuid4()}_{filename}"
    filepath = os.path.join(app.config["UPLOAD_FOLDER"], unique_filename)
    file.save(filepath)

    try:
        result = analyze_uploaded_image(filepath)

        return jsonify({
            "success": True,
            "filename": filename,
            "result": result
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500

    finally:
        if os.path.exists(filepath):
            try:
                os.remove(filepath)
            except OSError:
                pass


# -------- Existing upload placeholder route --------
@app.route("/api/detect", methods=["POST"])
@login_required
def detect():
    if "image" not in request.files:
        return jsonify({
            "success": False,
            "message": "No image uploaded"
        }), 400

    file = request.files["image"]
    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config["UPLOAD_FOLDER"], filename)
    file.save(filepath)

    return jsonify({
        "success": True,
        "message": "Image received",
        "file": filename
    }), 200


# -------- User setup routes --------
@app.route("/api/seed", methods=["POST"])
def seed():
    if User.query.count() > 0:
        return jsonify({"message": "Already seeded"}), 400

    users = [
        User(
            username="admin",
            password=generate_password_hash("admin123"),
            is_admin=True
        ),
        User(
            username="user",
            password=generate_password_hash("user123"),
            is_admin=False
        ),
    ]

    db.session.add_all(users)
    db.session.commit()
    return jsonify({"message": "Users seeded!"}), 201


@app.route("/api/users", methods=["GET"])
@login_required
def get_users():
    users = User.query.all()
    return jsonify({
        "users": [
            {
                "id": u.id,
                "username": u.username,
                "is_admin": u.is_admin
            }
            for u in users
        ]
    }), 200


@app.route("/api/register", methods=["POST"])
def register():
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

    if User.query.filter_by(username=username).first():
        return jsonify({
            "success": False,
            "message": "Username already exists"
        }), 409

    new_user = User(
        username=username,
        password=generate_password_hash(password),
        is_admin=False
    )
    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Account created!"
    }), 201


@app.route('/api/users/<int:user_id>/toggle-admin', methods=['POST'])
@login_required
@admin_required
def toggle_admin(user_id):
    user = User.query.get(user_id)
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404
    user.is_admin = not user.is_admin
    db.session.commit()
    return jsonify({
        "success": True,
        "user": {
            "id": user.id,
            "username": user.username,
            "is_admin": user.is_admin
        }
    }), 200


@app.route('/api/users/<int:user_id>', methods=['DELETE'])
@login_required
@admin_required
def delete_user(user_id):
    if user_id == current_user.id:
        return jsonify({"success": False, "message": "Cannot delete your own account"}), 400
    user = User.query.get(user_id)
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404
    db.session.delete(user)
    db.session.commit()
    return jsonify({"success": True, "message": "User deleted"}), 200


# if __name__ == "__main__":
#     with app.app_context():
#         db.create_all()
#     app.run(debug=True, threaded=True)

if __name__ == "__main__":
    with app.app_context():
        # 1. Create the database tables if they don't exist
        db.create_all()
        
        # 2. Check if our hardcoded admin already exists
        admin_user = User.query.filter_by(username="admin").first()
        
        if not admin_user:
            print("Creating hardcoded admin account...")
            hardcoded_admin = User(
                username="admin",
                password=generate_password_hash("admin123"),
                is_admin=True
            )
            db.session.add(hardcoded_admin)
            db.session.commit()
            print("Admin account 'admin' is ready.")
        else:
            print("Admin account already exists in database.")

    # 3. Start the Flask server
    app.run(debug=True, threaded=True)
    
    class Detection(db.Model):
        # This class defines the 'detections' table in our database.
        # It records every time a truck is analyzed by the AI.
        __tablename__ = "detections"

        # Unique ID for each record (Primary Key)
        id = db.Column(db.Integer, primary_key=True)

        # Automatically records the date and time when the entry is created
        # This is what allows us to filter by Day/Week/Month for the client
        timestamp = db.Column(db.DateTime, default=db.func.now())

        # Stores the path or name of the image file for future reference/audit
        filename = db.Column(db.String(200))

        # A simple True/False flag based on the AI's damage detection result
        damage_found = db.Column(db.Boolean, default=False)

        # Stores the AI's confidence score (e.g., 0.85 for 85%)
        confidence = db.Column(db.Float)

        # Stores the text extracted by the license plate OCR model
        license_plate = db.Column(db.String(20))
        
    class Detection(db.Model):
        __tablename__ = "detections"
        id = db.Column(db.Integer, primary_key=True)
        timestamp = db.Column(db.DateTime, default=db.func.now())
        filename = db.Column(db.String(200))
        damage_found = db.Column(db.Boolean, default=False)
        
        # NEW: Categorize damage (None, Minor, Moderate, Critical)
        severity = db.Column(db.String(20), default="None") 
        
        # NEW: Speed metric (How many seconds the AI took)
        processing_time = db.Column(db.Float) 
        
        confidence = db.Column(db.Float)
        license_plate = db.Column(db.String(20))