from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models import Consultation
from backend.app.ml.model_service import ml_service

router = APIRouter(tags=["Health"])

@router.get("/api/health")
def check_health(db: Session = Depends(get_db)):
    db_ok = True
    record_count = 0
    try:
        record_count = db.query(Consultation).count()
    except Exception as e:
        db_ok = False

    return {
        "status": "healthy" if (db_ok and ml_service.is_initialized) else "degraded",
        "service": "AI Healthcare Assistant & Analytics API",
        "version": "2.0.0",
        "database_connected": db_ok,
        "total_records": record_count,
        "ml_models_loaded": ml_service.is_initialized,
        "features_count": len(ml_service.symptom_columns),
        "supported_diseases_count": len(ml_service.label_encoder.classes_) if ml_service.is_initialized else 0
    }

