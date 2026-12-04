import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Compass, Minus, Plus, RefreshCw, Truck } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { StatusIndicator } from '@/src/components/shared/StatusIndicator';
import { backendConfig } from '@/src/services/apiClient';
import { formatRelativeTime } from '@/src/utils/format';
import type { Driver, Order } from '@/src/types';

interface DispatchMapCanvasProps {
  drivers: Driver[];
  activeOrders: Order[];
  selectedDriverId?: string | null;
  onSelectDriver?: (driver: Driver) => void;
  onRefreshPositions?: () => void;
  compact?: boolean;
}

const DEFAULT_CENTER: [number, number] = [72.8777, 19.076]; // Mumbai fallback

export function DispatchMapCanvas({
  drivers,
  activeOrders,
  selectedDriverId,
  onSelectDriver,
  onRefreshPositions,
  compact = false,
}: DispatchMapCanvasProps) {
  const [filter, setFilter] = useState<'all' | 'available' | 'busy'>('all');
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);

  const activeSelectionId = selectedDriverId ?? internalSelectedId;
  const visibleDrivers = drivers.filter((d) => {
    if (d.status !== 'active') return false;
    if (filter === 'available') return d.availability === 'available';
    if (filter === 'busy') return d.availability === 'busy';
    return d.availability !== 'offline';
  });

  const selectedDriver =
    visibleDrivers.find((d) => d.id === activeSelectionId) ?? visibleDrivers[0] ?? null;
  const linkedOrder = selectedDriver?.activeOrderId
    ? activeOrders.find((o) => o.id === selectedDriver.activeOrderId) ?? null
    : null;

  // Initialize Mapbox GL map
  useEffect(() => {
    if (!backendConfig.isMapboxConfigured || !mapContainerRef.current) return;
    mapboxgl.accessToken = backendConfig.mapboxToken;

    const firstValid = visibleDrivers.find(
      (d) => d.location && (d.location.lat !== 0 || d.location.lng !== 0)
    );
    const initialCenter: [number, number] = firstValid
      ? [firstValid.location.lng, firstValid.location.lat]
      : DEFAULT_CENTER;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: initialCenter,
      zoom: 12,
      attributionControl: false,
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync driver markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const validDrivers = visibleDrivers.filter(
      (d) => d.location && (d.location.lat !== 0 || d.location.lng !== 0)
    );

    validDrivers.forEach((driver) => {
      const isSelected = selectedDriver?.id === driver.id;
      const el = document.createElement('button');
      el.type = 'button';
      el.title = `${driver.name} (${driver.vehiclePlate})`;
      el.className = `flex items-center justify-center rounded-full border-2 shadow-md transition-transform ${
        isSelected ? 'scale-125 border-[#202035] z-10' : 'border-white hover:scale-110'
      }`;
      el.style.width = '30px';
      el.style.height = '30px';
      el.style.backgroundColor =
        driver.availability === 'available' ? '#16A34A' : '#584CF4';
      el.style.color = '#FFFFFF';
      el.innerHTML = `<span style="font-size:11px;font-weight:700;">${driver.name.charAt(0).toUpperCase()}</span>`;

      el.addEventListener('click', () => {
        setInternalSelectedId(driver.id);
        onSelectDriver?.(driver);
        map.flyTo({
          center: [driver.location.lng, driver.location.lat],
          zoom: Math.max(map.getZoom(), 13.5),
          duration: 500,
        });
      });

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([driver.location.lng, driver.location.lat])
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [visibleDrivers, selectedDriver?.id, onSelectDriver]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    if (
      selectedDriver?.location &&
      (selectedDriver.location.lat !== 0 || selectedDriver.location.lng !== 0)
    ) {
      map.flyTo({
        center: [selectedDriver.location.lng, selectedDriver.location.lat],
        zoom: 13.5,
        duration: 500,
      });
      return;
    }
    const firstValid = visibleDrivers.find(
      (d) => d.location && (d.location.lat !== 0 || d.location.lng !== 0)
    );
    map.flyTo({
      center: firstValid ? [firstValid.location.lng, firstValid.location.lat] : DEFAULT_CENTER,
      zoom: 12,
      duration: 500,
    });
  };

  return (
    <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DEFF] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <Truck className="h-4 w-4 text-[#584CF4]" />
          <div>
            <h3 className="text-sm font-semibold text-[#202035]">Live Fleet Dispatch Map</h3>
            <p className="text-xs text-[#8989A5]">
              {visibleDrivers.length} active drivers · {activeOrders.length} active rides
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E4DEFF] bg-[#F8F8FF] p-0.5 text-xs">
            {(['all', 'available', 'busy'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-md px-2.5 py-1 font-medium capitalize transition-colors ${
                  filter === key
                    ? 'bg-white text-[#202035] shadow-xs'
                    : 'text-[#8989A5] hover:text-[#202035]'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          {onRefreshPositions && (
            <Button variant="outline" size="sm" onClick={onRefreshPositions}>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sync</span>
            </Button>
          )}
        </div>
      </div>

      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'}`}>
        <div
          className={`${compact ? 'h-[320px]' : 'lg:col-span-8 h-[420px]'} relative bg-[#F4F3FF]`}
        >
          {backendConfig.isMapboxConfigured ? (
            <>
              <div ref={mapContainerRef} className="h-full w-full" />
              <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="h-8 w-8 bg-white shadow-sm hover:bg-neutral-50"
                  onClick={() => mapRef.current?.zoomIn()}
                  aria-label="Zoom in"
                >
                  <Plus className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="h-8 w-8 bg-white shadow-sm hover:bg-neutral-50"
                  onClick={() => mapRef.current?.zoomOut()}
                  aria-label="Zoom out"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="h-8 w-8 bg-white shadow-sm hover:bg-neutral-50"
                  onClick={handleRecenter}
                  aria-label="Recenter map"
                >
                  <Compass className="h-4 w-4" />
                </Button>
              </div>
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
              <Compass className="h-8 w-8 text-[#8989A5] mb-2" />
              <p className="text-sm font-medium text-[#202035]">Live Map Unavailable</p>
              <p className="text-xs text-[#8989A5] mt-1 max-w-xs">
                Mapbox access token is not configured for this environment.
              </p>
            </div>
          )}
        </div>

        {!compact && (
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#E4DEFF] p-4 flex flex-col justify-between gap-4 bg-white">
            {selectedDriver ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[#202035]">
                      {selectedDriver.name}
                    </div>
                    <div className="text-xs text-[#8989A5]">
                      {selectedDriver.vehicleType} · {selectedDriver.vehiclePlate}
                    </div>
                  </div>
                  <StatusIndicator
                    status={selectedDriver.availability === 'available' ? 'active' : 'pending'}
                  />
                </div>

                <div className="rounded-lg border border-[#E4DEFF] bg-[#F8F8FF] p-3 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#8989A5]">Coordinates</span>
                    <span className="font-mono text-[#202035]">
                      {selectedDriver.location.lat.toFixed(4)}, {selectedDriver.location.lng.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8989A5]">Last Ping</span>
                    <span className="text-[#202035]">
                      {formatRelativeTime(selectedDriver.location.updatedAt)}
                    </span>
                  </div>
                </div>

                {linkedOrder && (
                  <div className="rounded-lg border border-[#E4DEFF] p-3 text-xs space-y-1">
                    <div className="font-semibold text-[#202035]">
                      Active Ride · {linkedOrder.orderNumber}
                    </div>
                    <div className="text-[#8989A5] truncate">{linkedOrder.deliveryAddress}</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-[#8989A5] py-8 text-center">
                Select a driver marker on the map to inspect live telemetry.
              </div>
            )}

            <div className="flex items-center gap-4 border-t border-[#E4DEFF] pt-3 text-[11px] text-[#8989A5]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" /> Available
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#584CF4]" /> On Ride
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
