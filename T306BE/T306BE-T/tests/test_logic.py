import os
import sys
import numpy as np

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from roboflow_services import sanitize_predictions, build_truck_id, detect_motion

def test_sanitize_predictions_adds_class_and_class_id():
    preds = [{"class_name": "dent", "class_id": None, "tracker_id": None}]
    cleaned = sanitize_predictions(preds)

    assert cleaned[0]["class"] == "dent"
    assert cleaned[0]["class_id"] == 0
    assert "tracker_id" not in cleaned[0]

def test_build_truck_id_with_trailer_and_plate():
    truck_id = build_truck_id(["TR123"], ["ABC999"], 1, 50)
    assert truck_id == "TR123__ABC999"

def test_build_truck_id_unknown():
    truck_id = build_truck_id([], [], 2, 99)
    assert truck_id.startswith("UNKNOWN_2_99_")

def test_detect_motion_false_on_same_frame():
    frame = np.zeros((200, 200, 3), dtype=np.uint8)
    prev_gray, _ = detect_motion(None, frame)
    _, motion = detect_motion(prev_gray, frame)
    assert motion is False