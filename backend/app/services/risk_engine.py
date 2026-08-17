import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.prediction import Prediction, RiskAssessment
from app.models.communication import RiskAlert
from app.domain.risk_rules import compute_risk_assessment, is_high_risk_trigger

class RiskEngineService:
    @staticmethod
    async def assess_risk_for_prediction(prediction: Prediction, patient_id: str, db: AsyncSession) -> RiskAssessment:
        # Check existing
        res = await db.execute(select(RiskAssessment).where(RiskAssessment.prediction_id == prediction.id))
        existing = res.scalar_one_or_none()
        if existing:
            return existing

        probs_dict = {}
        # Compute deterministic risk from domain rules
        risk_level, risk_score, reason, follow_up, urgency = compute_risk_assessment(
            prediction.predicted_class,
            prediction.confidence,
            probs_dict
        )

        assessment = RiskAssessment(
            id=str(uuid.uuid4()),
            prediction_id=prediction.id,
            risk_level=risk_level,
            risk_score=risk_score,
            reason=reason,
            follow_up_recommendation=follow_up,
            urgency_recommendation=urgency
        )
        db.add(assessment)
        await db.flush()

        # Trigger Risk Alert if HIGH or CRITICAL
        if is_high_risk_trigger(prediction.predicted_class, risk_level):
            alert = RiskAlert(
                id=str(uuid.uuid4()),
                patient_id=patient_id,
                risk_assessment_id=assessment.id,
                alert_level=risk_level
            )
            db.add(alert)

        await db.commit()
        await db.refresh(assessment)
        return assessment
