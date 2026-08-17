import httpx
import math
from typing import Dict, Any, List, Optional
from app.config import settings
from app.core.logging import logger
from app.integrations.maps.base import MapService

class MapIntegrationService:
    @staticmethod
    async def geocode_address(address: str) -> Dict[str, Any]:
        """Geocode an address to latitude and longitude using Nominatim OpenStreetMap API."""
        if not address or not address.strip():
            return {
                "address": address,
                "latitude": None,
                "longitude": None,
                "formatted_address": ""
            }

        url = f"{settings.NOMINATIM_URL.rstrip('/')}/search"
        headers = {"User-Agent": settings.MAPS_USER_AGENT}
        params = {
            "q": address,
            "format": "json",
            "limit": 1,
            "addressdetails": 1
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.get(url, params=params, headers=headers)
                res.raise_for_status()
                data = res.json()
                if data and len(data) > 0:
                    item = data[0]
                    return {
                        "address": address,
                        "latitude": float(item["lat"]),
                        "longitude": float(item["lon"]),
                        "formatted_address": item.get("display_name", address)
                    }
        except Exception as e:
            logger.warning(f"Nominatim geocode failed for address '{address}': {e}")

        # Graceful fallback if query unresolvable or network unavailable
        return {
            "address": address,
            "latitude": None,
            "longitude": None,
            "formatted_address": address,
            "error": "Location could not be geocoded"
        }

    @staticmethod
    async def reverse_geocode(lat: float, lon: float) -> Dict[str, Any]:
        """Reverse geocode latitude and longitude to address using Nominatim OpenStreetMap API."""
        url = f"{settings.NOMINATIM_URL.rstrip('/')}/reverse"
        headers = {"User-Agent": settings.MAPS_USER_AGENT}
        params = {
            "lat": lat,
            "lon": lon,
            "format": "json",
            "zoom": 18,
            "addressdetails": 1
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.get(url, params=params, headers=headers)
                res.raise_for_status()
                data = res.json()
                if data:
                    display_name = data.get("display_name") or f"Lat {lat:.4f}, Lon {lon:.4f}"
                    return {
                        "latitude": lat,
                        "longitude": lon,
                        "address": display_name
                    }
        except Exception as e:
            logger.warning(f"Nominatim reverse geocode failed for ({lat}, {lon}): {e}")

        return {
            "latitude": lat,
            "longitude": lon,
            "address": f"Lat {lat:.4f}, Lon {lon:.4f}"
        }

    @staticmethod
    async def get_directions(orig_lat: float, orig_lon: float, dest_lat: float, dest_lon: float) -> Dict[str, Any]:
        """Get driving directions, real road distance, duration, and GeoJSON route geometry from OSRM API."""
        url = f"{settings.OSRM_URL.rstrip('/')}/route/v1/driving/{orig_lon},{orig_lat};{dest_lon},{dest_lat}"
        headers = {"User-Agent": settings.MAPS_USER_AGENT}
        params = {
            "overview": "full",
            "geometries": "geojson"
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.get(url, params=params, headers=headers)
                res.raise_for_status()
                data = res.json()
                routes = data.get("routes", [])
                if routes and len(routes) > 0:
                    route = routes[0]
                    dist_km = round(route.get("distance", 0) / 1000.0, 2)
                    duration_min = round(route.get("duration", 0) / 60.0, 1)
                    lonlat_coords = route.get("geometry", {}).get("coordinates", [])
                    # OSRM returns GeoJSON coordinates as [longitude, latitude] -> convert to [latitude, longitude] for maps
                    route_geometry = [[pt[1], pt[0]] for pt in lonlat_coords]

                    return {
                        "origin": [orig_lat, orig_lon],
                        "destination": [dest_lat, dest_lon],
                        "distance_km": dist_km,
                        "duration_minutes": duration_min,
                        "route_geometry": route_geometry
                    }
        except Exception as e:
            logger.warning(f"OSRM routing failed between ({orig_lat},{orig_lon}) and ({dest_lat},{dest_lon}): {e}")

        # Haversine fallback geometry
        straight_dist = MapService.calculate_haversine_distance(orig_lat, orig_lon, dest_lat, dest_lon)
        est_duration = round((straight_dist / 40.0) * 60.0, 1)
        return {
            "origin": [orig_lat, orig_lon],
            "destination": [dest_lat, dest_lon],
            "distance_km": straight_dist,
            "duration_minutes": est_duration,
            "route_geometry": [
                [orig_lat, orig_lon],
                [dest_lat, dest_lon]
            ]
        }
