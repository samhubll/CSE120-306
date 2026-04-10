#!/usr/bin/env bash

BACKEND_DIR="T306BE/T306BE-T"
FRONTEND_DIR="my-react-app"
FLASK_APP="combineApp.py"
VENV_DIR=".venv"

echo "  USCS Startup Script"

PROJECT_ROOT="$(pwd)"

echo ""
echo "Starting Flask backend..."

if [ ! -d "$VENV_DIR" ]; then
  echo "ERROR: Virtual environment '$VENV_DIR' not found."
  exit 1
fi

source "$VENV_DIR/bin/activate"

cd "$BACKEND_DIR" || { echo "ERROR: Could not find backend directory '$BACKEND_DIR'"; exit 1; }

echo "  Using virtual environment packages..."

echo "  Launching Flask on http://localhost:5000"
python "$FLASK_APP" &
FLASK_PID=$!

cd "$PROJECT_ROOT" > /dev/null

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