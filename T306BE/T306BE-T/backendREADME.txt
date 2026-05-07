Backend README instructions

## INSTALL ##

python3 -m venv venv
source venv/bin/activate

pip install flask flask_login opencv-python opencv-python-headless --break-system-packages flask_sqlalchemy flask_cors dotenv pillow inference

#update bash files

sudo apt update
sudo apt install -y libgl1

##install .env

echo "ROBOFLOW_API_KEY=your-key-here" > .env

## run ##

python3 combineApp.py

## kill port ##

lsof -i : [port]
kill -9 [PID]


