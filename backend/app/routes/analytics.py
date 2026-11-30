from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.app.database import get_db
from backend.app.models import Consultation
from backend.app.schemas import AnalyticsDailyResponse, DailyAnalyticsItem
from backend.app.ml.model_service import format_symptom_name

router = APIRouter(tags=["Population Health Analytics"])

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
        return datetime(2020, 1, 1, tzinfo=timezone.utc), now, "All Time"

@router.get("/api/analytics/daily", response_model=AnalyticsDailyResponse)
def get_daily_analytics(
    period: str = Query("30d", description="Time period: today, 7d, 30d, all"),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db)
):
    range_start, range_end, range_label = parse_date_range(period, start_date, end_date)

    records = db.query(Consultation).filter(
        Consultation.created_at >= range_start,
        Consultation.created_at <= range_end
    ).order_by(Consultation.created_at.asc()).all()

    # Group by date string YYYY-MM-DD
    by_date: Dict[str, List[Consultation]] = defaultdict(list)
    for r in records:
        if r.created_at:
            d_str = r.created_at.strftime("%Y-%m-%d")
            by_date[d_str].append(r)

    # If period is 7d or 30d, ensure continuous date list
    all_dates = []
    if period in ["7d", "30d"]:
        num_days = 7 if period == "7d" else 30
        now = datetime.now(timezone.utc)
        for d in range(num_days - 1, -1, -1):
            dt = now - timedelta(days=d)
            all_dates.append(dt.strftime("%Y-%m-%d"))
    else:
        all_dates = sorted(by_date.keys())
        if not all_dates:
            all_dates = [datetime.now(timezone.utc).strftime("%Y-%m-%d")]

    daily_trend: List[DailyAnalyticsItem] = []
    prev_consultation_count = None

    for d_str in all_dates:
        day_records = by_date.get(d_str, [])
        c_count = len(day_records)
        u_patients = len(set(r.user_id for r in day_records))

        # Top symptom of the day
        sym_counter = Counter()
        for r in day_records:
            for s in r.symptoms_list:
                sym_counter[s] += 1
        top_symptom = format_symptom_name(sym_counter.most_common(1)[0][0]) if sym_counter else "None reported"

        # Top condition of the day
        cond_counter = Counter(r.primary_prediction for r in day_records)
        top_cond = cond_counter.most_common(1)[0][0] if cond_counter else "None predicted"

        # Growth compared to previous period/day
        growth = 0.0
        if prev_consultation_count is not None and prev_consultation_count > 0:
            growth = round(((c_count - prev_consultation_count) / prev_consultation_count) * 100, 1)
        elif prev_consultation_count == 0 and c_count > 0:
            growth = 100.0

        prev_consultation_count = c_count

        daily_trend.append(DailyAnalyticsItem(
            date=d_str,
            consultations=c_count,
            unique_patients=u_patients,
            top_symptom=top_symptom,
            top_condition=top_cond,
            growth_from_prev_pct=growth
        ))

    # Hourly distribution (0 to 23)
    hourly_counter = Counter(r.created_at.hour for r in records if r.created_at)
    hourly_distribution = [
        {"hour": h, "label": f"{h:02d}:00", "count": hourly_counter.get(h, 0)}
        for h in range(24)
    ]

    # Day of week distribution (Monday to Sunday)
    dow_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    dow_counter = Counter(r.created_at.weekday() for r in records if r.created_at)
    day_of_week_distribution = [
        {"day_index": i, "day_name": dow_names[i], "count": dow_counter.get(i, 0)}
        for i in range(7)
    ]

    # Period over period comparison
    period_length = range_end - range_start
    prev_range_start = range_start - period_length
    prev_range_end = range_start

    prev_records_count = db.query(func.count(Consultation.id)).filter(
        Consultation.created_at >= prev_range_start,
        Consultation.created_at < prev_range_end
    ).scalar() or 0

    current_count = len(records)
    period_growth = 0.0
    if prev_records_count > 0:
        period_growth = round(((current_count - prev_records_count) / prev_records_count) * 100, 1)
    elif current_count > 0:
        period_growth = 100.0

    period_comparison = {
        "current_period_count": current_count,
        "previous_period_count": prev_records_count,
        "growth_pct": period_growth,
        "trend_direction": "increasing" if period_growth > 0 else ("decreasing" if period_growth < 0 else "stable")
    }

    return AnalyticsDailyResponse(
        period=range_label,
        daily_trend=daily_trend,
        hourly_distribution=hourly_distribution,
        day_of_week_distribution=day_of_week_distribution,
        period_comparison=period_comparison,
        data_source_note="Data derived from actual stored consultation records in local healthcare database. Represents chatbot and symptom checker usage, not clinical prevalence in the general population."
    )

@router.get("/api/analytics/symptoms")
def get_symptoms_analytics(
    period: str = Query("30d", description="Time period: today, 7d, 30d, all"),
    db: Session = Depends(get_db)
):
    range_start, range_end, range_label = parse_date_range(period)
    records = db.query(Consultation).filter(
        Consultation.created_at >= range_start,
        Consultation.created_at <= range_end
    ).all()

    symptom_counter = Counter()
    for r in records:
        for s in r.symptoms_list:
            symptom_counter[s] += 1

    total_mentions = sum(symptom_counter.values())
    result = []
    for sym, count in symptom_counter.most_common(20):
        result.append({
            "id": sym,
            "name": format_symptom_name(sym),
            "count": count,
            "percentage": round((count / max(total_mentions, 1)) * 100, 1)
        })

    return {
        "period": range_label,
        "total_symptom_reports": total_mentions,
        "symptoms": result
    }

@router.get("/api/analytics/predictions")
def get_predictions_analytics(
    period: str = Query("30d", description="Time period: today, 7d, 30d, all"),
    db: Session = Depends(get_db)
):
    range_start, range_end, range_label = parse_date_range(period)
    records = db.query(Consultation).filter(
        Consultation.created_at >= range_start,
        Consultation.created_at <= range_end
    ).all()

    condition_counter = Counter(r.primary_prediction for r in records)
    total_preds = len(records)
    result = []
    for cond, count in condition_counter.most_common(15):
        result.append({
            "name": cond,
            "count": count,
            "percentage": round((count / max(total_preds, 1)) * 100, 1)
        })

    return {
        "period": range_label,
        "total_predictions": total_preds,
        "conditions": result
    }
