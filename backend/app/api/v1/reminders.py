from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/reminders", tags=["Reminders"])

from sqlalchemy import select
from app.models.scheduling import Reminder

@router.get("/me")
async def get_my_reminders(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Reminder).where(Reminder.patient_id == (current_user.patient_profile.id if current_user.patient_profile else current_user.id)))
    return list(res.scalars().all())
