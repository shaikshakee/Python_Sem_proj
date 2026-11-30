from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

class SymptomInfo(BaseModel):
    id: str
    name: str
    category: str
    severity: int

class ConditionInfo(BaseModel):
    name: str
    description: str
    precautions: List[str]

class PredictRequest(BaseModel):
    symptoms: List[str] = Field(..., min_length=1, description="List of symptom identifier keys")
    duration_days: int = Field(1, ge=1, le=365, description="Duration of symptoms in days")
    age_group: Optional[str] = Field("Unspecified", description="Optional age group e.g. 18-35")
    user_id: Optional[str] = Field(None, description="Pseudonymous user identifier")
    user_consented: bool = Field(True, description="Consent to store consultation record")

class PredictResponse(BaseModel):
    consultation_id: Optional[str]
    primary_prediction: str
    secondary_prediction: Optional[str]
    confidence: float
    confidence_explanation: str
    symptoms_submitted: List[str]
    symptoms_formatted: List[str]
    severity_score: float
    severity_level: str
    urgency_recommendation: str
    description: str
    precautions: List[str]
    suggested_followups: List[str]
    timestamp: str
    disclaimer: str

class ChatMessageRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    user_id: Optional[str] = None
    current_step: Optional[str] = None
    confirmed_symptoms: Optional[List[str]] = None
    duration_days: Optional[int] = None
    candidate_disease: Optional[str] = None
    pending_followups: Optional[List[str]] = None
    current_question_symptom: Optional[str] = None

class ChatMessageResponse(BaseModel):
    session_id: str
    reply: str
    next_step: str
    confirmed_symptoms: List[str]
    duration_days: int
    candidate_disease: Optional[str] = None
    pending_followups: List[str] = []
    current_question_symptom: Optional[str] = None
    quick_replies: List[str] = []
    prediction_result: Optional[PredictResponse] = None

class ConsultationOut(BaseModel):
    id: str
    user_id: str
    age_group: str
    duration_days: int
    severity_level: str
    severity_score: float
    symptoms: List[str]
    primary_prediction: str
    secondary_prediction: Optional[str]
    confidence: float
    confidence_explanation: Optional[str]
    urgency_recommendation: str
    consultation_type: str
    follow_up_status: str
    user_consented: bool
    notes: Optional[str]
    created_at: Optional[str]

class ConsultationStatusUpdate(BaseModel):
    follow_up_status: str
    notes: Optional[str] = None

class DashboardSummary(BaseModel):
    total_consultations: int
    consultations_today: int
    consultations_yesterday: int
    daily_growth_pct: float
    unique_patients: int
    follow_up_unresolved: int
    follow_up_in_progress: int
    follow_up_resolved: int
    follow_up_rate_pct: float
    top_symptoms: List[Dict[str, Any]]
    top_conditions: List[Dict[str, Any]]
    severity_distribution: Dict[str, int]
    coverage_period: Dict[str, str]
    data_source_note: str

class DailyAnalyticsItem(BaseModel):
    date: str
    consultations: int
    unique_patients: int
    top_symptom: str
    top_condition: str
    growth_from_prev_pct: float

class AnalyticsDailyResponse(BaseModel):
    period: str
    daily_trend: List[DailyAnalyticsItem]
    hourly_distribution: List[Dict[str, Any]]
    day_of_week_distribution: List[Dict[str, Any]]
    period_comparison: Dict[str, Any]
    data_source_note: str
