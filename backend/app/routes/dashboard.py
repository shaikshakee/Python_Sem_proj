import json
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.app.database import get_db
from backend.app.models import Consultation
from backend.app.schemas import DashboardSummary
from backend.app.ml.model_service import format_symptom_name

router = APIRouter(tags=["Dashboard"])

def parse_date_range(period: str, start_date: Optional[str] = None, end_date: Optional[str] = None):
    now = datetime.now(timezone.utc)
    today_start = datetime(now.year, now.month, now.day, tzinfo=timezone.utc)

    if start_date and end_date:
        try:
            s = datetime.fromisoformat(start_date).replace(tzinfo=timezone.utc)
            e = datetime.fromisoformat(end_date).replace(tzinfo=timezone.utc)
            return s, e, f"{start_date} to {end_date}"
        except Exception:
            pass

    if period == "today":
        return today_start, now, "Today"
    elif period == "7d":
        return today_start - timedelta(days=6), now, "Last 7 Days"
    elif period == "30d":
        return today_start - timedelta(days=29), now, "Last 30 Days"
    else:
        # All time
        return datetime(2020, 1, 1, tzinfo=timezone.utc), now, "All Time"

@router.get("/api/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    period: str = Query("30d", description="Time period: today, 7d, 30d, all"),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db)
):
    range_start, range_end, range_label = parse_date_range(period, start_date, end_date)

    # 1. Total consultations in filter range
    query = db.query(Consultation).filter(Consultation.created_at >= range_start, Consultation.created_at <= range_end)
    records = query.all()
    total_consultations = len(records)

    # 2. Today and Yesterday counts (for growth calculation)
    now = datetime.now(timezone.utc)
    today_start = datetime(now.year, now.month, now.day, tzinfo=timezone.utc)
    yesterday_start = today_start - timedelta(days=1)

    today_count = db.query(func.count(Consultation.id)).filter(Consultation.created_at >= today_start).scalar() or 0
    yesterday_count = db.query(func.count(Consultation.id)).filter(
        Consultation.created_at >= yesterday_start,
        Consultation.created_at < today_start
    ).scalar() or 0

    daily_growth = 0.0
    if yesterday_count > 0:
        daily_growth = round(((today_count - yesterday_count) / yesterday_count) * 100, 1)
    elif today_count > 0:
        daily_growth = 100.0

    # 3. Unique patients
    unique_patients = len(set(r.user_id for r in records))

    # 4. Follow-up status counts
    unresolved = sum(1 for r in records if r.follow_up_status == "unresolved")
    in_progress = sum(1 for r in records if r.follow_up_status == "in_progress")
    resolved = sum(1 for r in records if r.follow_up_status == "resolved")
    follow_up_rate = round(((in_progress + resolved) / max(total_consultations, 1)) * 100, 1)

    # 5. Symptom frequencies
    symptom_counter = Counter()
    for r in records:
        for s in r.symptoms_list:
            symptom_counter[s] += 1

    top_symptoms = []
    for sym, count in symptom_counter.most_common(8):
        top_symptoms.append({
            "id": sym,
            "name": format_symptom_name(sym),
            "count": count,
            "percentage": round((count / max(total_consultations, 1)) * 100, 1)
        })

    # 6. Condition frequencies
    condition_counter = Counter(r.primary_prediction for r in records)
    top_conditions = []
    for cond, count in condition_counter.most_common(8):
        top_conditions.append({
            "name": cond,
            "count": count,
            "percentage": round((count / max(total_consultations, 1)) * 100, 1)
        })

    # 7. Severity distribution
    sev_counter = Counter(r.severity_level for r in records)
    severity_distribution = {
        "Mild": sev_counter.get("Mild", 0),
        "Moderate": sev_counter.get("Moderate", 0),
        "Moderate to High": sev_counter.get("Moderate to High", 0),
        "Severe": sev_counter.get("Severe", 0)
    }

    return DashboardSummary(
        total_consultations=total_consultations,
        consultations_today=today_count,
        consultations_yesterday=yesterday_count,
        daily_growth_pct=daily_growth,
        unique_patients=unique_patients,
        follow_up_unresolved=unresolved,
        follow_up_in_progress=in_progress,
        follow_up_resolved=resolved,
        follow_up_rate_pct=follow_up_rate,
        top_symptoms=top_symptoms,
        top_conditions=top_conditions,
        severity_distribution=severity_distribution,
        coverage_period={
            "label": range_label,
            "start": range_start.isoformat(),
            "end": range_end.isoformat()
        },
        data_source_note="Data derived from actual stored consultation records in local healthcare database. Represents chatbot and symptom checker usage, not clinical prevalence in the general population."
    )
