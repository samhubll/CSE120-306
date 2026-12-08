# Trailer Entry & Exit Damage Detection

Industry-sponsored capstone (UC Merced CSE 120, Spring 2026) built for **United States Cold Storage, Turlock**.

Cold-storage facilities often can't prove whether trailer damage happened before arrival, on site, or after departure. This system captures each trailer at the gate, runs computer-vision damage detection, and keeps a searchable, time-stamped record of every IN and OUT event so disputes and claims can be resolved from evidence instead of ad-hoc photos and notes.

## Results
- Estimated to save **~6 minutes per truck** at check-in.
- Cross-checks for rapid repeat scans cut duplicate and erroneous records by **~8%** during peak hours.
- Data handling stays usable through power or network loss.

## Features
- Image and video upload with damage detection (YOLO models served through Roboflow `inference`) and OCR of trailer IDs and license plates, with annotated results and live job status.
- Damage log and incident workflow: flag, report, complete and reopen damage reports.
- Entry/exit history with searchable logs and analytics dashboard.
- Role-based access: login, registration, admin user management.

## Tech stack
| Layer | Tools |
|---|---|
| Backend | Python, Flask, Flask-Login, Flask-SQLAlchemy (SQLite), OpenCV, Pillow |
| Computer vision | YOLO object detection models (Roboflow), EasyOCR for trailer IDs and license plates |
| Frontend | React (Vite), custom dashboard components |
| Process | GitHub Issues/PRs, CI workflow, pytest tests |

## Repository layout
```
T306BE/T306BE-T/   Flask backend (combineApp.py, roboflow_services.py, tests/)
my-react-app/      React frontend (pages: Live Footage, Damage Monitor, Damage Logs, Reports, Analytics, Users, Settings)
Roboflow_Docker/   Standalone detection script and Docker notes (in history)
```

## Running locally
Backend:
```
cd T306BE/T306BE-T
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
echo "ROBOFLOW_API_KEY=your-key-here" > .env
echo "ADMIN_PASSWORD=choose-a-password" >> .env
python3 combineApp.py
```
Frontend:
```
cd my-react-app
npm install
npm run dev
```

## Notes
- Client camera footage, site photos, training images and databases have been removed from this public copy. API keys were redacted from the history.
- Built by a five-person team at UC Merced.
