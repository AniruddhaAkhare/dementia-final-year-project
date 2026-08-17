import json
from fastapi import APIRouter, Depends, UploadFile, File, Form, status
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import require_roles, get_current_user
from app.models.user import User
from app.schemas.vault import VaultItemCreateMetadata, VaultShareRequest
from app.services.vault_service import VaultService

router = APIRouter(prefix="/medical-vault", tags=["Medical Vault"])

@router.post("/items", status_code=status.HTTP_201_CREATED)
async def upload_vault_item(
    category: str = Form(...),
    name: str = Form(...),
    description: Optional[str] = Form(None),
    document_date: Optional[str] = Form(None),
    doctor_name: Optional[str] = Form(None),
    hospital_name: Optional[str] = Form(None),
    tags: Optional[str] = Form("[]"),
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles("PATIENT")),
    db: AsyncSession = Depends(get_db)
):
    try:
        tag_list = json.loads(tags)
    except Exception:
        tag_list = []

    meta = VaultItemCreateMetadata(
        category=category,
        name=name,
        description=description,
        document_date=document_date,
        doctor_name=doctor_name,
        hospital_name=hospital_name,
        tags=tag_list
    )

    contents = await file.read()
    patient_id = current_user.patient_profile.id if current_user.patient_profile else current_user.id
    return await VaultService.upload_vault_item(patient_id, contents, file.filename, meta, db)

@router.get("/items")
async def list_vault_items(
    category: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    patient_id = current_user.patient_profile.id if current_user.patient_profile else current_user.id
    return await VaultService.list_patient_vault(patient_id, category, search, db)
