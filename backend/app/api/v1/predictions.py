from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User
from app.schemas.prediction import PredictionCreateRequest
from app.services.prediction_service import PredictionService
from app.services.risk_engine import RiskEngineService

router = APIRouter(prefix="/predictions", tags=["AI Dementia Prediction Engine"])
prediction_svc = PredictionService()

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_prediction(req: PredictionCreateRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    pred = await prediction_svc.generate_prediction(req.study_id, req.mri_image_id, current_user.id, db)
    risk = await RiskEngineService.assess_risk_for_prediction(pred, current_user.id, db)

    return {
        "id": pred.id,
        "study_id": pred.study_id,
        "mri_image_id": pred.mri_image_id,
        "predicted_class": pred.predicted_class,
        "predicted_class_index": pred.predicted_class_index,
        "confidence": pred.confidence,
        "inference_timestamp": pred.inference_timestamp.isoformat(),
        "risk_assessment": {
            "risk_level": risk.risk_level,
            "risk_score": risk.risk_score,
            "reason": risk.reason,
            "follow_up_recommendation": risk.follow_up_recommendation,
            "urgency_recommendation": risk.urgency_recommendation
        }
    }

@router.get("/{prediction_id}")
async def get_prediction(prediction_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await prediction_svc.get_prediction(prediction_id, db)

