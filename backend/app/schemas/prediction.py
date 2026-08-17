from typing import Optional, Dict, List, Any
from pydantic import BaseModel

class PredictionCreateRequest(BaseModel):
    study_id: str
    mri_image_id: Optional[str] = None
    strategy: Optional[str] = "SINGLE_SLICE"

class PredictionResponse(BaseModel):
    id: str
    study_id: str
    mri_image_id: Optional[str] = None
    predicted_class: str
    predicted_class_index: int
    confidence: float
    probabilities: Dict[str, float]
    model_version_id: Optional[str] = None
    inference_timestamp: str
    risk_assessment: Optional[Dict[str, Any]] = None

class RiskAssessmentResponse(BaseModel):
    prediction_id: str
    risk_level: str
    risk_score: float
    reason: str
    follow_up_recommendation: str
    urgency_recommendation: str
