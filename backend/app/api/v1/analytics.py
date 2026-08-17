from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user, require_roles
from app.models.user import User
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["Analytics Dashboards"])

@router.get("/patient/{patient_id}/trend")
async def get_patient_analytics(patient_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await AnalyticsService.get_patient_analytics(patient_id, db)

@router.get("/doctor/me/patients")
async def get_doctor_analytics(current_user: User = Depends(require_roles("DOCTOR")), db: AsyncSession = Depends(get_db)):
    doc_id = current_user.doctor_profile.id if current_user.doctor_profile else ""
    return await AnalyticsService.get_doctor_analytics(doc_id, db)

@router.get("/radiologist/me/workload")
async def get_radiologist_analytics(current_user: User = Depends(require_roles("RADIOLOGIST")), db: AsyncSession = Depends(get_db)):
    rad_id = current_user.radiologist_profile.id if current_user.radiologist_profile else ""
    return await AnalyticsService.get_radiologist_analytics(rad_id, db)

@router.get("/lab/me/workload")
async def get_lab_analytics(current_user: User = Depends(require_roles("LAB_TECHNICIAN")), db: AsyncSession = Depends(get_db)):
    lab_id = current_user.lab_technician_profile.id if current_user.lab_technician_profile else ""
    return await AnalyticsService.get_lab_analytics(lab_id, db)
