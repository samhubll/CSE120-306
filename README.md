# Trailer Entry & Exit Damage Detection

Industry-sponsored capstone (UC Merced CSE 120, Spring 2026) built for **United States Cold Storage, Turlock**.

Cold-storage facilities often can't prove whether trailer damage happened before arrival, on site, or after departure. This system captures each trailer at the gate, runs computer-vision damage detection, and keeps a searchable, time-stamped record of every IN and OUT event so disputes and claims can be resolved from evidence instead of ad-hoc photos and notes.

## Results
- Estimated to save **~6 minutes per truck** at check-in.
- Cross-checks for rapid repeat scans cut duplicate and erroneous records by **~8%** during peak hours.
- Data handling stays usable through power or network loss.

## Features
- Image and video analysis: two YOLO object-detection models (trailer damage and license plates) served through Roboflow `inference`, annotated with `supervision`, with optional EasyOCR text reading of plates and trailer numbers. Video jobs run in the background with live status and a live annotated preview.
- Damage log and incident workflow: log damage, flag it for reporting, and complete or reopen reports.
- Detection history, activity logs and an analytics/reports dashboard.
- Accounts and access control: login, registration, admin-only user management (Flask-Login, hashed passwords).

## Tech stack
| Layer | Tools |
|---|---|
| Backend | Python, Flask, Flask-Login, Flask-SQLAlchemy (SQLite), OpenCV, Pillow |
| Computer vision | YOLO object-detection models hosted on Roboflow, `supervision`, EasyOCR (optional) |
| Frontend | React (Vite), custom dashboard components |
| Process | GitHub Issues and PRs, GitHub Actions CI (builds the React app), pytest route and logic tests |

## Repository layout
```
T306BE/T306BE-T/   Flask backend (combineApp.py, roboflow_services.py, tests/)
my-react-app/      React frontend (pages: Live Footage, Damage Monitor, Damage Logs, Reports, Analytics, Users, Settings)
```

## Running locally
Backend:
```
cd T306BE/T306BE-T
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt supervision easyocr
echo "ROBOFLOW_API_KEY=your-key-here" > .env
python3 combineApp.py        # http://127.0.0.1:5000
```
Frontend:
```
cd my-react-app
npm install
npm run dev                  # http://localhost:5173
```
Tests: `cd T306BE/T306BE-T && pytest`

## Notes
- Client camera footage, site photos, training images and databases have been removed from this public copy. API keys were redacted from the history.
- On first run the backend seeds a demo admin account (`admin` / `admin123`); change it before any real use.
- Built by a five-person team at UC Merced.
