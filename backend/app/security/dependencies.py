from fastapi import Depends, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.db.session import get_db
from app.security.jwt import decode_token
from app.security.permissions import PermissionEngine
from app.core.exceptions import AuthenticationError
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)

async def get_current_user(
    request: Request,
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> User:
    if not token:
        # Check Authorization header if oauth2_scheme returned None
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
        else:
            raise AuthenticationError(message="Authentication token missing.")

    payload = decode_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise AuthenticationError(message="Invalid token claims.")

    result = await db.execute(
        select(User)
        .options(
            selectinload(User.patient_profile),
            selectinload(User.doctor_profile),
            selectinload(User.radiologist_profile),
            selectinload(User.lab_technician_profile)
        )
        .where(User.id == user_id, User.is_active == True)
    )
    user = result.scalar_one_or_none()
    if not user:
        raise AuthenticationError(message="User account not found or deactivated.")

    return user


def require_roles(*allowed_roles: str):
    """FastAPI dependency enforcing specific user roles."""
    async def role_checker(current_user: User = Depends(get_current_user)):
        PermissionEngine.verify_role_allowed(current_user.role, list(allowed_roles))
        return current_user
    return role_checker
