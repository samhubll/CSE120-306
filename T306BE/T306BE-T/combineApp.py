from flask import Flask, jsonify, request
from flask_login import LoginManager, UserMixin, login_user, login_required, current_user, logout_user
import functools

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

@app.route('/api/hello', methods=['GET'])
@login_required
def hello():
    return jsonify({
        "message": "Hello, World!"
    }), 200

@app.route('/api/secretdata', methods=['GET'])
@login_required
def secretdata():
    return jsonify({
        "in hoc signo vinces": "In this sign, you will conquer!"
    }), 200

@app.route('/api/admin', methods=['GET'])
@login_required
@admin_required
def admin_panel():
    return jsonify({
        "success": True,
        "message": "Welcome, admin! This is restricted content."
    }), 200

if __name__ == '__main__':
    app.run(debug=True)


    
