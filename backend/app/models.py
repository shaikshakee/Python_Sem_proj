import json
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, Boolean, Text, DateTime
from backend.app.database import Base

class Consultation(Base):
    __tablename__ = "consultations"

    id = Column(String(64), primary_key=True, index=True)
    user_id = Column(String(64), index=True, nullable=False)
    age_group = Column(String(32), default="Unspecified")
    duration_days = Column(Integer, default=1)
    severity_level = Column(String(32), default="Mild")
    severity_score = Column(Float, default=0.0)
    symptoms = Column(Text, nullable=False)  # JSON-encoded list of symptoms
    primary_prediction = Column(String(128), index=True, nullable=False)
    secondary_prediction = Column(String(128), nullable=True)
    confidence = Column(Float, default=0.0)
    confidence_explanation = Column(Text, nullable=True)
    urgency_recommendation = Column(String(128), default="Monitor and follow precautions")
    consultation_type = Column(String(32), default="checker")  # 'checker' or 'chatbot'
    follow_up_status = Column(String(32), default="unresolved", index=True)  # 'unresolved', 'in_progress', 'resolved'
    user_consented = Column(Boolean, default=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    @property
    def symptoms_list(self):
        try:
            return json.loads(self.symptoms)
        except Exception:
            return []

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "age_group": self.age_group,
            "duration_days": self.duration_days,
            "severity_level": self.severity_level,
            "severity_score": self.severity_score,
            "symptoms": self.symptoms_list,
            "primary_prediction": self.primary_prediction,
            "secondary_prediction": self.secondary_prediction,
            "confidence": self.confidence,
            "confidence_explanation": self.confidence_explanation,
            "urgency_recommendation": self.urgency_recommendation,
            "consultation_type": self.consultation_type,
            "follow_up_status": self.follow_up_status,
            "user_consented": self.user_consented,
            "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

