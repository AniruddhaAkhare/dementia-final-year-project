import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader, Card, LoadingState } from '@/components/ui';
import apiClient from '@/api/client';
import type { Provider } from '@/types';
import {
  MapPin, Phone, Globe, Clock, Navigation, Search, Locate,
  Hospital as HospitalIcon, Building2, Stethoscope, AlertCircle,
  Compass, ExternalLink, Calendar, Star, CheckCircle2
} from 'lucide-react';
import { toast } from '@/store/toast';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface PresetLocation {
  label: string;
  lat: number;
  lon: number;
  address: string;
}

const PRESET_LOCATIONS: PresetLocation[] = [
  { label: 'Nagpur', lat: 21.1498, lon: 79.0820, address: 'Nagpur, Maharashtra, India' },
  { label: 'New York', lat: 40.7580, lon: -73.9855, address: 'Times Square, New York, NY, USA' },
  { label: 'Mumbai', lat: 19.0760, lon: 72.8777, address: 'Mumbai, Maharashtra, India' },
  { label: 'Bengaluru', lat: 12.9716, lon: 77.5946, address: 'Bengaluru, Karnataka, India' },
  { label: 'London', lat: 51.5074, lon: -0.1278, address: 'London, United Kingdom' },
  { label: 'Chicago', lat: 41.8781, lon: -87.6298, address: 'Chicago, IL, USA' },
];

