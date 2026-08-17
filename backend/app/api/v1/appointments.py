from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User
from app.schemas.appointment import AppointmentBookRequest
from app.services.appointment_service import AppointmentService

router = APIRouter(prefix="/appointments", tags=["Appointments"])

@router.post("", status_code=status.HTTP_201_CREATED)
async def book_appointment(req: AppointmentBookRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    patient_id = req.patient_id or (current_user.patient_profile.id if current_user.patient_profile else current_user.id)
    return await AppointmentService.book_appointment(patient_id, req, db)

@router.get("")
async def list_appointments(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await AppointmentService.list_user_appointments(current_user.id, current_user.role, db)

@router.patch("/{appointment_id}/cancel")
async def cancel_appointment(appointment_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await AppointmentService.cancel_appointment(appointment_id, current_user.id, db)

