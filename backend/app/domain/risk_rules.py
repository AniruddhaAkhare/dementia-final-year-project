from typing import Dict, Any, Tuple
from app.domain.clinical_thresholds import (
    RISK_THRESHOLDS,
    LOW_CONFIDENCE_THRESHOLD,
    HIGH_RISK_CLASSES_FOR_ALERT
)

def compute_risk_assessment(
    predicted_class: str,
    confidence: float,
    probabilities: Dict[str, float]
) -> Tuple[str, float, str, str, str]:
    """
    Deterministic calculation converting prediction outputs into calibrated clinical risk level.
    Returns (risk_level, risk_score, reason, follow_up_recommendation, urgency_recommendation).
    """
    cfg = RISK_THRESHOLDS.get(predicted_class, {
        "base_risk": "MODERATE",
        "score_range": (30.0, 60.0),
        "description": "Standard clinical assessment recommendation."
    })
    
    base_risk = cfg["base_risk"]
    min_score, max_score = cfg["score_range"]
    
    # Calculate deterministic risk score based on confidence within class score range
    risk_score = min_score + (confidence * (max_score - min_score))
    
    urgency = "ROUTINE"
    if base_risk == "LOW":
        urgency = "ROUTINE"
        follow_up = "Schedule annual cognitive screening and maintain healthy lifestyle."
    elif base_risk == "MODERATE":
        urgency = "SCHEDULE_SOON"
        follow_up = "Schedule a follow-up assessment within 3 months."
    elif base_risk == "HIGH":
        urgency = "URGENT"
        follow_up = "Schedule consultation with a neurologist within 2-4 weeks."
    else:  # CRITICAL
        urgency = "IMMEDIATE"
        follow_up = "Immediate neurological evaluation and comprehensive clinical care planning recommended."

    # Escalate if low confidence on abnormal findings
    reason = f"Classified as '{predicted_class}' with model confidence of {confidence*100:.1f}%."
    if confidence < LOW_CONFIDENCE_THRESHOLD:
        reason += f" Note: Model confidence is below threshold ({LOW_CONFIDENCE_THRESHOLD*100:.0f}%); mandatory clinician re-review advised."
        if urgency in ("ROUTINE", "SCHEDULE_SOON"):
            urgency = "SCHEDULE_SOON"

    return base_risk, round(risk_score, 2), reason, follow_up, urgency

def is_high_risk_trigger(predicted_class: str, risk_level: str) -> bool:
    return predicted_class in HIGH_RISK_CLASSES_FOR_ALERT or risk_level in ("HIGH", "CRITICAL")
