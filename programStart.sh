#!/usr/bin/env bash

# Update packages and install required system dependency
apt update
apt install -y libgl1

# Go to backend directory
BACKEND_DIR="T306BE/T306BE-T"

cd "$BACKEND_DIR" || exit 1

# Install Python dependencies
pip install -r requirements.txt

# Create .env file with Roboflow API key
echo "ROBOFLOW_API_KEY=REDACTED_ROBOFLOW_KEY" > .env

# Start Flask app
