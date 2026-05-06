Backend README instructions

## INSTALL ##

- python -m venv venv (creates virtual enviornment)
- source venv/bin/activate

## install flask ##

pip install flask flask_login opencv-python-headless --break-system-packages flask_sqlalchemy flask_cors dotenv pillow inference

#update bash files

sudo apt update
sudo apt install -y libgl1

##install .env

echo "SECRET_KEY=your-secret-key-here" > .env
echo "DATABASE_URL=sqlite:///users.db" >> .env

##start database before running combineApp.py

Type- 

""


cd /workspaces/S26-CSE-306/T306BE/T306BE-T
python3 -c "
from combineApp import app, db, User
from werkzeug.security import generate_password_hash
with app.app_context():
    db.create_all()
    if User.query.count() == 0:
        db.session.add_all([
            User(username='admin', password=generate_password_hash('admin123'), is_admin=True),
            User(username='SH', password=generate_password_hash(os.getenv('ADMIN_PASSWORD', 'change-me')), is_admin=True),
            User(username='user', password=generate_password_hash('user123'), is_admin=False),
        ])
        db.session.commit()
        print('Done')
"


""

## run ##

python3 combineApp.py

## kill port ##

lsof -i : [port]
kill -9 [PID]


