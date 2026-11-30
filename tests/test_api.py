import os
os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"
os.environ["DATABASE_URL"] = "sqlite:///./test_healthcare.db"

import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database import Base, engine, SessionLocal
from backend.app.models import Consultation
from backend.app.ml.model_service import ml_service
from backend.app.seed_data import seed_consultations

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    ml_service.initialize()
    with SessionLocal() as db:
        seed_consultations(num_records=25, db=db)
    yield
    # Cleanup test db
    if os.path.exists("test_healthcare.db"):
        try:
            os.remove("test_healthcare.db")
        except Exception:
            pass

@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c

def test_health_check(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ["healthy", "degraded"]
    assert data["features_count"] == 132
    assert data["supported_diseases_count"] == 41

def test_symptoms_list(client):
    response = client.get("/api/symptoms")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 132
    first = data[0]
    assert "id" in first
    assert "name" in first
    assert "category" in first
    assert "severity" in first

def test_conditions_list(client):
    response = client.get("/api/conditions")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 41
    first = data[0]
    assert "name" in first
    assert "description" in first
    assert "precautions" in first
    assert len(first["precautions"]) >= 1

def test_predict_disease_success(client):
    payload = {
        "symptoms": ["itching", "skin_rash", "nodal_skin_eruptions"],
        "duration_days": 4,
        "age_group": "18-35",
        "user_id": "USR-TEST-001",
        "user_consented": True
    }
    response = client.post("/api/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["primary_prediction"] == "Fungal infection"
    assert data["confidence"] > 0.5
    assert data["severity_score"] > 0
    assert len(data["precautions"]) >= 1
    assert "disclaimer" in data
    assert data["consultation_id"] is not None

def test_predict_invalid_symptom(client):
    payload = {
        "symptoms": [],
        "duration_days": 2
    }
    response = client.post("/api/predict", json=payload)
    assert response.status_code == 422

def test_chat_flow(client):
    # Step 1: Greeting
    res1 = client.post("/api/chat", json={"message": "Alex", "current_step": "greeting"})
    assert res1.status_code == 200
    d1 = res1.json()
    assert d1["next_step"] == "ask_primary_symptom"

    # Step 2: Primary symptom
    res2 = client.post("/api/chat", json={
        "message": "itching",
        "current_step": "ask_primary_symptom",
        "session_id": d1["session_id"]
    })
    assert res2.status_code == 200
    d2 = res2.json()
    assert d2["next_step"] == "ask_duration"

    # Step 3: Duration
    res3 = client.post("/api/chat", json={
        "message": "3 days",
        "current_step": "ask_duration",
        "session_id": d1["session_id"],
        "confirmed_symptoms": d2["confirmed_symptoms"]
    })
    assert res3.status_code == 200
    d3 = res3.json()
    assert d3["next_step"] in ["confirm_followups", "completed"]

    if d3["next_step"] == "confirm_followups":
        # Step 4: Follow-up answering "Yes"
        res4 = client.post("/api/chat", json={
            "message": "Yes",
            "current_step": "confirm_followups",
            "session_id": d1["session_id"],
            "confirmed_symptoms": d3["confirmed_symptoms"],
            "duration_days": d3["duration_days"],
            "candidate_disease": d3["candidate_disease"],
            "pending_followups": d3["pending_followups"],
            "current_question_symptom": d3["current_question_symptom"]
        })
        assert res4.status_code == 200
        d4 = res4.json()
        assert d4["next_step"] in ["confirm_followups", "completed"]

        # Step 5: Finish assessment
        res5 = client.post("/api/chat", json={
            "message": "Finish Assessment Now",
            "current_step": "confirm_followups",
            "session_id": d1["session_id"],
            "confirmed_symptoms": d4["confirmed_symptoms"],
            "duration_days": d4["duration_days"]
        })
        assert res5.status_code == 200
        d5 = res5.json()
        assert d5["next_step"] == "completed"
        assert d5["prediction_result"] is not None
        assert "primary_prediction" in d5["prediction_result"]

def test_dashboard_summary(client):
    response = client.get("/api/dashboard/summary?period=30d")
    assert response.status_code == 200
    data = response.json()
    assert "total_consultations" in data
    assert "consultations_today" in data
    assert "unique_patients" in data
    assert "top_symptoms" in data
    assert "top_conditions" in data
    assert "data_source_note" in data

def test_analytics_daily(client):
    response = client.get("/api/analytics/daily?period=7d")
    assert response.status_code == 200
    data = response.json()
    assert "daily_trend" in data
    assert len(data["daily_trend"]) == 7
    assert "hourly_distribution" in data
    assert len(data["hourly_distribution"]) == 24

def test_consultations_list_and_patch(client):
    response = client.get("/api/consultations?page=1&limit=5")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert len(data["items"]) <= 5
    
    if data["items"]:
        cid = data["items"][0]["id"]
        patch_res = client.patch(f"/api/consultations/{cid}", json={
            "follow_up_status": "resolved",
            "notes": "Follow-up completed successfully."
        })
        assert patch_res.status_code == 200
        assert patch_res.json()["follow_up_status"] == "resolved"

def test_consultations_export_csv(client):
    response = client.get("/api/consultations/export")
    assert response.status_code == 200
    assert response.headers["content-type"] == "text/csv; charset=utf-8"
    content = response.text
    assert "Consultation_ID" in content
    assert "Reported_Symptoms" in content
