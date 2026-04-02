from flask import Flask, jsonify, request, Response, send_from_directory
from flask_login import LoginManager, UserMixin, login_user, login_required, current_user, logout_user
from flask_cors import CORS #jas: changes
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv
import functools, os
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash

import cv2
import sys, time

load_dotenv()

app = Flask(__name__)

app.secret_key = os.getenv('SECRET_KEY', 'fallback-secret')
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
CORS(app)

db = SQLAlchemy(app)

#jas
UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

login_manager = LoginManager()
login_manager.init_app(app)

class User(UserMixin, db.Model):
#     def __init__(self, id, username, password, is_admin=False):
#         self.id = id
#         self.username = username
#         self.password = password
#         self.is_admin = is_admin

# users = {
#     '1': User('1', 'admin', 'admin123', is_admin=True),
#     '2': User('2', 'user', 'user123', is_admin=False),
#     '3': User('3', 'SH', 'change-me', is_admin=True),
# }
    __tablename__ = 'users'
    id       = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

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

#Routes
@app.route('/')
def index():
    return jsonify({
        "message": "Flask API is running"
    }), 200

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()

    if not data:
        return jsonify({
            "success": False,
            "message": "Missing JSON body"
        }), 400

   
    # password = data.get('password')

    # if not username or not password:
    #     return jsonify({
    #         "success": False,
    #         "message": "Username and password are required"
    #     }), 400

    # user = next((u for u in users.values() if u.username == username), None)
    
    user = User.query.filter_by(username=data.get('username')).first()

    if user and check_password_hash(user.password, data.get('password')):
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

@app.route('/api/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify({
        "success": True,
        "message": "Logged out successfully"
    }), 200

@app.route('/api/me', methods=['GET'])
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


_cameras = {}

VIDEO_SOURCES = {
    0: "videos/guard_shack2-Channel1.mp4",
    1: "videos/guard_shack2-Channel2.mp4",
}


def _get_camera(camera_id):
    #assignes camera ID Values to each video source, needs to be slighly altered in the source=VIDEO_SOURCES array to accept actual cameras. 
    if camera_id not in _cameras:
        source = VIDEO_SOURCES.get(camera_id)
        if source is None:
            return None
        cap = cv2.VideoCapture(source)
        if not cap.isOpened():
            return None
        _cameras[camera_id] = cap
    return _cameras[camera_id]

def _generate_feed(camera_id): ##Generates Feed. 
    cap = _get_camera(camera_id)
    if cap is None:
        return
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        _, jpeg = cv2.imencode('.jpg', frame)
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + jpeg.tobytes() + b'\r\n')

@app.route('/api/camera/<int:camera_id>/video') 
##streams the video file from the videos/[name] directory. can be swapped to use cameras by altering streaming path, using CV2 to use camera sources.
##does not stream cameras in GIThub because cloud service.
 
@login_required
def camera_video(camera_id):
    source = VIDEO_SOURCES.get(camera_id)
    if source is None:
        return "Not found", 404
    directory = os.path.dirname(os.path.abspath(source))
    filename = os.path.basename(source)
    return send_from_directory(directory, filename)

@app.route('/api/detect', methods=['POST'])
@login_required
def detect():
    if 'image' not in request.files:
        return jsonify({"success": False, "message": "No image uploaded"}), 400
    file = request.files['image']
    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)
    return jsonify({"success": True, "message": "Image received", "file": filename}), 200

@app.route('/api/seed', methods=['POST'])
def seed():
    if User.query.count() > 0:
        return jsonify({"message": "Already seeded"}), 400
    users = [
        User(username='admin', password=generate_password_hash('admin123'), is_admin=True),
        User(username='user',  password=generate_password_hash('user123'),  is_admin=False),
        User(username='SH',    password=generate_password_hash(os.getenv('ADMIN_PASSWORD', 'change-me')),     is_admin=True),
    ]
    db.session.add_all(users)
    db.session.commit()
    return jsonify({"message": "Users seeded!"}), 201

@app.route('/api/users', methods=['GET'])
@login_required
@admin_required
def get_users():
    users = User.query.all()
    return jsonify({"users": [{"id": u.id, "username": u.username, "is_admin": u.is_admin} for u in users]}), 200

@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "message": "Missing JSON body"}), 400
    
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({"success": False, "message": "Username and password are required"}), 400
    
    if User.query.filter_by(username=username).first():
        return jsonify({"success": False, "message": "Username already exists"}), 409
    
    new_user = User(
        username=username,
        password=generate_password_hash(password),
        is_admin=False
    )
    db.session.add(new_user)
    db.session.commit()
    
    return jsonify({"success": True, "message": "Account created!"}), 201

if __name__ == '__main__':
    app.run(debug=True, threaded = True)


    
