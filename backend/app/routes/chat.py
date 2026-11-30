import re
import json
import uuid
import random
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models import Consultation
from backend.app.schemas import ChatMessageRequest, ChatMessageResponse, PredictResponse
from backend.app.ml.model_service import ml_service, format_symptom_name

router = APIRouter(tags=["AI Chatbot"])

def extract_days_from_text(text: str) -> int:
    nums = re.findall(r'\d+', text)
    if nums:
        return max(1, min(365, int(nums[0])))
    t = text.lower()
    if "week" in t:
        return 7
    if "month" in t:
        return 30
    if "yesterday" in t:
        return 2
    if "today" in t:
        return 1
    return 3

@router.post("/api/chat", response_model=ChatMessageResponse)
def handle_chat_turn(payload: ChatMessageRequest, db: Session = Depends(get_db)):
    if not ml_service.is_initialized:
        ml_service.initialize()

    session_id = payload.session_id or f"SES-{uuid.uuid4().hex[:8]}"
    step = payload.current_step or "greeting"
    confirmed = list(payload.confirmed_symptoms or [])
    duration = payload.duration_days or 1
    candidate_disease = payload.candidate_disease
    pending_followups = list(payload.pending_followups or [])
    raw_message = payload.message.strip()

    # Reset / restart intent
    if raw_message.lower() in ["restart", "new", "start over", "reset", "start new assessment"]:
        return ChatMessageResponse(
            session_id=session_id,
            reply="Welcome back! I am your AI Healthcare Assistant. What is your name or preferred identifier?",
            next_step="ask_name",
            confirmed_symptoms=[],
            duration_days=1,
            quick_replies=["Alex", "Patient", "Anonymous"]
        )

    # 1. Step: Greeting / ask_name
    if step == "greeting" or step == "ask_name":
        user_name = raw_message if raw_message else "there"
        reply = (
            f"Hello, {user_name}! I can help evaluate your symptoms using our clinical triage model. "
            f"What primary symptom are you experiencing today?"
        )
        return ChatMessageResponse(
            session_id=session_id,
            reply=reply,
            next_step="ask_primary_symptom",
            confirmed_symptoms=[],
            duration_days=1,
            quick_replies=["Headache", "Fever", "Stomach Pain", "Skin Rash", "Cough", "Joint Pain"]
        )

    # 2. Step: Primary Symptom
    if step == "ask_primary_symptom":
        matches = ml_service.find_matching_symptoms(raw_message)
        if not matches:
            return ChatMessageResponse(
                session_id=session_id,
                reply="I couldn't match that symptom in our clinical taxonomy. Please select from one of the common symptoms below, or type a more specific term (e.g., 'cough', 'fever', 'joint pain'):",
                next_step="ask_primary_symptom",
                confirmed_symptoms=confirmed,
                duration_days=duration,
                quick_replies=["Fever", "Cough", "Headache", "Joint Pain", "Skin Rash", "Stomach Pain"]
            )
        elif len(matches) > 1 and raw_message.lower().replace(" ", "_") not in matches:
            top_matches = matches[:5]
            return ChatMessageResponse(
                session_id=session_id,
                reply=f"I found {len(matches)} matching symptoms. Which one best describes what you are feeling?",
                next_step="ask_primary_symptom",
                confirmed_symptoms=confirmed,
                duration_days=duration,
                quick_replies=[format_symptom_name(m) for m in top_matches]
            )
        else:
            chosen = matches[0] if matches[0] in ml_service.symptom_dict else raw_message.lower().replace(" ", "_")
            confirmed.append(chosen)
            confirmed = list(dict.fromkeys(confirmed))
            
            return ChatMessageResponse(
                session_id=session_id,
                reply=f"Understood. You reported **{format_symptom_name(chosen)}**. For how many days have you been experiencing this symptom?",
                next_step="ask_duration",
                confirmed_symptoms=confirmed,
                duration_days=duration,
                quick_replies=["1 day", "2-3 days", "4-7 days", "Over 1 week"]
            )

    # 3. Step: Duration
    if step == "ask_duration":
        duration = extract_days_from_text(raw_message)
        
        # Predict candidate based on primary symptom to find characteristic follow-up questions
        pred_initial = ml_service.predict(confirmed, duration_days=duration)
        candidate = pred_initial["primary_prediction"]
        char_syms = ml_service.get_characteristic_symptoms(candidate)
        followups = [s for s in char_syms if s not in confirmed][:4]

        if followups:
            next_q = followups[0]
            remaining = followups[1:]
            return ChatMessageResponse(
                session_id=session_id,
                reply=f"Thank you. Based on your symptoms, are you also experiencing **{format_symptom_name(next_q)}**?",
                next_step="confirm_followups",
                confirmed_symptoms=confirmed,
                duration_days=duration,
                candidate_disease=candidate,
                pending_followups=remaining,
                current_question_symptom=next_q,
                quick_replies=["Yes", "No", "Finish Assessment Now"]
            )
        else:
            # No additional followups needed, generate final prediction directly
            return _generate_final_chat_report(db, session_id, confirmed, duration)

    # 4. Step: Confirm Follow-ups
    if step == "confirm_followups":
        user_choice = raw_message.lower()
        if "finish" in user_choice or "done" in user_choice or "skip" in user_choice:
            return _generate_final_chat_report(db, session_id, confirmed, duration)

        # If user answered Yes, add the symptom they were asked about
        if "yes" in user_choice or "true" in user_choice:
            asked_sym = payload.current_question_symptom
            if asked_sym and asked_sym in ml_service.symptom_dict:
                confirmed.append(asked_sym)
            else:
                char_syms = ml_service.get_characteristic_symptoms(candidate_disease or "")
                unconfirmed = [s for s in char_syms if s not in confirmed]
                if unconfirmed:
                    confirmed.append(unconfirmed[0])
            confirmed = list(dict.fromkeys(confirmed))

        if pending_followups:
            next_symptom = pending_followups[0]
            remaining = pending_followups[1:]
            return ChatMessageResponse(
                session_id=session_id,
                reply=f"Got it. Are you also experiencing **{format_symptom_name(next_symptom)}**?",
                next_step="confirm_followups",
                confirmed_symptoms=confirmed,
                duration_days=duration,
                candidate_disease=candidate_disease,
                pending_followups=remaining,
                current_question_symptom=next_symptom,
                quick_replies=["Yes", "No", "Finish Assessment Now"]
            )
        else:
            return _generate_final_chat_report(db, session_id, confirmed, duration)

    # Fallback
    return ChatMessageResponse(
        session_id=session_id,
        reply="I am here to guide your symptom assessment. You can tell me your symptoms or start a new assessment.",
        next_step="ask_primary_symptom",
        confirmed_symptoms=confirmed,
        duration_days=duration,
        quick_replies=["Start New Assessment"]
    )

