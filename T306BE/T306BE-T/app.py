from flask import Flask, jsonify, request, redirect, url_for, Response
from flask_login import LoginManager, UserMixin, login_user, login_required, current_user, logout_user
import functools

app = Flask(__name__)
app.secret_key = 'your-secret-key-here'

login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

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

def admin_required(func):
    @functools.wraps(func)
    def decorated_view(*args, **kwargs):
        if not current_user.is_authenticated or not current_user.is_admin:
            return "Access Denied", 403
        return func(*args, **kwargs)
    return decorated_view

SIDEBAR_STYLE = '''
    

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
        display: flex;
        min-height: 100vh;
        font-family: 'Rajdhani', sans-serif;
        background-color: #0d1117;
        color: #c9d1d9;
    }

    .sidebar {
        width: 220px;
        min-height: 100vh;
        background: #161b22;
        border-right: 1px solid #30363d;
        display: flex;
        flex-direction: column;
        padding: 30px 0;
        position: fixed;
        top: 0; left: 0;
    }

    .sidebar-logo {
        padding: 0 24px 28px;
        border-bottom: 1px solid #30363d;
        margin-bottom: 20px;
    }

    .sidebar-logo span {
        font-family: 'Share Tech Mono', monospace;
        font-size: 13px;
        color: #58a6ff;
        letter-spacing: 2px;
        text-transform: uppercase;
    }

    .sidebar-logo .logo-title {
        font-size: 20px;
        font-weight: 700;
        color: #e6edf3;
        letter-spacing: 1px;
        margin-top: 4px;
    }

    .sidebar nav {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 0 12px;
    }

    .sidebar nav a {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 14px;
        border-radius: 6px;
        color: #8b949e;
        text-decoration: none;
        font-size: 15px;
        font-weight: 600;
        letter-spacing: 0.5px;
        transition: background 0.15s, color 0.15s;
    }

    .sidebar nav a:hover,
    .sidebar nav a.active {
        background: #21262d;
        color: #e6edf3;
    }

    .sidebar nav a .icon {
        font-size: 16px;
        width: 20px;
        text-align: center;
    }

    .sidebar-footer {
        padding: 20px 24px 0;
        border-top: 1px solid #30363d;
        margin-top: auto;
    }

    .sidebar-footer .user-info {
        font-size: 13px;
        color: #8b949e;
        margin-bottom: 10px;
    }

    .sidebar-footer .user-info strong {
        color: #e6edf3;
        display: block;
        font-size: 15px;
    }

    .sidebar-footer a {
        font-size: 13px;
        color: #f85149;
        text-decoration: none;
        font-weight: 600;
        letter-spacing: 0.5px;
    }

    .sidebar-footer a:hover { text-decoration: underline; }

    .main-content {
        margin-left: 220px;
        flex: 1;
        padding: 48px 48px;
        max-width: 900px;
    }

    .page-title {
        font-size: 28px;
        font-weight: 700;
        color: #e6edf3;
        margin-bottom: 8px;
        letter-spacing: 0.5px;
    }

    .page-subtitle {
        font-size: 14px;
        color: #8b949e;
        font-family: 'Share Tech Mono', monospace;
        letter-spacing: 1px;
        margin-bottom: 36px;
    }

    .status-badge {
        display: inline-block;
        background: rgba(35,134,54,0.15);
        color: #3fb950;
        border: 1px solid rgba(63,185,80,0.3);
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 13px;
        font-family: 'Share Tech Mono', monospace;
        letter-spacing: 1px;
    }

    .card {
        background: #161b22;
        border: 1px solid #30363d;
        border-radius: 10px;
        padding: 28px;
        margin-bottom: 24px;
    }

    pre {
        background: #0d1117;
        border: 1px solid #30363d;
        border-radius: 6px;
        padding: 20px;
        font-family: 'Share Tech Mono', monospace;
        font-size: 13px;
        color: #79c0ff;
        overflow-x: auto;
    }
'''

def sidebar_html(active_page=''):
    admin_link = '<a href="/admin" class="{}"><span class="icon"></span> Admin</a>'.format(
        'active' if active_page == 'admin' else ''
    ) if current_user.is_admin else ''

    return '''
    <div class="sidebar">
        <div class="sidebar-logo">
            <span></span>
            <div class="logo-title">Selection Panel</div>
        </div>
        <nav>
            <a href="/" class="{home}"><span class="icon"></span> Home</a>
            <a href="/secretdata" class="{secret}"><span class="icon"></span> Secret Data</a>
            {admin}
            <a href="/camera_feed" class="{cameras}"><span class="icon"></span> CCTV Footage</a>

        </nav>
        <div class="sidebar-footer">
            <div class="user-info">
                Logged in as
                <strong>{username}</strong>
            </div>
            <a href="/logout"> Logout</a>
        </div>
    </div>
    '''.format(
        home='active' if active_page == 'home' else '',
        secret='active' if active_page == 'secret' else '',
        cameras='active' if active_page == 'cameras' else '',
        admin=admin_link,
        username=current_user.username
    )

