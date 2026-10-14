import uuid
from datetime import datetime, timezone, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.user import User, RefreshToken, PatientProfile, DoctorProfile, RadiologistProfile, LabTechnicianProfile
from app.schemas.auth import UserRegisterRequest, UserLoginRequest, TokenPairResponse
from app.security.password import hash_password, verify_password
from app.security.jwt import create_access_token, create_refresh_token
from app.core.exceptions import ConflictError, AuthenticationError
from app.config import settings

class AuthService:
    @staticmethod
    async def register_user(req: UserRegisterRequest, db: AsyncSession) -> User:
        # Check existing user
        res = await db.execute(select(User).where(User.email == req.email))
        if res.scalar_one_or_none():
            raise ConflictError("An account with this email address already exists.")

        role = req.role.upper()
        if role not in ("PATIENT", "DOCTOR", "RADIOLOGIST", "LAB_TECHNICIAN"):
            raise AuthenticationError("Invalid role specified.")

        user = User(
            id=str(uuid.uuid4()),
            email=req.email,
            phone=req.phone,
            password_hash=hash_password(req.password),
            role=role,
            preferred_language=req.preferred_language or "en",
            is_active=True
        )
        db.add(user)
        await db.flush()

        # Create role profile
        if role == "PATIENT":
            prof = PatientProfile(
                id=str(uuid.uuid4()),
                user_id=user.id,
                full_name=req.full_name,
                date_of_birth=req.date_of_birth,
                sex=req.gender,
                blood_group=req.blood_type,
                emergency_contact_name=req.emergency_contact_name,
                emergency_contact_phone=req.emergency_contact_phone
            )
            db.add(prof)
        elif role == "DOCTOR":
            prof = DoctorProfile(
                id=str(uuid.uuid4()),
                user_id=user.id,
                full_name=req.full_name,
                specialization=req.specialization or "Neurologist",
                registration_number=req.registration_number,
                hospital_affiliation_id=req.hospital_affiliation_id
            )
            db.add(prof)
        elif role == "RADIOLOGIST":
            prof = RadiologistProfile(
                id=str(uuid.uuid4()),
                user_id=user.id,
                full_name=req.full_name,
                registration_number=req.registration_number,
                hospital_affiliation_id=req.hospital_affiliation_id
            )
            db.add(prof)
        elif role == "LAB_TECHNICIAN":
            prof = LabTechnicianProfile(
                id=str(uuid.uuid4()),
                user_id=user.id,
                full_name=req.full_name,
                certification=req.certification,
                lab_affiliation_id=req.hospital_affiliation_id
            )
            db.add(prof)

        await db.commit()
        await db.refresh(user)
        return user

    @staticmethod
    async def login_user(req: UserLoginRequest, db: AsyncSession) -> TokenPairResponse:
        res = await db.execute(select(User).where(User.email == req.email, User.is_active == True))
        user = res.scalar_one_or_none()
        if not user or not verify_password(req.password, user.password_hash):
            raise AuthenticationError("Invalid email or password.")

        user.last_login_at = datetime.now(timezone.utc)
        
        access_token = create_access_token(user.id, user.role)
        refresh_token = create_refresh_token(user.id)

        # Store refresh token
        rf_entry = RefreshToken(
            id=str(uuid.uuid4()),
            user_id=user.id,
            token_hash=refresh_token[:64],
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        )
        db.add(rf_entry)
        await db.commit()

        return TokenPairResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            user_id=user.id,
            role=user.role
        )
