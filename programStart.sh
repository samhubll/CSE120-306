#!/usr/bin/env bash

BACKEND_DIR="T306BE/T306BE-T"
FRONTEND_DIR="my-react-app"
FLASK_APP="combineApp.py"
VENV_DIR="venv"

echo "  USCS Startup Script"

PROJECT_ROOT="$(pwd)"

# ── Backend Setup ──────────────────────────────────────────────
echo ""
echo "Setting up Flask backend..."

cd "$BACKEND_DIR" || { echo "ERROR: Could not find backend directory '$BACKEND_DIR'"; exit 1; }

# Create venv if it doesn't exist
if [ ! -d "$VENV_DIR" ]; then
  echo "  Creating virtual environment..."
  python3 -m venv "$VENV_DIR"
fi

echo "  Activating virtual environment..."
source "$VENV_DIR/bin/activate"

echo "  Installing Python dependencies..."
pip install -r requirements.txt --silent

echo "  Installing system dependencies..."
sudo apt update -qq
sudo apt install -y libgl1 -qq

# Only ask for API key on first run
if [ ! -f ".env" ]; then
  echo ""
  echo "  First-time setup: Roboflow API key required."
  read -rp "  Enter your ROBOFLOW_API_KEY: " API_KEY
  echo "ROBOFLOW_API_KEY=$API_KEY" > .env
  echo "  API key saved to .env"
else
  echo "  .env found, skipping API key setup."
fi

echo "  Launching Flask on http://localhost:5000"
python3 "$FLASK_APP" &
FLASK_PID=$!

cd "$PROJECT_ROOT" > /dev/null

# ── Frontend Setup ─────────────────────────────────────────────
echo ""
echo "Starting React frontend..."

cd "$FRONTEND_DIR" || { echo "ERROR: Could not find frontend directory '$FRONTEND_DIR'"; exit 1; }

echo "  Installing npm packages..."
npm install --silent

echo "  Launching Vite..."
npm run dev &
REACT_PID=$!

cd "$PROJECT_ROOT" > /dev/null

echo ""
echo "  Both servers are running!"
echo "  Flask  → http://localhost:5000"
echo "  React  → check terminal for Vite port"
echo ""
echo "  Press Ctrl+C to stop both."

trap "echo ''; echo 'Stopping servers...'; kill $FLASK_PID $REACT_PID 2>/dev/null; deactivate 2>/dev/null; exit 0" SIGINT SIGTERM
wait