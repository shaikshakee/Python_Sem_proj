from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from backend.app.ml.model_service import ml_service

router = APIRouter(tags=["Clinical Taxonomy"])

@router.get("/api/symptoms", response_model=List[Dict[str, Any]])
def get_symptoms():
    if not ml_service.is_initialized:
        ml_service.initialize()
    return ml_service.get_all_symptoms()

@router.get("/api/conditions", response_model=List[Dict[str, Any]])
def get_conditions():
    if not ml_service.is_initialized:
        ml_service.initialize()
    return ml_service.get_all_conditions()

