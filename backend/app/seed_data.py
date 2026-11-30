import os
os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"
import json
import random
import uuid
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from backend.app.database import SessionLocal, engine, Base
from backend.app.models import Consultation
from backend.app.ml.model_service import ml_service

def seed_consultations(num_records: int = 140, db: Session = None):
    """
    Seeds realistic anonymized consultation records across the past 30 days.
    Generates realistic patient IDs (including repeat users), symptoms, predictions,
    and follow-up statuses.
    """
    if db is None:
        db = SessionLocal()

    Base.metadata.create_all(bind=engine)

    existing_count = db.query(Consultation).count()
    if existing_count >= 50:
        print(f"Database already contains {existing_count} consultations. Skipping seed.")
        return

    if not ml_service.is_initialized:
        ml_service.initialize()

    # Pre-generate 40 patient IDs so repeat consultations naturally occur
    patient_pool = [f"USR-{1000 + i}" for i in range(40)]
    age_groups = ["18-29", "30-45", "46-60", "60+", "Under 18"]
    consultation_types = ["checker", "chatbot"]
    follow_up_statuses = ["unresolved", "in_progress", "resolved"]
    status_weights = [0.45, 0.25, 0.30]

    # Sample realistic symptom clusters based on actual disease presentations
    symptom_archetypes = [
        ["itching", "skin_rash", "nodal_skin_eruptions"],
        ["continuous_sneezing", "shivering", "chills"],
        ["stomach_pain", "acidity", "ulcers_on_tongue", "vomiting"],
        ["joint_pain", "knee_pain", "muscle_weakness", "stiff_neck"],
        ["cough", "high_fever", "breathlessness", "phlegm"],
        ["headache", "chest_pain", "dizziness", "fatigue"],
        ["yellowish_skin", "nausea", "loss_of_appetite", "abdominal_pain"],
        ["fatigue", "weight_loss", "restlessness", "lethargy"],
        ["back_pain", "weakness_in_limbs", "neck_pain"],
        ["burning_micturition", "bladder_discomfort", "continuous_feel_of_urine"]
    ]

    # Pre-compute predictions for archetypes for instantaneous generation
    archetype_predictions = {}
    for idx, cluster in enumerate(symptom_archetypes):
        archetype_predictions[idx] = ml_service.predict(cluster, duration_days=3)

    now = datetime.now(timezone.utc)
    records = []

    for i in range(num_records):
        # Generate timestamps distributed across past 30 days with natural diurnal curve
        days_ago = random.choices(
            population=list(range(0, 31)),
            weights=[1.8 if d < 7 else 1.0 for d in range(0, 31)]
        )[0]
        
        # Pick hour with peak during 9 AM - 8 PM
        hour = random.choices(
            population=list(range(24)),
            weights=[1, 1, 1, 1, 1, 2, 4, 6, 8, 10, 11, 12, 11, 10, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1]
        )[0]
        minute = random.randint(0, 59)
        second = random.randint(0, 59)

        record_time = now - timedelta(days=days_ago)
        record_time = record_time.replace(hour=hour, minute=minute, second=second)

        arch_idx = random.randint(0, len(symptom_archetypes) - 1)
        pred_res = archetype_predictions[arch_idx]
        duration = random.randint(1, 14)
        
        # Adjust severity score for varied duration
        sev_score = round(min(25.0, pred_res["severity_score"] * (duration / 3.0)), 2)
        sev_level = "Severe" if sev_score > 18 else ("Moderate to High" if sev_score > 13 else ("Moderate" if sev_score > 7 else "Mild"))

        cid = f"CNS-{record_time.strftime('%Y%m%d')}-{random.randint(1000, 9999)}"
        uid = random.choice(patient_pool)
        status = random.choices(follow_up_statuses, weights=status_weights)[0]
        ctype = random.choice(consultation_types)

        consultation = Consultation(
            id=cid,
            user_id=uid,
            age_group=random.choice(age_groups),
            duration_days=duration,
            severity_level=sev_level,
            severity_score=sev_score,
            symptoms=json.dumps(pred_res["symptoms_submitted"]),
            primary_prediction=pred_res["primary_prediction"],
            secondary_prediction=pred_res["secondary_prediction"],
            confidence=pred_res["confidence"],
            confidence_explanation=pred_res["confidence_explanation"],
            urgency_recommendation=pred_res["urgency_recommendation"],
            consultation_type=ctype,
            follow_up_status=status,
            user_consented=True,
            notes=f"Automated initial triage intake via {ctype} interface.",
            created_at=record_time
        )
        records.append(consultation)

    db.add_all(records)
    db.commit()
    print(f"Successfully seeded {len(records)} realistic consultation records.")

if __name__ == "__main__":
    seed_consultations()
