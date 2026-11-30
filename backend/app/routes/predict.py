import json
import random
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models import Consultation
from backend.app.schemas import PredictRequest, PredictResponse
from backend.app.ml.model_service import ml_service

router = APIRouter(tags=["AI Prediction"])

@router.post("/api/predict", response_model=PredictResponse)
def predict_disease(payload: PredictRequest, db: Session = Depends(get_db)):
    if not ml_service.is_initialized:
        ml_service.initialize()

    if not payload.symptoms:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one symptom must be provided.")

    try:
        prediction_result = ml_service.predict(payload.symptoms, duration_days=payload.duration_days)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Prediction inference failed: {str(e)}")

    now_utc = datetime.now(timezone.utc)
    consultation_id = None

    if payload.user_consented:
        consultation_id = f"CNS-{now_utc.strftime('%Y%m%d')}-{random.randint(1000, 9999)}"
        user_identifier = payload.user_id if payload.user_id else f"USR-{random.randint(1000, 9999)}"
        
        consultation_record = Consultation(
            id=consultation_id,
            user_id=user_identifier,
            age_group=payload.age_group or "Unspecified",
            duration_days=payload.duration_days,
            severity_level=prediction_result["severity_level"],
            severity_score=prediction_result["severity_score"],
            symptoms=json.dumps(prediction_result["symptoms_submitted"]),
            primary_prediction=prediction_result["primary_prediction"],
            secondary_prediction=prediction_result["secondary_prediction"],
            confidence=prediction_result["confidence"],
            confidence_explanation=prediction_result["confidence_explanation"],
            urgency_recommendation=prediction_result["urgency_recommendation"],
            consultation_type="checker",
            follow_up_status="unresolved",
            user_consented=True,
            notes="Direct assessment via Symptom Checker module.",
            created_at=now_utc
        )
        db.add(consultation_record)
        db.commit()
        db.refresh(consultation_record)

    return PredictResponse(
        consultation_id=consultation_id,
        primary_prediction=prediction_result["primary_prediction"],
        secondary_prediction=prediction_result["secondary_prediction"],
        confidence=prediction_result["confidence"],
        confidence_explanation=prediction_result["confidence_explanation"],
        symptoms_submitted=prediction_result["symptoms_submitted"],
        symptoms_formatted=prediction_result["symptoms_formatted"],
        severity_score=prediction_result["severity_score"],
        severity_level=prediction_result["severity_level"],
        urgency_recommendation=prediction_result["urgency_recommendation"],
        description=prediction_result["description"],
        precautions=prediction_result["precautions"],
        suggested_followups=prediction_result["suggested_followups"],
        timestamp=now_utc.isoformat(),
        disclaimer=prediction_result["disclaimer"]
    )

