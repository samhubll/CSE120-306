#!/usr/bin/env bash

set -e

BACKEND_DIR="T306BE/T306BE-T"

cd "$BACKEND_DIR" || exit 1

python3 -m venv venv
source venv/bin/activate

pip install --upgrade pip
pip install -r requirements.txt

echo "ROBOFLOW_API_KEY=REDACTED_ROBOFLOW_KEY" > .env

python3 combineApp.py