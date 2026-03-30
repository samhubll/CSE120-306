Backend README instructions

## INSTALL ##

- python -m venv venv (creates virtual enviornment)
- source venv/bin/activate

## install flask ##

pip install flask flask_login opencv-python
pip install opencv-python-headless --break-system-packages

## run ##

python3 combineApp.py

## kill port ##

lsof -i : [port]
kill -9 [PID]


