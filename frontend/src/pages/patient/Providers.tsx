import React, { useState, useEffect, useRef } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader, Card, StatCard, LoadingState, Badge } from '@/components/ui';
import { discoveryApi } from '@/api/appointments';
import apiClient from '@/api/client';
import type { Provider } from '@/types';
import { MapPin, Phone, Globe, Clock, Navigation, Search, Locate, Hospital as HospitalIcon, Building2, Stethoscope, AlertCircle, Compass } from 'lucide-react';
import { toast } from '@/store/toast';
import L from 'leaflet';

export default function PatientProviders() {
  // Default center: Times Square New York (or user location when fetched)
  const [center, setCenter] = useState<{ lat: number; lon: number }>({ lat: 40.7580, lon: -73.9855 });
  const [userAddress, setUserAddress] = useState<string>('Times Square, New York, NY');
  const [searchAddress, setSearchAddress] = useState<string>('');
  const [radiusKm, setRadiusKm] = useState<number>(25);

  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [activeRoute, setActiveRoute] = useState<{
    distance_km: number;
    duration_minutes: number;
    geometry: [number, number][];
  } | null>(null);
  const [routeLoading, setRouteLoading] = useState<boolean>(false);

  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);
  const markersLayer = useRef<L.LayerGroup | null>(null);
  const routePolyline = useRef<L.Polyline | null>(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapRef.current) return;
    if (leafletMap.current) return; // already initialized

    const map = L.map(mapRef.current).setView([center.lat, center.lon], 12);
    leafletMap.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    markersLayer.current = L.layerGroup().addTo(map);

    return () => {
      if (leafletMap.current) {
        leafletMap.current.remove();
        leafletMap.current = null;
      }
    };
  }, []);

  // Fetch Providers when center or radius changes
  useEffect(() => {
    loadProviders(center.lat, center.lon, radiusKm);
  }, [center, radiusKm]);

  // Update Map view & markers when providers or center change
  useEffect(() => {
    if (!leafletMap.current || !markersLayer.current) return;

    leafletMap.current.setView([center.lat, center.lon], 12);
    markersLayer.current.clearLayers();

    // User location marker
    const userIcon = L.divIcon({
      className: 'custom-user-marker',
      html: `<div style="background-color: #1B4FD8; width: 18px; height: 18px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px rgba(27,79,216,0.6);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    L.marker([center.lat, center.lon], { icon: userIcon })
      .bindPopup(`<div style="font-family: Inter, sans-serif; font-size: 13px;"><b>Your Location</b><br/>${userAddress}</div>`)
      .addTo(markersLayer.current);

    // Facility markers
    providers.forEach((p) => {
      if (!p.latitude || !p.longitude) return;

      const markerColor = p.type === 'hospital' ? '#DC2626' : p.type === 'diagnostic_center' ? '#9333EA' : '#059669';
      const facilityIcon = L.divIcon({
        className: 'custom-facility-marker',
        html: `<div style="background-color: ${markerColor}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });

      const popupContent = `
        <div style="font-family: Inter, sans-serif; font-size: 12px; max-width: 220px;">
          <div style="font-weight: 700; color: #0F172A; font-size: 13px; margin-bottom: 2px;">${p.name}</div>
          <div style="color: #475569; margin-bottom: 4px;">${p.address || 'Address not listed'}</div>
          <div style="font-weight: 600; color: #1B4FD8; margin-bottom: 4px;">${p.distance_km} km away</div>
          ${p.phone ? `<div style="color: #475569;">📞 ${p.phone}</div>` : ''}
          <div style="color: #94A3B8; font-size: 10px; margin-top: 4px;">Source: ${p.source || 'OpenStreetMap'}</div>
        </div>
      `;

      const m = L.marker([p.latitude, p.longitude], { icon: facilityIcon })
        .bindPopup(popupContent)
        .addTo(markersLayer.current!);

      m.on('click', () => {
        setSelectedProvider(p);
      });
    });
  }, [providers, center, userAddress]);

  // Draw polyline route when activeRoute changes
  useEffect(() => {
    if (!leafletMap.current) return;
    if (routePolyline.current) {
      routePolyline.current.remove();
      routePolyline.current = null;
    }

    if (activeRoute && activeRoute.geometry.length > 0) {
      routePolyline.current = L.polyline(activeRoute.geometry, {
        color: '#1B4FD8',
        weight: 5,
        opacity: 0.8,
        dashArray: '8, 8',
      }).addTo(leafletMap.current);

      leafletMap.current.fitBounds(routePolyline.current.getBounds(), { padding: [40, 40] });
    }
  }, [activeRoute]);

  const loadProviders = async (lat: number, lon: number, radius: number) => {
    setLoading(true);
    setActiveRoute(null);
    try {
      const res = await apiClient.get('/providers/nearby', {
        params: { latitude: lat, longitude: lon, radius_km: radius },
      });
      setProviders(res.data);
    } catch {
      toast.error('Failed to load healthcare providers');
    } finally {
      setLoading(false);
    }
  };

  const handleGeocodeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchAddress.trim()) return;

    try {
      const res = await apiClient.get('/maps/geocode', { params: { address: searchAddress } });
      const data = res.data;
      if (data.latitude && data.longitude) {
        setCenter({ lat: data.latitude, lon: data.longitude });
        setUserAddress(data.formatted_address || searchAddress);
        toast.success(`Location updated to ${data.formatted_address.split(',')[0]}`);
      } else {
        toast.error('Could not resolve location address');
      }
    } catch {
      toast.error('Geocoding search failed');
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setCenter({ lat, lon });

        try {
          const revRes = await apiClient.get('/maps/reverse-geocode', { params: { latitude: lat, longitude: lon } });
          setUserAddress(revRes.data.address || `Lat ${lat.toFixed(4)}, Lon ${lon.toFixed(4)}`);
        } catch {
          setUserAddress(`Lat ${lat.toFixed(4)}, Lon ${lon.toFixed(4)}`);
        }

        toast.success('Updated location to your current GPS position');
      },
      () => toast.error('Unable to retrieve your location')
    );
  };

  const handleGetRoute = async (provider: Provider) => {
    if (!provider.latitude || !provider.longitude) return;
    setSelectedProvider(provider);
    setRouteLoading(true);

    try {
      const res = await apiClient.get('/maps/directions', {
        params: {
          orig_lat: center.lat,
          orig_lon: center.lon,
          dest_lat: provider.latitude,
          dest_lon: provider.longitude,
        },
      });

      const routeData = res.data;
      setActiveRoute({
        distance_km: routeData.distance_km,
        duration_minutes: routeData.duration_minutes,
        geometry: routeData.route_geometry || [],
      });
      toast.success(`Driving route to ${provider.name}: ${routeData.distance_km} km (${routeData.duration_minutes} mins)`);
    } catch {
      toast.error('Could not calculate driving directions');
    } finally {
      setRouteLoading(false);
    }
  };

  return (
    <AppShell title="Real Healthcare Discovery">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="OpenStreetMap Healthcare & Memory Care Discovery"
          subtitle="Find verified nearby hospitals, clinics, and diagnostic centers using OpenStreetMap Overpass & OSRM routing"
        />

        {/* Location Controls & Search Bar */}
        <div className="card p-4 space-y-4">
          <form onSubmit={handleGeocodeSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                value={searchAddress}
                onChange={(e) => setSearchAddress(e.target.value)}
                placeholder="Search city, zip code or address (e.g. London, Chicago, Mumbai, New York)..."
                className="input pl-10"
              />
            </div>
            <button type="submit" className="btn-primary shrink-0">
              <Search size={16} /> Search Address
            </button>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="btn-secondary shrink-0"
              title="Use Current GPS Coordinates"
            >
              <Locate size={16} /> My GPS Location
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-text-muted pt-2 border-t border-border">
            <div className="flex items-center gap-2">
              <Compass size={14} className="text-primary" />
              <span>Current Search Origin: <strong className="text-text-primary">{userAddress}</strong></span>
            </div>

            <div className="flex items-center gap-2">
              <span>Radius:</span>
              {[5, 10, 25, 50, 100].map((r) => (
                <button
                  key={r}
                  onClick={() => setRadiusKm(r)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                    radiusKm === r ? 'bg-primary text-white font-bold' : 'bg-bg-muted hover:bg-bg-subtle text-text-secondary'
                  }`}
                >
                  {r} km
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Route Banner */}
        {activeRoute && selectedProvider && (
          <div className="card p-4 bg-primary-50 border-primary-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
                <Navigation size={20} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-text-primary">Driving Route to {selectedProvider.name}</h4>
                <div className="text-xs text-text-secondary mt-0.5">
                  Distance: <strong className="text-primary">{activeRoute.distance_km} km</strong> · Estimated Duration: <strong className="text-primary">{activeRoute.duration_minutes} mins</strong> (via OSRM)
                </div>
              </div>
            </div>
            <button onClick={() => setActiveRoute(null)} className="btn-ghost text-xs text-text-muted">
              Clear Route
            </button>
          </div>
        )}

        {/* Main Split View: Leaflet Map + Discovered Provider Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map Viewport */}
          <div className="lg:col-span-2 space-y-2">
            <div className="card p-2 bg-dark-900 border-dark-700 h-[480px] relative overflow-hidden rounded-xl">
              <div ref={mapRef} className="w-full h-full rounded-lg z-10" />
            </div>
            <div className="flex items-center justify-between text-[11px] text-text-muted px-1">
              <span>Map tiles &copy; <a href="https://www.openstreetmap.org" target="_blank" rel="noreferrer" className="underline">OpenStreetMap</a> contributors</span>
              <span>Provider Data: Real OpenStreetMap Overpass API</span>
            </div>
          </div>

          {/* Provider List Sidebar */}
          <div className="space-y-4 max-h-[520px] overflow-y-auto no-scrollbar pr-1">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-text-primary">
                Discovered Facilities ({providers.length})
              </h3>
              <span className="text-xs text-text-muted">Within {radiusKm} km</span>
            </div>

            {loading ? (
              <LoadingState text="Querying OpenStreetMap Overpass API..." />
            ) : providers.length === 0 ? (
              <Card className="p-6 text-center text-text-muted text-xs space-y-2">
                <AlertCircle size={24} className="mx-auto text-text-muted" />
                <p>No healthcare facilities found within {radiusKm} km of your search origin.</p>
                <p>Try expanding the search radius or searching a different city.</p>
              </Card>
            ) : (
              providers.map((p) => (
                <Card
                  key={p.id}
                  className={`p-4 transition-all hover:border-primary cursor-pointer ${
                    selectedProvider?.id === p.id ? 'border-primary shadow-md bg-primary-50/20' : ''
                  }`}
                  onClick={() => setSelectedProvider(p)}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className={`badge ${p.type === 'hospital' ? 'badge-red' : p.type === 'diagnostic_center' ? 'badge-blue' : 'badge-green'}`}>
                      {p.type.replace('_', ' ').toUpperCase()}
                    </span>
                    <span className="text-xs font-mono font-bold text-primary shrink-0">
                      {p.distance_km} km
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-text-primary mb-1 leading-snug">{p.name}</h4>

                  <div className="space-y-1 text-xs text-text-muted mb-3">
                    <div className="flex items-start gap-1.5">
                      <MapPin size={13} className="shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{p.address || 'Address not listed in OSM'}</span>
                    </div>

                    {p.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone size={13} className="shrink-0" />
                        <span>{p.phone}</span>
                      </div>
                    )}

                    {p.website && (
                      <div className="flex items-center gap-1.5">
                        <Globe size={13} className="shrink-0 text-primary" />
                        <a href={p.website} target="_blank" rel="noreferrer" className="text-primary hover:underline truncate">
                          {p.website}
                        </a>
                      </div>
                    )}

                    {p.opening_hours && (
                      <div className="flex items-center gap-1.5 text-text-secondary">
                        <Clock size={13} className="shrink-0 text-amber-600" />
                        <span>{p.opening_hours}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border text-[11px]">
                    <span className="text-text-muted">{p.source || 'OpenStreetMap'}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleGetRoute(p);
                      }}
                      disabled={routeLoading && selectedProvider?.id === p.id}
                      className="btn-primary text-[11px] py-1 px-2.5"
                    >
                      <Navigation size={11} /> {routeLoading && selectedProvider?.id === p.id ? 'Calculating...' : 'Get Directions'}
                    </button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
