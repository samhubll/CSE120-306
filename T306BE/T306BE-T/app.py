from flask import Flask, jsonify, request, redirect, url_for, render_template_string
from flask_login import LoginManager, UserMixin, login_user, login_required, current_user, logout_user
import functools

app = Flask(__name__)
app.secret_key = 'your-secret-key-here'

login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

# Simple user class
class User(UserMixin):
    def __init__(self, id, username, password, is_admin=False):
        self.id = id
        self.username = username
        self.password = password
        self.is_admin = is_admin

# Mock database
users = {
    '1': User('1', 'admin', 'admin123', is_admin=True),
    '2': User('2', 'user', 'user123', is_admin=False),
    '3': User('3','SH','change-me', is_admin=True),
}

@login_manager.user_loader
def load_user(user_id):
    return users.get(user_id)

def admin_required(func):
    @functools.wraps(func)
    def decorated_view(*args, **kwargs):
        if not current_user.is_authenticated or not current_user.is_admin:
            return "Access Denied", 403
        return func(*args, **kwargs)
    return decorated_view

@app.route('/')
def index():
    if current_user.is_authenticated:
        return '''
        <html>
        <head>
            <style>
                body {
                    margin: 0;
                    padding: 20px;
                    font-family: Arial, sans-serif;
                    background-color: #f0f2f5;
                }
                .center-container {
                    max-width: 600px;
                    margin: 0 auto;
                    text-align: center;
                    padding: 40px 20px;
                    background-color: white;
                    border-radius: 10px;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                }
                h2 {
                    color: #333;
                    margin-bottom: 20px;
                }
                p {
                    color: #666;
                    margin-bottom: 30px;
                }
                button {
                    margin: 10px;
                    padding: 12px 24px;
                    background-color: #007bff;
                    color: white;
                    border: none;
                    border-radius: 5px;
                    cursor: pointer;
                    font-size: 16px;
                    transition: background-color 0.3s;
                }
                button:hover {
                    background-color: #0056b3;
                }
                a {
                    color: #007bff;
                    text-decoration: none;
                    display: inline-block;
                    margin: 10px 0;
                }
                a:hover {
                    text-decoration: underline;
                }
                .status {
                    color: #28a745;
                    font-weight: bold;
                }
            </style>
        </head>
        <body>
            <div class="center-container">
                <h2>Welcome, ''' + current_user.username + '''!</h2>
                <p>USCS web login service status: <b class="status">RUNNING</b></p>
                <p><a href="/logout">Logout</a></p>
                <button onclick="location.href='/hello'">Hello</button>
                <button onclick="location.href='/secretdata'">Secret Data</button>
            </div>
        </body>
        </html>
        '''
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        
        # Find user by username
        user = next((u for u in users.values() if u.username == username), None)
        
        if user and user.password == password:
            login_user(user)
            return redirect(url_for('index'))
        else:
            return '''
            <html>
            <head>
                <style>
                    body {
                        margin: 0;
                        padding: 20px;
                        font-family: Arial, sans-serif;
                        background-color: #f0f2f5;
                    }
                    .center-container {
                        max-width: 400px;
                        margin: 0 auto;
                        text-align: center;
                        padding: 40px 20px;
                        background-color: white;
                        border-radius: 10px;
                        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                    }
                    h2 {
                        color: #dc3545;
                        margin-bottom: 20px;
                    }
                    p {
                        color: #666;
                        margin-bottom: 20px;
                    }
                    a {
                        color: #007bff;
                        text-decoration: none;
                        padding: 10px 20px;
                        background-color: #f8f9fa;
                        border-radius: 5px;
                        display: inline-block;
                    }
                    a:hover {
                        background-color: #e2e6ea;
                    }
                </style>
            </head>
            <body>
                <div class="center-container">
                    <h2>Login Failed</h2>
                    <p>Invalid credentials</p>
                    <a href="/login">Try again</a>
                </div>
            </body>
            </html>
            '''
    
    return '''
    <html>
    <head>
        <style>
            body {
                margin: 0;
                padding: 20px;
                font-family: Arial, sans-serif;
                background-color: #f0f2f5;
            }
            .center-container {
                max-width: 400px;
                margin: 0 auto;
                text-align: center;
                padding: 40px 20px;
                background-color: white;
                border-radius: 10px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            h2 {
                color: #333;
                margin-bottom: 30px;
            }
            form {
                text-align: left;
            }
            label {
                display: block;
                margin-bottom: 5px;
                color: #555;
                font-weight: bold;
            }
            input[type="text"],
            input[type="password"] {
                width: 100%;
                padding: 12px;
                margin-bottom: 20px;
                border: 1px solid #ddd;
                border-radius: 5px;
                box-sizing: border-box;
                font-size: 14px;
            }
            input[type="text"]:focus,
            input[type="password"]:focus {
                outline: none;
                border-color: #007bff;
                box-shadow: 0 0 5px rgba(0,123,255,0.3);
            }
            input[type="submit"] {
                width: 100%;
                padding: 12px;
                background-color: #007bff;
                color: white;
                border: none;
                border-radius: 5px;
                cursor: pointer;
                font-size: 16px;
                font-weight: bold;
                transition: background-color 0.3s;
            }
            input[type="submit"]:hover {
                background-color: #0056b3;
            }
            .logo-placeholder {
                width: 100px;
                height: 100px;
                background-color: #007bff;
                border-radius: 50%;
                margin: 0 auto 20px;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-size: 40px;
                font-weight: bold;
            }
        </style>
    </head>
    <body>
        <div class="center-container">

            <img src="/static/images/USCS_WRB_logo.avif" alt="USCS Logo" class="logo" onerror="this.style.display='none'" width="200">
            <h2>Administrator Login Portal</h2>
            <form method="post">
                <label>Username:</label>
                <input type="text" name="username" required>
                
                <label>Password:</label>
                <input type="password" name="password" required>
                
                <input type="submit" value="Login">
            </form>
        </div>
    </body>
    </html>
    '''

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('login'))

