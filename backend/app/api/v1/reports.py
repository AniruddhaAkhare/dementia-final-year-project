from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.security.dependencies import get_current_user
from app.models.user import User
from app.schemas.report import ReportCreateRequest, ReportUpdateRequest
from app.services.report_service import ReportService

router = APIRouter(prefix="/reports", tags=["Clinical Reports"])

from typing import Optional

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_report(req: ReportCreateRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await ReportService.create_draft_report(req.patient_id, req.study_id, req.prediction_id, current_user.id, db)

@router.get("")
async def list_reports(patient_id: Optional[str] = None, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await ReportService.list_reports(patient_id, db)

@router.get("/{report_id}")
async def get_report(report_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await ReportService.get_report(report_id, db)

