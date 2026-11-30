import csv
import io
from typing import Optional, List
from fastapi import APIRouter, Depends, Query, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc
from backend.app.database import get_db
from backend.app.models import Consultation
from backend.app.schemas import ConsultationOut, ConsultationStatusUpdate

router = APIRouter(tags=["Consultation Management"])

@router.get("/api/consultations")
def list_consultations(
    page: int = Query(1, ge=1),
    limit: int = Query(15, ge=1, le=100),
    search: Optional[str] = None,
    status: Optional[str] = None,
    condition: Optional[str] = None,
    symptom: Optional[str] = None,
    sort_by: str = Query("created_at", description="Sort field: created_at, severity_score, confidence"),
    sort_order: str = Query("desc", description="Sort order: asc or desc"),
    db: Session = Depends(get_db)
):
    query = db.query(Consultation)

    if search:
        s = f"%{search.strip()}%"
        query = query.filter((Consultation.id.ilike(s)) | (Consultation.user_id.ilike(s)))

    if status and status != "all":
        query = query.filter(Consultation.follow_up_status == status)

    if condition and condition != "all":
        query = query.filter(Consultation.primary_prediction == condition)

    if symptom and symptom != "all":
        query = query.filter(Consultation.symptoms.ilike(f"%{symptom.strip().lower()}%"))

    # Sorting
    col = getattr(Consultation, sort_by, Consultation.created_at)
    if sort_order == "desc":
        query = query.order_by(desc(col))
    else:
        query = query.order_by(asc(col))

    total = query.count()
    records = query.offset((page - 1) * limit).limit(limit).all()

    items = [r.to_dict() for r in records]

    return {
        "page": page,
        "limit": limit,
        "total": total,
        "total_pages": max(1, (total + limit - 1) // limit),
        "items": items
    }

@router.get("/api/consultations/export")
def export_consultations_csv(db: Session = Depends(get_db)):
    """Exports anonymized consultation records as a secure CSV stream."""
    records = db.query(Consultation).order_by(desc(Consultation.created_at)).all()

    output = io.StringIO()
    writer = csv.writer(output)

    # Write CSV Header
    writer.writerow([
        "Consultation_ID",
        "Pseudonymous_Patient_ID",
        "Assessment_Date",
        "Age_Group",
        "Duration_Days",
        "Severity_Score",
        "Severity_Level",
        "Reported_Symptoms",
        "Model_Predicted_Condition",
        "Secondary_Differential",
        "Confidence_Score",
        "Follow_Up_Status",
        "Consultation_Channel"
    ])

    for r in records:
        writer.writerow([
            r.id,
            r.user_id,
            r.created_at.strftime("%Y-%m-%d %H:%M:%S") if r.created_at else "",
            r.age_group,
            r.duration_days,
            r.severity_score,
            r.severity_level,
            "; ".join(r.symptoms_list),
            r.primary_prediction,
            r.secondary_prediction or "None",
            round(r.confidence, 3) if r.confidence else 0.0,
            r.follow_up_status,
            r.consultation_type
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=consultations_anonymized_export.csv"}
    )

@router.get("/api/consultations/{consultation_id}")
def get_consultation(consultation_id: str, db: Session = Depends(get_db)):
    record = db.query(Consultation).filter(Consultation.id == consultation_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Consultation record not found.")
    return record.to_dict()

@router.patch("/api/consultations/{consultation_id}")
def update_consultation_status(
    consultation_id: str,
    payload: ConsultationStatusUpdate,
    db: Session = Depends(get_db)
):
    record = db.query(Consultation).filter(Consultation.id == consultation_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Consultation record not found.")

    if payload.follow_up_status not in ["unresolved", "in_progress", "resolved"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid follow_up_status value.")

    record.follow_up_status = payload.follow_up_status
    if payload.notes is not None:
        record.notes = payload.notes

    db.commit()
    db.refresh(record)
    return record.to_dict()
