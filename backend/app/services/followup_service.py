import uuid
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.scheduling import FollowUp, Reminder
from app.schemas.appointment import FollowUpCreate

class FollowUpService:
    @staticmethod
    async def create_followup(req: FollowUpCreate, doctor_id: Optional[str], db: AsyncSession) -> FollowUp:
        item = FollowUp(
            id=str(uuid.uuid4()),
            patient_id=req.patient_id,
            doctor_id=doctor_id,
            follow_up_type=req.follow_up_type,
            recommended_date=req.recommended_date,
            interval_description=req.interval_description,
            status="PENDING"
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return item

    @staticmethod
    async def get_patient_followups(patient_id: str, db: AsyncSession) -> List[FollowUp]:
        res = await db.execute(select(FollowUp).where(FollowUp.patient_id == patient_id))
        return list(res.scalars().all())