def _generate_final_chat_report(db: Session, session_id: str, symptoms: List[str], duration: int) -> ChatMessageResponse:
    prediction_result = ml_service.predict(symptoms, duration_days=duration)
    now_utc = datetime.now(timezone.utc)
    consultation_id = f"CNS-{now_utc.strftime('%Y%m%d')}-{random.randint(1000, 9999)}"

    # Save to database as a chatbot consultation
    consultation_record = Consultation(
        id=consultation_id,
        user_id=f"USR-{session_id[-4:]}",
        age_group="Unspecified",
        duration_days=duration,
        severity_level=prediction_result["severity_level"],
        severity_score=prediction_result["severity_score"],
        symptoms=json.dumps(prediction_result["symptoms_submitted"]),
        primary_prediction=prediction_result["primary_prediction"],
        secondary_prediction=prediction_result["secondary_prediction"],
        confidence=prediction_result["confidence"],
        confidence_explanation=prediction_result["confidence_explanation"],
        urgency_recommendation=prediction_result["urgency_recommendation"],
        consultation_type="chatbot",
        follow_up_status="unresolved",
        user_consented=True,
        notes="Assessment completed via conversational chatbot session.",
        created_at=now_utc
    )
    db.add(consultation_record)
    db.commit()

    predict_resp = PredictResponse(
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

    summary_reply = (
        f"Thank you for providing those details. Based on your reported symptoms "
        f"({', '.join(predict_resp.symptoms_formatted)}), the model predicts a primary presentation of "
        f"**{prediction_result['primary_prediction']}** (Confidence: {round(prediction_result['confidence'] * 100, 1)}%).\n\n"
        f"**Severity Evaluation**: {prediction_result['severity_level']} (Score: {prediction_result['severity_score']}).\n"
        f"**Recommendation**: {prediction_result['urgency_recommendation']}"
    )

    return ChatMessageResponse(
        session_id=session_id,
        reply=summary_reply,
        next_step="completed",
        confirmed_symptoms=symptoms,
        duration_days=duration,
        candidate_disease=prediction_result["primary_prediction"],
        pending_followups=[],
        quick_replies=["Start New Assessment", "View Summary Details"],
        prediction_result=predict_resp
    )

