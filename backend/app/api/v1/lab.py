from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import require_roles
from app.models.user import User

router = APIRouter(prefix="/lab", tags=["Lab Technician"])

from sqlalchemy import select
from app.models.mri import ScanOrder

@router.get("/scan-orders")
async def get_lab_scan_orders(current_user: User = Depends(require_roles("LAB_TECHNICIAN", "DOCTOR")), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(ScanOrder))
    return list(res.scalars().all())
