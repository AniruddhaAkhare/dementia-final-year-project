from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me")
async def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Returns the authenticated user's complete profile — primary endpoint used by frontend auth hydration."""
    profile_data = {}
    full_name = ""

    if current_user.role == "PATIENT" and current_user.patient_profile:
        p = current_user.patient_profile
        full_name = p.full_name or ""
        profile_data = {
            "id": p.id,
            "full_name": p.full_name,
            "date_of_birth": str(p.date_of_birth) if p.date_of_birth else None,
            "gender": p.gender,
            "phone": current_user.phone,
            "blood_type": p.blood_type,
            "height_cm": p.height_cm,
            "weight_kg": p.weight_kg,
            "emergency_contact_name": p.emergency_contact_name,
            "emergency_contact_phone": p.emergency_contact_phone,
        }
    elif current_user.role == "DOCTOR" and current_user.doctor_profile:
        p = current_user.doctor_profile
        full_name = p.full_name or ""
        profile_data = {
            "id": p.id,
            "full_name": p.full_name,
            "specialization": p.specialization,
            "registration_number": p.registration_number,
            "phone": current_user.phone,
        }
    elif current_user.role == "RADIOLOGIST" and current_user.radiologist_profile:
        p = current_user.radiologist_profile
        full_name = p.full_name or ""
        profile_data = {
            "id": p.id,
            "full_name": p.full_name,
            "registration_number": p.registration_number,
            "phone": current_user.phone,
        }
    elif current_user.role == "LAB_TECHNICIAN" and current_user.lab_technician_profile:
        p = current_user.lab_technician_profile
        full_name = p.full_name or ""
        profile_data = {
            "id": p.id,
            "full_name": p.full_name,
            "certification": p.certification,
            "phone": current_user.phone,
        }

    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": full_name,
        "phone": current_user.phone,
        "role": current_user.role,
        "preferred_language": current_user.preferred_language,
        "is_verified": current_user.is_active,
        "profile": profile_data,
    }


@router.get("/me/audit-log")
async def get_my_audit_log(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return {"user_id": current_user.id, "audit_events": []}
