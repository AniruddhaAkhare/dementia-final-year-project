from fastapi import APIRouter, Depends
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.services.discovery_service import DiscoveryService

router = APIRouter(prefix="/providers", tags=["Doctor & Hospital Discovery"])

@router.get("/nearby")
async def find_nearby_providers(
    latitude: float,
    longitude: float,
    radius_km: int = 50,
    specialty: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    return await DiscoveryService.find_nearby_providers(latitude, longitude, radius_km, specialty, db)
