from typing import Optional, List
from pydantic import BaseModel

class NearbySearchRequest(BaseModel):
    latitude: float
    longitude: float
    radius_km: Optional[int] = 50
    specialty: Optional[str] = None
    type: Optional[str] = None  # HOSPITAL, CLINIC, DIAGNOSTIC_CENTER

class ProviderResponse(BaseModel):
    id: str
    name: str
    type: str
    address: str
    city: Optional[str] = None
    state: Optional[str] = None
    phone: Optional[str] = None
    distance_km: float
    rating: float
    specialties: List[str]
    latitude: float
    longitude: float
    source: str
