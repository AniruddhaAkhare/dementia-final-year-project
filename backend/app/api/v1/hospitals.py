from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.services.discovery_service import DiscoveryService

router = APIRouter(prefix="/hospitals", tags=["Hospitals"])

@router.get("")
async def list_hospitals(db: AsyncSession = Depends(get_db)):
    return await DiscoveryService.find_nearby_providers(19.0760, 72.8777, 50, None, db)