@app.route('/hello', methods=['GET'])
@login_required
def hello():
    return '''
    <html>
    <head>
        <style>
            body {
                margin: 0;
                padding: 20px;
                font-family: Arial, sans-serif;
                background-color: #f0f2f5;
            }
            .center-container {
                max-width: 600px;
                margin: 0 auto;
                text-align: center;
                padding: 40px 20px;
                background-color: white;
                border-radius: 10px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            button {
                margin: 10px;
                padding: 12px 24px;
                background-color: #007bff;
                color: white;
                border: none;
                border-radius: 5px;
                cursor: pointer;
                font-size: 16px;
            }
            button:hover {
                background-color: #0056b3;
            }
            pre {
                background-color: #f8f9fa;
                padding: 20px;
                border-radius: 5px;
                text-align: left;
                overflow-x: auto;
            }zzzz
        </style>
    </head>
    <body>
        <div class="center-container">
        <b>USCS Home</p>
        <Primary Secury & Damage Monitoring>
            <button onclick="location.href='/'">Home</button>
            <button onclick="location.href='/secretdata'">Secret Data</button>
            <br><br>
            <pre>''' + jsonify({'message': 'Hello, World!'}).get_data(as_text=True) + '''</pre>
        </div>
    </body>
    </html>
    '''

@app.route('/secretdata', methods=['GET'])
@login_required
def secretdata():
    return '''
    <html>
    <head>
        <style>
            body {
                margin: 0;
                padding: 20px;
                font-family: Arial, sans-serif;
                background-color: #f0f2f5;
            }
            .center-container {
                max-width: 600px;
                margin: 0 auto;
                text-align: center;
                padding: 40px 20px;
                background-color: white;
                border-radius: 10px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            button {
                margin: 10px;
                padding: 12px 24px;
                background-color: #007bff;
                color: white;
                border: none;
                border-radius: 5px;
                cursor: pointer;
                font-size: 16px;
            }
            button:hover {
                background-color: #0056b3;
            }
            pre {
                background-color: #f8f9fa;
                padding: 20px;
                border-radius: 5px;
                text-align: left;
                overflow-x: auto;
            }
        </style>
    </head>
    <body>
        <div class="center-container">
            <button onclick="location.href='/hello'">Hello</button>
            <button onclick="location.href='/'">Home</button>
            <br><br>
            <pre>''' + jsonify({'in hoc signo vinces': 'In this sign, you will conquer!'}).get_data(as_text=True) + '''</pre>
        </div>
    </body>
    </html>
    '''

@app.route('/admin')
@login_required
@admin_required
def admin_panel():
    return '''
    <html>
    <head>
        <style>
            body {
                margin: 0;
                padding: 20px;
                font-family: Arial, sans-serif;
                background-color: #f0f2f5;
            }
            .center-container {
                max-width: 600px;
                margin: 0 auto;
                text-align: center;
                padding: 40px 20px;
                background-color: white;
                border-radius: 10px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            h2 {
                color: #333;
                margin-bottom: 20px;
            }
            p {
                color: #666;
                margin-bottom: 30px;
            }
            a {
                color: #007bff;
                text-decoration: none;
                padding: 10px 20px;
                background-color: #f8f9fa;
                border-radius: 5px;
                display: inline-block;
            }
            a:hover {
                background-color: #e2e6ea;
            }
        </style>
    </head>
    <body>
        <div class="center-container">
            <h2>Admin Panel</h2>
            <p>Welcome, admin! This is restricted content.</p>
            <a href="/">Home</a>
        </div>
    </body>
    </html>
    '''

if __name__ == '__main__':
    app.run(debug=True)



    