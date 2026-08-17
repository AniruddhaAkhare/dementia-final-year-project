from fastapi import APIRouter, Depends
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User
from app.services.brain_viz_service import BrainVizService

router = APIRouter(prefix="/brain", tags=["3D Brain Visualization & Slice Viewer"])

@router.get("/{study_id}/visualization")
async def get_brain_visualization(study_id: str, prediction_id: Optional[str] = None, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await BrainVizService.get_3d_brain_visualization(study_id, prediction_id, db)

@router.get("/{study_id}/slices")
async def get_mri_slices(study_id: str, plane: str = "AXIAL", current_user: User = Depends(get_current_user)):
    return {
        "study_id": study_id,
        "plane": plane,
        "slice_count": 24,
        "slices": [
            {
                "sequence_index": i,
                "slice_url": f"/api/v1/documents/file?path=demo_mri_slice_{i}.png",
                "overlay_url": f"/api/v1/documents/file?path=demo_overlay_{i}.png" if i == 12 else None
            } for i in range(1, 25)
        ]
    }
