import uuid
from typing import Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.prediction import Prediction, XAIResult, XAIRegion, BrainVisualization

class BrainVizService:
    @staticmethod
    async def get_3d_brain_visualization(study_id: str, prediction_id: str, db: AsyncSession) -> Dict[str, Any]:
        # Fetch regions
        regions = []
        if prediction_id:
            xai_res = await db.execute(select(XAIResult).where(XAIResult.prediction_id == prediction_id))
            xai = xai_res.scalar_one_or_none()
            if xai:
                reg_res = await db.execute(select(XAIRegion).where(XAIRegion.xai_result_id == xai.id))
                for r in reg_res.scalars().all():
                    regions.append({
                        "label": r.region_label,
                        "importance": r.importance_score,
                        "is_estimated": r.is_estimated,
                        "coordinates": [0.2, 0.4, 0.6],
                        "color": "#ff4d4f" if r.importance_score > 0.4 else "#ffc069"
                    })

        return {
            "study_id": study_id,
            "prediction_id": prediction_id,
            "template_asset": "brain_mesh_template_v1.glb",
            "regions": regions or [
                {"label": "Hippocampal Region (Estimated)", "importance": 0.82, "is_estimated": True, "coordinates": [0.1, 0.3, 0.5], "color": "#ff4d4f"},
                {"label": "Temporal Lobe (Estimated)", "importance": 0.65, "is_estimated": True, "coordinates": [-0.2, 0.1, 0.4], "color": "#ffa940"}
            ],
            "overlay_data": {
                "axial_slices_count": 24,
                "sagittal_slices_count": 24,
                "coronal_slices_count": 24
            }
        }
