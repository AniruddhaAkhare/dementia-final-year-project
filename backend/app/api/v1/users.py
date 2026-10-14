from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me")
async def get_current_user_profile(
    current_user: User = Depends(get_current_user),
):
    """
    Returns the authenticated user's complete profile.

    This endpoint is used by the frontend for authentication hydration
    and role-specific user information.
    """

    profile_data = {}
    full_name = ""

    # ─────────────────────────────────────────────────────────────
    # PATIENT
    # ─────────────────────────────────────────────────────────────
    if current_user.role == "PATIENT" and current_user.patient_profile:
        p = current_user.patient_profile

        full_name = p.full_name or ""

        profile_data = {
            "id": p.id,
            "full_name": p.full_name,

            # PatientProfile model uses these exact field names
            "date_of_birth": p.date_of_birth,
            "sex": p.sex,
            "blood_group": p.blood_group,

            "height_cm": p.height_cm,
            "weight_kg": p.weight_kg,

            "emergency_contact_name": p.emergency_contact_name,
            "emergency_contact_phone": p.emergency_contact_phone,

            "address": p.address,
            "city": p.city,
            "state": p.state,
            "country": p.country,
            "postal_code": p.postal_code,

            "latitude": p.latitude,
            "longitude": p.longitude,

            "insurance_provider": p.insurance_provider,
            "insurance_id": p.insurance_id,
        }

    # ─────────────────────────────────────────────────────────────
    # DOCTOR
    # ─────────────────────────────────────────────────────────────
    elif current_user.role == "DOCTOR" and current_user.doctor_profile:
        p = current_user.doctor_profile

        full_name = p.full_name or ""

        profile_data = {
            "id": p.id,
            "full_name": p.full_name,
            "specialization": p.specialization,
            "qualifications": p.qualifications,
            "registration_number": p.registration_number,
            "years_experience": p.years_experience,
            "hospital_affiliation_id": p.hospital_affiliation_id,
            "consultation_fee": p.consultation_fee,
            "languages_spoken": p.languages_spoken,
            "bio": p.bio,
            "is_verified": p.is_verified,
            "phone": current_user.phone,
        }

    # ─────────────────────────────────────────────────────────────
    # RADIOLOGIST
    # ─────────────────────────────────────────────────────────────
    elif (
        current_user.role == "RADIOLOGIST"
        and current_user.radiologist_profile
    ):
        p = current_user.radiologist_profile

        full_name = p.full_name or ""

        profile_data = {
            "id": p.id,
            "full_name": p.full_name,
            "registration_number": p.registration_number,
            "hospital_affiliation_id": p.hospital_affiliation_id,
            "years_experience": p.years_experience,
            "specialization_area": p.specialization_area,
            "phone": current_user.phone,
        }

    # ─────────────────────────────────────────────────────────────
    # LAB TECHNICIAN
    # ─────────────────────────────────────────────────────────────
    elif (
        current_user.role == "LAB_TECHNICIAN"
        and current_user.lab_technician_profile
    ):
        p = current_user.lab_technician_profile

        full_name = p.full_name or ""

        profile_data = {
            "id": p.id,
            "full_name": p.full_name,
            "lab_affiliation_id": p.lab_affiliation_id,
            "certification": p.certification,
            "years_experience": p.years_experience,
            "phone": current_user.phone,
        }

    # ─────────────────────────────────────────────────────────────
    # COMMON USER RESPONSE
    # ─────────────────────────────────────────────────────────────
    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": full_name,
        "phone": current_user.phone,
        "role": current_user.role,
        "preferred_language": current_user.preferred_language,

        # Account status
        "is_active": current_user.is_active,
        "is_verified": current_user.is_email_verified,

        # Role-specific profile
        "profile": profile_data,
    }


@router.get("/me/audit-log")
async def get_my_audit_log(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns audit events belonging to the authenticated user.

    Currently returns an empty list until the audit-log repository/service
    is connected.
    """
    return {
        "user_id": current_user.id,
        "audit_events": [],
    }