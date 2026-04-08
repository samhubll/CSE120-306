#Starts both programs at once, 

# ── Paths (edit these if your folder names differ) 
BACKEND_DIR="T306BE/T306BE-T"
FRONTEND_DIR="my-react-app"
FLASK_APP="combineApp.py"


echo "  USCS Startup Script"


# ── Backend 
echo ""
echo "Starting Flask backend..."

cd "$BACKEND_DIR" || { echo "ERROR: Could not find backend directory '$BACKEND_DIR'"; exit 1; }

# Install system dependency for cv2
echo "  Installing system dependencies..."
sudo apt-get install -y libgl1 --quiet 2>/dev/null

# Install Python packages directly (no venv)
echo "  Installing Python packages..."
python3 -m pip install \
  flask flask-login flask-cors flask-sqlalchemy python-dotenv \
  inference supervision opencv-python-headless \
  --break-system-packages --quiet
# Run Flask in the background
echo "  Launching Flask on http://localhost:5000"
python3 "$FLASK_APP" &
FLASK_PID=$!

cd - > /dev/null

# ── Frontend 
echo ""
echo "Starting React frontend..."

cd "$FRONTEND_DIR" || { echo "ERROR: Could not find frontend directory '$FRONTEND_DIR'"; exit 1; }

echo "  Installing npm packages..."
npm install --silent

echo "  Launching Vite..."
npm run dev &
REACT_PID=$!

cd - > /dev/null

# ── Done 
echo ""

echo "  Both servers are running!"
echo "  Flask  → http://localhost:5000"
echo "  React  → http://localhost:5173"
echo ""
echo "  Press Ctrl+C to stop both."


# Kill both servers on Ctrl+C
trap "echo ''; echo 'Stopping servers...'; kill $FLASK_PID $REACT_PID 2>/dev/null; exit 0" SIGINT SIGTERM
wait