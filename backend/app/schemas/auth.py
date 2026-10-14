from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


class UserRegisterRequest(BaseModel):
    email: EmailStr

    password: str = Field(
        ...,
        min_length=8,
        description="Password must be at least 8 characters and no more than 72 UTF-8 bytes.",
    )

    @field_validator("password")
    @classmethod
    def validate_password_length(cls, value: str) -> str:
        """
        bcrypt has a hard limit of 72 bytes.
        Validate UTF-8 bytes rather than Python character count.
        """
        if len(value.encode("utf-8")) > 72:
            raise ValueError(
                "Password must not exceed 72 UTF-8 bytes."
            )

        return value

    role: str = Field(
        ...,
        description="PATIENT, DOCTOR, RADIOLOGIST, or LAB_TECHNICIAN",
    )

    full_name: str
    phone: Optional[str] = None
    preferred_language: Optional[str] = "en"

    # Role-specific fields
    specialization: Optional[str] = None
    registration_number: Optional[str] = None
    certification: Optional[str] = None
    hospital_affiliation_id: Optional[str] = None

    # Patient-specific fields
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    blood_type: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenPairResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user_id: str
    role: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class UserProfileResponse(BaseModel):
    id: str
    email: str
    phone: Optional[str] = None
    role: str
    preferred_language: str
    is_active: bool
    profile: dict