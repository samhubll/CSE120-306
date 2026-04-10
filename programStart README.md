This file is a launch file and launches the file as a whole. It runs our frontend to our logic all the way to our backend.

To easily run the program, in the terminal:

`cd /workspaces/S26-CSE-306/`
```
rm -rf .venv
python3.12 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip setuptools wheel
pip install flask flask-login flask-cors flask-sqlalchemy python-dotenv inference supervision opencv-python-headless easyocr
deactivate
```

`bash programStart.sh`