@app.route('/')
def index():
    if current_user.is_authenticated:
        return '''
        <html>
        <head><style>{style}</style></head>
        <body>
            {sidebar}
            <div class="main-content">
                <div class="page-title">Welcome back, {username}</div>
                <div class="page-subtitle">USCS WEB LOGIN SERVICE</div>
                <div class="card">
                    <p style="color:#8b949e; margin-bottom:16px; font-size:15px;">System Status</p>
                    <span class="status-badge">● RUNNING</span>
                </div>
            </div>
        </body>
        </html>
        '''.format(style=SIDEBAR_STYLE, sidebar=sidebar_html('home'), username=current_user.username)
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        user = next((u for u in users.values() if u.username == username), None)
        if user and user.password == password:
            login_user(user)
            return redirect(url_for('index'))
        return '''
        <html>
        <head>
            <style>
                
                * { box-sizing: border-box; margin: 0; padding: 0; }
                body { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0d1117; font-family: 'Rajdhani', sans-serif; }
                .card { background: #161b22; border: 1px solid #f85149; border-radius: 10px; padding: 40px; width: 360px; text-align: center; }
                h2 { color: #f85149; font-size: 22px; margin-bottom: 12px; }
                p { color: #8b949e; margin-bottom: 24px; font-size: 15px; }
                a { color: #58a6ff; text-decoration: none; font-size: 15px; font-weight: 600; }
                a:hover { text-decoration: underline; }
            </style>
        </head>
        <body>
            <div class="card">
                <h2>Login Failed</h2>
                <p>Invalid credentials. Please try again.</p>
                <a href="/login">← Back to Login</a>
            </div>
        </body>
        </html>
        '''

    return '''
    <html>
    <head>
        <style>
            
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0d1117; font-family: 'Rajdhani', sans-serif; }
            .card { background: #161b22; border: 1px solid #30363d; border-radius: 10px; padding: 40px; width: 380px; }
            .brand { text-align: center; margin-bottom: 32px; }
            .brand-tag { font-family: 'Share Tech Mono', monospace; font-size: 11px; color: #58a6ff; letter-spacing: 3px; text-transform: uppercase; }
            .brand-title { font-size: 22px; font-weight: 700; color: #e6edf3; margin-top: 6px; letter-spacing: 1px; }
            img.logo { display: block; margin: 0 auto 16px; max-width: 140px; }
            label { display: block; font-size: 13px; font-weight: 600; color: #8b949e; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 6px; }
            input[type="text"], input[type="password"] { width: 100%; padding: 11px 14px; margin-bottom: 20px; background: #0d1117; border: 1px solid #30363d; border-radius: 6px; color: #e6edf3; font-family: 'Share Tech Mono', monospace; font-size: 14px; outline: none; transition: border-color 0.2s; }
            input[type="text"]:focus, input[type="password"]:focus { border-color: #58a6ff; }
            input[type="submit"] { width: 100%; padding: 12px; background: #238636; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-family: 'Rajdhani', sans-serif; font-size: 16px; font-weight: 700; letter-spacing: 1px; transition: background 0.2s; }
            input[type="submit"]:hover { background: #2ea043; }
        </style>
    </head>
    <body>
        <div class="card">
            <div class="brand">
                <img src="/static/images/USCS_WRB_logo.avif" alt="USCS Logo" class="logo" onerror="this.style.display='none'">
                <div class="brand-tag">USCS</div>
                <div class="brand-title">Administrator Portal</div>
            </div>
            <form method="post">
                <label>Username</label>
                <input type="text" name="username" required>
                <label>Password</label>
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

@app.route('/secretdata', methods=['GET'])
@login_required
def secretdata():
    return '''
    <html>
    <head><style>{style}</style></head>
    <body>
        {sidebar}
        <div class="main-content">
            <div class="page-title">Secret Data</div>
            <div class="page-subtitle">AUTHORIZED PERSONNEL ONLY</div>
            <div class="card">
                <pre>{json_data}</pre>
            </div>
        </div>
    </body>
    </html>
    '''.format(
        style=SIDEBAR_STYLE,
        sidebar=sidebar_html('secret'),
        json_data=jsonify({'in hoc signo vinces': 'In this sign, you will conquer!'}).get_data(as_text=True)
    )

@app.route('/camera_feed', methods=['GET'])
@login_required
def camera_panel():
    return'''
        <html>
        <head><style>{style}</style></head>
        <body>
            {sidebar}
            <div class = "main-content">
            <div class="page-title">CCTV Footage</div>
            <div class="page-subtitle">Select Security Camera Feed.</div>
            <div class="card">
                <pre>{json_data}</pre>
            </div>
        </div>
    </body>
    </html>
    '''.format(style=SIDEBAR_STYLE, sidebar=sidebar_html('cameras'),json_data=jsonify({'in hoc signo vinces': 'In this sign, you will conquer!'}).get_data(as_text=True))


@app.route('/admin')
@login_required
@admin_required
def admin_panel():
    return '''
    <html>
    <head><style>{style}</style></head>
    <body>
        {sidebar}
        <div class="main-content">
            <div class="page-title">Admin Panel</div>
            <div class="page-subtitle">RESTRICTED ACCESS</div>
            <div class="card">
                <p style="color:#8b949e; font-size:15px;">Welcome, admin. This is restricted content.</p>
            </div>
        </div>
    </body>
    </html>
    '''.format(style=SIDEBAR_STYLE, sidebar=sidebar_html('admin'))

if __name__ == '__main__':
    app.run(debug=True)