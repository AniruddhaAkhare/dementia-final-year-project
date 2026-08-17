from fastapi import APIRouter
from app.services.map_service import MapIntegrationService

router = APIRouter(prefix="/maps", tags=["Map Integration"])

@router.get("/geocode")
async def geocode(address: str):
    return await MapIntegrationService.geocode_address(address)

@router.get("/reverse-geocode")
async def reverse_geocode(latitude: float, longitude: float):
    return await MapIntegrationService.reverse_geocode(latitude, longitude)

@router.get("/directions")
async def directions(orig_lat: float, orig_lon: float, dest_lat: float, dest_lon: float):
    return await MapIntegrationService.get_directions(orig_lat, orig_lon, dest_lat, dest_lon)
