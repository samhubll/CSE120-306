from flask import Flask, jsonify, request, Response, send_from_directory
from flask_login import LoginManager, UserMixin, login_user, login_required, current_user, logout_user
import functools
import cv2
import sys, time, os



app = Flask(__name__)
app.secret_key = 'your-secret-key-here'

login_manager = LoginManager()
login_manager.init_app(app)

class User(UserMixin):
    def __init__(self, id, username, password, is_admin=False):
        self.id = id
        self.username = username
        self.password = password
        self.is_admin = is_admin

users = {
    '1': User('1', 'admin', 'admin123', is_admin=True),
    '2': User('2', 'user', 'user123', is_admin=False),
    '3': User('3', 'SH', 'change-me', is_admin=True),
    '4': User('4', 'CL', 'CL26', is_admin=True),
    '5': User('5', 'AX', 'AX26', is_admin=True),
    '6': User('6', 'JL', 'JL26', is_admin=True),
    '7': User('7', 'KH', 'KH26', is_admin=True),
}

@login_manager.user_loader
def load_user(user_id):
    return users.get(user_id)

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

    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({
            "success": False,
            "message": "Username and password are required"
        }), 400

    user = next((u for u in users.values() if u.username == username), None)

    if user and user.password == password:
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

if __name__ == '__main__':
    app.run(debug=True, threaded = True)


    
