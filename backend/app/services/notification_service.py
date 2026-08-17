import uuid
from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.communication import Notification
from app.integrations.notifications.base import NotificationProvider

class NotificationService:
    @staticmethod
    async def create_notification(
        user_id: str,
        title: str,
        body: str,
        category: str = "SYSTEM",
        priority: str = "NORMAL",
        related_entity_type: str = None,
        related_entity_id: str = None,
        db: AsyncSession = None
    ) -> Notification:
        notif = Notification(
            id=str(uuid.uuid4()),
            user_id=user_id,
            category=category,
            title=title,
            body=body,
            priority=priority,
            related_entity_type=related_entity_type,
            related_entity_id=related_entity_id
        )
        if db:
            db.add(notif)
            await db.commit()
            await db.refresh(notif)

        # Dispatch via Notification Provider
        NotificationProvider.send_push(token=user_id, title=title, body=body)
        return notif

    @staticmethod
    async def get_user_notifications(user_id: str, db: AsyncSession) -> List[Notification]:
        res = await db.execute(select(Notification).where(Notification.user_id == user_id).order_by(Notification.created_at.desc()))
        return list(res.scalars().all())
