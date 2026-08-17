from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.schemas.auth import UserRegisterRequest, UserLoginRequest, TokenPairResponse, UserProfileResponse
from app.services.auth_service import AuthService
from app.security.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(req: UserRegisterRequest, db: AsyncSession = Depends(get_db)):
    user = await AuthService.register_user(req, db)
    return {"message": "User registered successfully", "user_id": user.id, "role": user.role}

@router.post("/login", response_model=TokenPairResponse)
async def login(req: UserLoginRequest, db: AsyncSession = Depends(get_db)):
    return await AuthService.login_user(req, db)

@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    profile_data = {}
    if current_user.role == "PATIENT" and current_user.patient_profile:
        profile_data = {"id": current_user.patient_profile.id, "full_name": current_user.patient_profile.full_name}
    elif current_user.role == "DOCTOR" and current_user.doctor_profile:
        profile_data = {"id": current_user.doctor_profile.id, "full_name": current_user.doctor_profile.full_name, "specialization": current_user.doctor_profile.specialization}
    elif current_user.role == "RADIOLOGIST" and current_user.radiologist_profile:
        profile_data = {"id": current_user.radiologist_profile.id, "full_name": current_user.radiologist_profile.full_name}
    elif current_user.role == "LAB_TECHNICIAN" and current_user.lab_technician_profile:
        profile_data = {"id": current_user.lab_technician_profile.id, "full_name": current_user.lab_technician_profile.full_name}

    return {
        "id": current_user.id,
        "email": current_user.email,
        "phone": current_user.phone,
        "role": current_user.role,
        "preferred_language": current_user.preferred_language,
        "profile": profile_data
    }
