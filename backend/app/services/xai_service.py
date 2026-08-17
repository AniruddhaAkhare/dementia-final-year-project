import io
import uuid
import numpy as np
from PIL import Image
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.prediction import Prediction, XAIResult, XAIRegion
from app.models.mri import MRIImage
from app.ml.gradcam_service import GradCAMService
from app.ml.anatomical_mapping_service import AnatomicalMappingService
from app.storage.base import get_storage_provider

class XAIService:
    def __init__(self):
        self.gradcam_svc = GradCAMService()
        self.anatomical_svc = AnatomicalMappingService()

    async def generate_xai_for_prediction(self, prediction_id: str, db: AsyncSession) -> XAIResult:
        # Check existing
        res = await db.execute(select(XAIResult).where(XAIResult.prediction_id == prediction_id))
        existing = res.scalar_one_or_none()
        if existing:
            return existing

        pred_res = await db.execute(select(Prediction).where(Prediction.id == prediction_id))
        prediction = pred_res.scalar_one_or_none()

        img_res = await db.execute(select(MRIImage).where(MRIImage.id == prediction.mri_image_id))
        mri_img = img_res.scalar_one_or_none()

        storage = get_storage_provider()
        file_bytes = storage.get_file(mri_img.storage_path) if mri_img else b""
        try:
            pil_img = Image.open(io.BytesIO(file_bytes))
        except Exception:
            pil_img = Image.new("RGB", (300, 300), color="gray")

        # Run Grad-CAM
        heatmap_arr, overlay_pil = self.gradcam_svc.generate_gradcam(pil_img, prediction.predicted_class_index)

        # Save artifacts
        buf = io.BytesIO()
        overlay_pil.save(buf, format="PNG")
        overlay_bytes = buf.getvalue()
        
        heatmap_bytes = heatmap_arr.tobytes()

        overlay_path = storage.save_file(overlay_bytes, "overlay.png", subfolder="xai")
        heatmap_path = storage.save_file(heatmap_bytes, "heatmap.bin", subfolder="xai")

        xai_res = XAIResult(
            id=str(uuid.uuid4()),
            prediction_id=prediction.id,
            target_class=prediction.predicted_class,
            heatmap_storage_path=heatmap_path,
            overlay_storage_path=overlay_path,
            confidence_of_explanation=prediction.confidence
        )
        db.add(xai_res)
        await db.flush()

        # Map Anatomical Regions
        regions = self.anatomical_svc.map_heatmap_to_regions(heatmap_arr)
        for r in regions:
            reg_row = XAIRegion(
                id=str(uuid.uuid4()),
                xai_result_id=xai_res.id,
                region_label=r["region_label"],
                importance_score=r["importance_score"],
                is_estimated=r["is_estimated"],
                atlas_reference=r["atlas_reference"]
            )
            db.add(reg_row)

        await db.commit()
        await db.refresh(xai_res)
        return xai_res