export default function PatientProviders() {
  const navigate = useNavigate();

  // Default center: Nagpur or user's preference
  const [center, setCenter] = useState<{ lat: number; lon: number }>({ lat: 21.1498, lon: 79.0820 });
  const [userAddress, setUserAddress] = useState<string>('Nagpur, Maharashtra, India');
  const [searchAddress, setSearchAddress] = useState<string>('');
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [selectedType, setSelectedType] = useState<string>('ALL');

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
  const markersMap = useRef<Map<string, L.Marker>>(new Map());
  const routePolyline = useRef<L.Polyline | null>(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapRef.current) return;
    if (leafletMap.current) return; // already initialized

    const map = L.map(mapRef.current, {
      center: [center.lat, center.lon],
      zoom: 12,
      zoomControl: true,
    });
    leafletMap.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    markersLayer.current = L.layerGroup().addTo(map);

    // Invalidate size once rendered in DOM
    const resizeTimer = setTimeout(() => {
      if (leafletMap.current) {
        leafletMap.current.invalidateSize();
      }
    }, 200);

    const handleWindowResize = () => {
      if (leafletMap.current) {
        leafletMap.current.invalidateSize();
      }
    };
    window.addEventListener('resize', handleWindowResize);

    return () => {
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleWindowResize);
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
    markersMap.current.clear();

    // User location marker
    const userIcon = L.divIcon({
      className: 'custom-user-marker',
      html: `
        <div style="position: relative; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; width: 22px; height: 22px; border-radius: 50%; background-color: rgba(27,79,216,0.3); animation: pulse 2s infinite;"></div>
          <div style="width: 14px; height: 14px; border-radius: 50%; background-color: #1B4FD8; border: 2.5px solid #FFFFFF; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>
        </div>
      `,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

    L.marker([center.lat, center.lon], { icon: userIcon })
      .bindPopup(`
        <div style="font-family: Inter, sans-serif; font-size: 13px; line-height: 1.4;">
          <strong style="color: #1B4FD8; display: block; margin-bottom: 2px;">Your Search Origin</strong>
          <span style="color: #475569;">${userAddress}</span>
        </div>
      `)
      .addTo(markersLayer.current);

    // Facility markers
    filteredProviders.forEach((p) => {
      if (!p.latitude || !p.longitude) return;

      const markerColor =
        p.type === 'hospital' ? '#DC2626' : p.type === 'diagnostic_center' ? '#9333EA' : '#059669';

      const facilityIcon = L.divIcon({
        className: 'custom-facility-marker',
        html: `
          <div style="background-color: ${markerColor}; width: 16px; height: 16px; border-radius: 50%; border: 2.5px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.35); cursor: pointer; transition: transform 0.2s;"></div>
        `,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      const popupContent = `
        <div style="font-family: Inter, sans-serif; font-size: 12px; max-width: 240px; padding: 2px;">
          <div style="font-weight: 700; color: #0F172A; font-size: 13px; margin-bottom: 4px; line-height: 1.3;">${p.name}</div>
          <div style="display: inline-block; background-color: ${markerColor}15; color: ${markerColor}; font-weight: 700; font-size: 10px; padding: 2px 6px; border-radius: 4px; margin-bottom: 6px;">
            ${p.type.replace('_', ' ').toUpperCase()}
          </div>
          <div style="color: #475569; margin-bottom: 4px; font-size: 11px;">📍 ${p.address || 'Address listed'}</div>
          <div style="font-weight: 600; color: #1B4FD8; margin-bottom: 4px;">🚗 ${p.distance_km} km from origin</div>
          ${p.phone ? `<div style="color: #475569; margin-bottom: 3px;">📞 <a href="tel:${p.phone}" style="color: #1B4FD8; text-decoration: underline;">${p.phone}</a></div>` : ''}
          ${p.rating ? `<div style="color: #D97706; font-size: 11px; margin-bottom: 4px;">★ ${p.rating} / 5.0 Rating</div>` : ''}
          <div style="color: #94A3B8; font-size: 10px; margin-top: 6px; border-top: 1px solid #E2E8F0; padding-top: 4px;">Verified: ${p.source || 'OpenStreetMap Network'}</div>
        </div>
      `;

      const m = L.marker([p.latitude, p.longitude], { icon: facilityIcon })
        .bindPopup(popupContent)
        .addTo(markersLayer.current!);

      m.on('click', () => {
        setSelectedProvider(p);
      });

      markersMap.current.set(p.id, m);
    });

    // Make sure map container size is accurate
    if (leafletMap.current) {
      leafletMap.current.invalidateSize();
    }
  }, [providers, center, userAddress, selectedType]);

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
        opacity: 0.85,
        dashArray: '8, 8',
      }).addTo(leafletMap.current);

      leafletMap.current.fitBounds(routePolyline.current.getBounds(), { padding: [50, 50] });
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
      if (res.data && res.data.length > 0) {
        setSelectedProvider(res.data[0]);
      }
    } catch {
      toast.error('Failed to load healthcare providers');
    } finally {
      setLoading(false);
      setTimeout(() => {
        if (leafletMap.current) {
          leafletMap.current.invalidateSize();
        }
      }, 150);
    }
  };

  const handleSelectPreset = (preset: PresetLocation) => {
    setCenter({ lat: preset.lat, lon: preset.lon });
    setUserAddress(preset.address);
    setSearchAddress(preset.label);
    toast.success(`Centered map to ${preset.label}`);
    if (leafletMap.current) {
      leafletMap.current.flyTo([preset.lat, preset.lon], 12, { duration: 1 });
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
        if (leafletMap.current) {
          leafletMap.current.flyTo([data.latitude, data.longitude], 12, { duration: 1 });
        }
      } else {
        toast.error('Could not resolve location address. Please try another city.');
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
        if (leafletMap.current) {
          leafletMap.current.flyTo([lat, lon], 13, { duration: 1 });
        }
      },
      () => toast.error('Unable to retrieve your location')
    );
  };

  const handleFocusProvider = (provider: Provider) => {
    setSelectedProvider(provider);
    if (!leafletMap.current || !provider.latitude || !provider.longitude) return;

    leafletMap.current.flyTo([provider.latitude, provider.longitude], 14, { duration: 0.8 });
    const marker = markersMap.current.get(provider.id);
    if (marker) {
      marker.openPopup();
    }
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
      toast.success(`Driving route: ${routeData.distance_km} km (~${routeData.duration_minutes} mins)`);
    } catch {
      toast.error('Could not calculate driving directions');
    } finally {
      setRouteLoading(false);
    }
  };

  // Filter providers by selected type
  const filteredProviders = useMemo(() => {
    if (selectedType === 'ALL') return providers;
    if (selectedType === 'HOSPITAL') return providers.filter((p) => p.type === 'hospital');
    if (selectedType === 'CLINIC') return providers.filter((p) => p.type === 'clinic');
    if (selectedType === 'DIAGNOSTIC') return providers.filter((p) => p.type === 'diagnostic_center');
    return providers;
  }, [providers, selectedType]);

  return (
    <AppShell title="Real Healthcare Discovery">
      <div className="max-w-7xl mx-auto space-y-6">
        <SectionHeader
          title="Clinical Healthcare & Memory Care Discovery"
          subtitle="Explore verified memory clinics, neurology centers, and diagnostic facilities with interactive GPS routing & OpenStreetMap integration"
        />

        {/* Location Search Bar & Quick Location Presets */}
        <div className="card p-5 space-y-4">
          <form onSubmit={handleGeocodeSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                value={searchAddress}
                onChange={(e) => setSearchAddress(e.target.value)}
                placeholder="Search city, address, or postal code (e.g. Nagpur, New York, London, Mumbai)..."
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

          {/* Quick Preset Location Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border text-xs">
            <span className="text-text-muted font-medium mr-1 flex items-center gap-1">
              <MapPin size={13} className="text-primary" /> Popular Centers:
            </span>
            {PRESET_LOCATIONS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className="px-2.5 py-1 rounded-full text-xs font-medium bg-bg-muted hover:bg-primary-50 hover:text-primary transition-all border border-border/60"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Current Search Origin & Radius Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-text-muted pt-2 border-t border-border">
            <div className="flex items-center gap-2">
              <Compass size={14} className="text-primary" />
              <span>Current Search Origin: <strong className="text-text-primary">{userAddress}</strong></span>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-medium">Radius:</span>
              {[5, 10, 25, 50, 100].map((r) => (
                <button
                  key={r}
                  onClick={() => setRadiusKm(r)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                    radiusKm === r ? 'bg-primary text-white font-bold shadow-sm' : 'bg-bg-muted hover:bg-bg-subtle text-text-secondary'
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
          <div className="card p-4 bg-primary-50/70 border border-primary-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl animate-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-md">
                <Navigation size={20} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-text-primary">
                  Driving Route to {selectedProvider.name}
                </h4>
                <div className="text-xs text-text-secondary mt-0.5">
                  Road Distance: <strong className="text-primary">{activeRoute.distance_km} km</strong> ·
                  Est. Travel Time: <strong className="text-primary">{activeRoute.duration_minutes} mins</strong> (via OSRM road network)
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <a
                href={`https://www.google.com/maps/dir/?api=1&origin=${center.lat},${center.lon}&destination=${selectedProvider.latitude},${selectedProvider.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary text-xs py-1 px-3"
              >
                <ExternalLink size={13} /> GPS Navigation
              </a>
              <button onClick={() => setActiveRoute(null)} className="btn-ghost text-xs text-text-muted">
                Clear Route
              </button>
            </div>
          </div>
        )}

        {/* Filter Pills for Facility Types */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'ALL', label: `All Facilities (${providers.length})`, icon: Building2 },
            { id: 'HOSPITAL', label: 'Hospitals & Medical Centers', icon: HospitalIcon },
            { id: 'CLINIC', label: 'Specialty Memory Clinics', icon: Stethoscope },
            { id: 'DIAGNOSTIC', label: 'Diagnostic & Imaging Centers', icon: Compass },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = selectedType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedType(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? 'bg-primary text-white font-bold shadow-sm'
                    : 'bg-card border border-border text-text-secondary hover:text-text-primary hover:border-primary/40'
                }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Main Split View: Leaflet Map + Discovered Provider Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Map Viewport (7 cols) */}
          <div className="lg:col-span-7 space-y-2">
            <div className="card p-2 bg-dark-900 border-dark-700 h-[520px] relative overflow-hidden rounded-xl shadow-inner">
              <div ref={mapRef} className="w-full h-full rounded-lg z-10" />
            </div>
            <div className="flex items-center justify-between text-[11px] text-text-muted px-1">
              <span>Map tiles &copy; <a href="https://www.openstreetmap.org" target="_blank" rel="noreferrer" className="underline">OpenStreetMap</a> contributors</span>
              <span>Verified Providers: Platform Clinical Registry + OpenStreetMap</span>
            </div>
          </div>

          {/* Provider List Sidebar (5 cols) */}
          <div className="lg:col-span-5 space-y-3 max-h-[550px] overflow-y-auto no-scrollbar pr-1">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-text-primary">
                Discovered Facilities ({filteredProviders.length})
              </h3>
              <span className="text-xs text-text-muted">Within {radiusKm} km</span>
            </div>

            {loading ? (
              <LoadingState text="Discovering verified clinical & memory care facilities..." />
            ) : filteredProviders.length === 0 ? (
              <Card className="p-8 text-center text-text-muted text-xs space-y-3">
                <AlertCircle size={28} className="mx-auto text-amber-500" />
                <p className="font-semibold text-text-secondary">No facilities found matching your criteria.</p>
                <p>Try expanding the search radius or selecting a different facility type.</p>
                <button
                  type="button"
                  onClick={() => { setSelectedType('ALL'); setRadiusKm(50); }}
                  className="btn-secondary text-xs mx-auto"
                >
                  Reset Filters & Expand Radius
                </button>
              </Card>
            ) : (
              filteredProviders.map((p) => {
                const isSelected = selectedProvider?.id === p.id;
                return (
                  <Card
                    key={p.id}
                    className={`p-4 transition-all duration-200 hover:border-primary cursor-pointer border ${
                      isSelected
                        ? 'border-primary ring-1 ring-primary/40 shadow-md bg-primary-50/15'
                        : 'border-border/80 hover:shadow-sm'
                    }`}
                    onClick={() => handleFocusProvider(p)}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`badge text-[10px] font-bold ${
                            p.type === 'hospital'
                              ? 'badge-red'
                              : p.type === 'diagnostic_center'
                              ? 'badge-blue'
                              : 'badge-green'
                          }`}
                        >
                          {p.type.replace('_', ' ').toUpperCase()}
                        </span>
                        {p.source?.includes('Platform') || p.source?.includes('Verified') || p.source?.includes('AIIMS') ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                            <CheckCircle2 size={11} /> Verified Center
                          </span>
                        ) : null}
                      </div>
                      <span className="text-xs font-mono font-bold text-primary shrink-0 bg-primary-50 px-2 py-0.5 rounded-full">
                        {p.distance_km} km
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-text-primary mb-1 leading-snug">
                      {p.name}
                    </h4>

                    {p.specialties && p.specialties.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-2.5">
                        {p.specialties.slice(0, 3).map((spec, i) => (
                          <span key={i} className="text-[10px] bg-bg-muted text-text-secondary px-1.5 py-0.5 rounded">
                            {spec}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1.5 text-xs text-text-muted mb-3">
                      <div className="flex items-start gap-1.5">
                        <MapPin size={13} className="shrink-0 mt-0.5 text-text-muted" />
                        <span className="line-clamp-2">{p.address || `${p.city || 'Regional Center'}, ${p.state || ''}`}</span>
                      </div>

                      {p.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone size={13} className="shrink-0 text-primary" />
                          <a
                            href={`tel:${p.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:underline text-text-primary font-medium"
                          >
                            {p.phone}
                          </a>
                        </div>
                      )}

                      {p.website && (
                        <div className="flex items-center gap-1.5">
                          <Globe size={13} className="shrink-0 text-primary" />
                          <a
                            href={p.website}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-primary hover:underline truncate"
                          >
                            {p.website.replace('https://', '')}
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

                    <div className="flex items-center justify-between pt-2.5 border-t border-border text-[11px]">
                      <div className="flex items-center gap-1 text-amber-600 font-semibold">
                        {p.rating ? (
                          <>
                            <Star size={12} className="fill-amber-500 text-amber-500" />
                            <span>{p.rating.toFixed(1)}</span>
                          </>
                        ) : (
                          <span className="text-text-muted text-[10px]">{p.source || 'OpenStreetMap'}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleGetRoute(p);
                          }}
                          disabled={routeLoading && isSelected}
                          className="btn-primary text-[11px] py-1 px-2.5"
                        >
                          <Navigation size={11} />
                          {routeLoading && isSelected ? 'Routing...' : 'Get Route'}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate('/patient/appointments');
                          }}
                          className="btn-secondary text-[11px] py-1 px-2.5"
                          title="Schedule an appointment"
                        >
                          <Calendar size={11} /> Book
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
