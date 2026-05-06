# tests/test_routes.py
from combineApp import app, db, User
from werkzeug.security import generate_password_hash

import pytest

@pytest.fixture
def client():
    app.config["TESTING"] = True
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///:memory:"
    app.config["WTF_CSRF_ENABLED"] = False

    with app.app_context():
        db.drop_all()
        db.create_all()

        user = User(
            username="admin",
            password=generate_password_hash("admin123"),
            is_admin=True,
        )
        db.session.add(user)
        db.session.commit()

        with app.test_client() as client:
            yield client

def login(client):
    return client.post(
        "/api/login",
        json={"username": "admin", "password": "admin123"}
    )

def test_login_success(client):
    response = login(client)
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True

def test_me_after_login(client):
    login(client)
    response = client.get("/api/me")
    assert response.status_code == 200
    data = response.get_json()
    assert data["authenticated"] is True

def test_history_requires_login(client):
    response = client.get("/api/history")
    assert response.status_code in [401, 302]