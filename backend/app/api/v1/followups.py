from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User
from app.schemas.appointment import FollowUpCreate
from app.services.followup_service import FollowUpService

router = APIRouter(prefix="/followups", tags=["Follow-ups & Reminders"])

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_followup(req: FollowUpCreate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    doc_id = current_user.doctor_profile.id if current_user.doctor_profile else None
    return await FollowUpService.create_followup(req, doc_id, db)

@router.get("/patient/{patient_id}")
async def list_patient_followups(patient_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await FollowUpService.get_patient_followups(patient_id, db)
