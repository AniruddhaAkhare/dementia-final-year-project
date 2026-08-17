from fastapi import APIRouter, Depends, UploadFile, File, Form, status
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User
from app.schemas.mri import MRIStudyCreate
from app.services.mri_service import MRIService

router = APIRouter(prefix="/mri", tags=["MRI Storage & Pipeline"])

@router.post("/studies", status_code=status.HTTP_201_CREATED)
async def create_mri_study(req: MRIStudyCreate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await MRIService.create_mri_study(req.patient_id, current_user.id, req.study_type, req.notes, db)

@router.post("/studies/{study_id}/images")
async def upload_mri_image(study_id: str, file: UploadFile = File(...), current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    contents = await file.read()
    return await MRIService.upload_mri_image(study_id, contents, file.filename, db)

@router.get("/studies/patient/{patient_id}")
async def list_mri_studies(patient_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await MRIService.list_patient_studies(patient_id, db)

@router.get("/studies/{study_id}")
async def get_mri_study(study_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await MRIService.get_study(study_id, db)

