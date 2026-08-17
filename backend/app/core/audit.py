import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.logging import logger

async def log_audit_event(
    db: AsyncSession,
    event_type: str,
    user_id: Optional[str] = None,
    resource_type: Optional[str] = None,
    resource_id: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None
):
    """
    Persist append-only audit record into database and log structured info.
    """
    from app.models.communication import AuditLog
    audit_entry = AuditLog(
        id=str(uuid.uuid4()),
        user_id=user_id,
        event_type=event_type,
        resource_type=resource_type,
        resource_id=resource_id,
        ip_address=ip_address,
        user_agent=user_agent,
        metadata_json=metadata or {},
        occurred_at=datetime.now(timezone.utc)
    )
    db.add(audit_entry)
    try:
        await db.commit()
    except Exception as e:
        logger.error(f"Failed to record audit log: {e}")
        await db.rollback()
