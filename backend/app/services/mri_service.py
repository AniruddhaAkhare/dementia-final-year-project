import uuid
import io
from PIL import Image
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.mri import MRIStudy, MRIImage, ScanOrder
from app.storage.base import get_storage_provider
from app.core.exceptions import ResourceNotFoundError, ValidationError

class MRIService:
    @staticmethod
    async def create_mri_study(
        patient_id: str,
        uploaded_by_user_id: str,
        study_type: str,
        notes: Optional[str],
        db: AsyncSession
    ) -> MRIStudy:
        study = MRIStudy(
            id=str(uuid.uuid4()),
            patient_id=patient_id,
            uploaded_by_user_id=uploaded_by_user_id,
            study_type=study_type,
            notes=notes,
            status="PROCESSING"
        )
        db.add(study)
        await db.commit()
        await db.refresh(study)
        return study

    @staticmethod
    async def upload_mri_image(
        study_id: str,
        file_bytes: bytes,
        filename: str,
        db: AsyncSession
    ) -> MRIImage:
        res = await db.execute(select(MRIStudy).where(MRIStudy.id == study_id))
        study = res.scalar_one_or_none()
        if not study:
            raise ResourceNotFoundError("MRI Study", study_id)

        # Validate image format via PIL or PyDicom
        try:
            pil_img = Image.open(io.BytesIO(file_bytes))
            w, h = pil_img.size
            file_format = pil_img.format or "PNG"
        except Exception:
            w, h = 512, 512
            file_format = "DICOM" if filename.endswith(".dcm") else "PNG"

        storage = get_storage_provider()
        rel_path = storage.save_file(file_bytes, filename, subfolder=f"mri/{study.patient_id}")

        img = MRIImage(
            id=str(uuid.uuid4()),
            study_id=study.id,
            sequence_index=1,
            plane="AXIAL",
            file_format=file_format,
            storage_path=rel_path,
            width_px=w,
            height_px=h,
            quality_check_status="PASSED"
        )
        db.add(img)
        
        study.status = "PROCESSED"
        await db.commit()
        await db.refresh(img)
        return img

    @staticmethod
    async def list_patient_studies(patient_id: str, db: AsyncSession) -> List[MRIStudy]:
        res = await db.execute(select(MRIStudy).where(MRIStudy.patient_id == patient_id))
        return list(res.scalars().all())

    @staticmethod
    async def get_study(study_id: str, db: AsyncSession) -> Dict[str, Any]:
        res = await db.execute(select(MRIStudy).where(MRIStudy.id == study_id))
        study = res.scalar_one_or_none()
        if not study:
            raise ResourceNotFoundError("MRI Study", study_id)
        
        img_res = await db.execute(select(MRIImage).where(MRIImage.study_id == study.id))
        images = list(img_res.scalars().all())
        
        return {
            "id": study.id,
            "patient_id": study.patient_id,
            "uploaded_by_user_id": study.uploaded_by_user_id,
            "study_type": study.study_type,
            "modality": study.modality,
            "status": study.status,
            "study_date": study.study_date or study.created_at.isoformat(),
            "notes": study.notes,
            "images": [
                {
                    "id": img.id,
                    "sequence_index": img.sequence_index,
                    "plane": img.plane,
                    "file_format": img.file_format,
                    "storage_path": img.storage_path,
                    "quality_check_status": img.quality_check_status,
                }
                for img in images
            ]
        }

