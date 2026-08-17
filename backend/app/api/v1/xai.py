from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User
from app.services.xai_service import XAIService

router = APIRouter(prefix="/xai", tags=["Explainable AI (Grad-CAM)"])
xai_svc = XAIService()

@router.post("/predictions/{prediction_id}")
async def generate_xai(prediction_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await xai_svc.generate_xai_for_prediction(prediction_id, db)
    return {
        "id": res.id,
        "prediction_id": res.prediction_id,
        "method": res.method,
        "target_class": res.target_class,
        "overlay_url": f"/api/v1/documents/file?path={res.overlay_storage_path}",
        "heatmap_url": f"/api/v1/documents/file?path={res.heatmap_storage_path}",
        "confidence_of_explanation": res.confidence_of_explanation
    }

@router.get("/predictions/{prediction_id}")
async def get_xai(prediction_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await xai_svc.generate_xai_for_prediction(prediction_id, db)
    return {
        "id": res.id,
        "prediction_id": res.prediction_id,
        "method": res.method,
        "target_class": res.target_class,
        "overlay_url": f"/api/v1/documents/file?path={res.overlay_storage_path}",
        "heatmap_url": f"/api/v1/documents/file?path={res.heatmap_storage_path}",
        "confidence_of_explanation": res.confidence_of_explanation
    }

