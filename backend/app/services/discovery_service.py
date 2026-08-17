import httpx
import uuid
from typing import List, Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.scheduling import Hospital
from app.integrations.maps.base import MapService
from app.config import settings
from app.core.logging import logger

OVERPASS_ENDPOINTS = [
    settings.OVERPASS_URL,
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.nchc.org.tw/api/interpreter",
]

class DiscoveryService:
    @staticmethod
    async def find_nearby_providers(
        latitude: float,
        longitude: float,
        radius_km: int,
        specialty: Optional[str],
        db: AsyncSession
    ) -> List[Dict[str, Any]]:
        """
        Discover real nearby hospitals, clinics, diagnostic centers, and memory care facilities
        using OpenStreetMap Overpass API and platform database records.
        """
        effective_radius_km = min(radius_km, settings.DISCOVERY_RADIUS_KM_MAX)
        results: List[Dict[str, Any]] = []

        # 1. Fetch DB registered hospitals first if available
        try:
            res = await db.execute(select(Hospital))
            db_hospitals = list(res.scalars().all())
            for h in db_hospitals:
                dist = MapService.calculate_haversine_distance(latitude, longitude, h.latitude, h.longitude)
                if dist <= effective_radius_km:
                    if specialty and specialty.lower() not in [s.lower() for s in (h.specialties_json or [])]:
                        continue
                    results.append({
                        "id": h.id,
                        "name": h.name,
                        "type": h.type.lower() if h.type else "hospital",
                        "address": h.address,
                        "city": h.city,
                        "state": h.state,
                        "phone": h.phone,
                        "website": None,
                        "opening_hours": None,
                        "distance_km": dist,
                        "rating": h.rating,
                        "specialties": h.specialties_json or ["Neurology", "Memory Care"],
                        "latitude": h.latitude,
                        "longitude": h.longitude,
                        "source": h.source or "Platform Registered Provider",
                        "osm_id": None
                    })
        except Exception as e:
            logger.warning(f"Error querying database hospitals: {e}")

        # 2. Query OpenStreetMap Overpass API for real healthcare facilities
        if settings.MAPS_PROVIDER == "osm":
            try:
                osm_providers = await DiscoveryService._query_overpass_api(
                    latitude, longitude, effective_radius_km, specialty
                )
                existing_names = {r["name"].lower() for r in results if r.get("name")}
                for provider in osm_providers:
                    if provider["name"].lower() not in existing_names:
                        results.append(provider)
            except Exception as e:
                logger.error(f"Overpass API healthcare discovery failed: {e}")

        results.sort(key=lambda x: x["distance_km"])
        return results

    @staticmethod
    async def _query_overpass_api(
        latitude: float,
        longitude: float,
        radius_km: int,
        specialty: Optional[str]
    ) -> List[Dict[str, Any]]:
        radius_meters = int(radius_km * 1000)

        # Optimized Overpass QL query capped at 40 max elements for fast response
        overpass_query = f"""
        [out:json][timeout:15];
        (
          node["amenity"~"hospital|clinic|doctors"](around:{radius_meters},{latitude},{longitude});
          way["amenity"~"hospital|clinic"](around:{radius_meters},{latitude},{longitude});
        );
        out center 40;
        """

        headers = {"User-Agent": settings.MAPS_USER_AGENT}
        data = {"data": overpass_query}

        raw_data = None
        # Try primary endpoint, then mirrors if 504/timeout
        for endpoint in OVERPASS_ENDPOINTS:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    res = await client.post(endpoint, data=data, headers=headers)
                    if res.status_code == 200:
                        raw_data = res.json()
                        break
            except Exception as req_err:
                logger.warning(f"Overpass query to {endpoint} failed: {req_err}")

        if not raw_data:
            return []

        elements = raw_data.get("elements", [])
        providers = []

        for el in elements:
            tags = el.get("tags", {})
            name = tags.get("name") or tags.get("name:en")
            amenity = tags.get("amenity") or tags.get("healthcare") or "clinic"

            if not name:
                name = f"Healthcare Center ({amenity.replace('_', ' ').title()})"

            # Location coordinates
            if el.get("type") == "node":
                lat = el.get("lat")
                lon = el.get("lon")
            else:
                center = el.get("center", {})
                lat = center.get("lat")
                lon = center.get("lon")

            if lat is None or lon is None:
                continue

            dist_km = MapService.calculate_haversine_distance(latitude, longitude, float(lat), float(lon))

            # Address formatting
            addr_parts = []
            if tags.get("addr:housenumber"):
                addr_parts.append(tags.get("addr:housenumber"))
            if tags.get("addr:street"):
                addr_parts.append(tags.get("addr:street"))
            if tags.get("addr:suburb"):
                addr_parts.append(tags.get("addr:suburb"))
            if tags.get("addr:city"):
                addr_parts.append(tags.get("addr:city"))

            full_address = ", ".join(addr_parts) if addr_parts else tags.get("addr:full")

            phone = tags.get("phone") or tags.get("contact:phone") or None
            website = tags.get("website") or tags.get("contact:website") or None
            opening_hours = tags.get("opening_hours") or None

            if specialty:
                spec_lower = specialty.lower()
                tag_spec = (tags.get("healthcare:speciality") or tags.get("description") or "").lower()
                if spec_lower not in tag_spec and spec_lower not in amenity.lower() and spec_lower not in name.lower():
                    continue

            facility_type = "hospital"
            if "clinic" in amenity.lower() or "doctor" in amenity.lower():
                facility_type = "clinic"
            elif "diagnostic" in amenity.lower() or "imaging" in name.lower():
                facility_type = "diagnostic_center"

            providers.append({
                "id": f"osm-{el.get('type')}-{el.get('id')}",
                "name": name,
                "type": facility_type,
                "address": full_address,
                "city": tags.get("addr:city"),
                "state": tags.get("addr:state"),
                "phone": phone,
                "website": website,
                "opening_hours": opening_hours,
                "distance_km": dist_km,
                "rating": None,  # Real data: null when not available
                "specialties": [tags.get("healthcare:speciality") or amenity.replace("_", " ").title()],
                "latitude": float(lat),
                "longitude": float(lon),
                "source": "OpenStreetMap Overpass API",
                "osm_id": f"{el.get('type')}/{el.get('id')}"
            })

        return providers
