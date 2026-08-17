from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import require_roles
from app.models.user import User
from app.services.patient_service import PatientService

router = APIRouter(prefix="/doctors", tags=["Doctors"])

@router.get("/me/patients")
async def get_my_patients(current_user: User = Depends(require_roles("DOCTOR")), db: AsyncSession = Depends(get_db)):
    doc_profile_id = current_user.doctor_profile.id if current_user.doctor_profile else ""
    return await PatientService.get_doctor_patients(doc_profile_id, db)
