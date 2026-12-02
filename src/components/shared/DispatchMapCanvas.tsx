import { useState } from 'react';
import { Compass, Minus, Navigation, Plus, RefreshCw, Store, Truck } from 'lucide-react';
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

const ZONE_LABELS = [
  { name: 'Marina & North Bay', x: 24, y: 18 },
  { name: 'Downtown Core', x: 56, y: 26 },
  { name: 'Westside & Hayes', x: 26, y: 49 },
  { name: 'SoMa Tech Corridor', x: 67, y: 54 },
  { name: 'Mission District', x: 44, y: 78 },
];

const VENDOR_NODES = [
  { id: 'v1', name: 'Verdant Bowl', x: 51, y: 31 },
  { id: 'v2', name: 'Ember & Crust', x: 46, y: 71 },
  { id: 'v3', name: 'Kuro Ramen', x: 41, y: 42 },
  { id: 'v4', name: 'Brioche & Co.', x: 61, y: 51 },
];

export function DispatchMapCanvas({
  drivers,
  activeOrders,
  selectedDriverId,
  onSelectDriver,
  onRefreshPositions,
  compact = false,
}: DispatchMapCanvasProps) {
  const [zoom, setZoom] = useState(1);
  const [filter, setFilter] = useState<'all' | 'available' | 'busy'>('all');
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);

  const activeSelectionId = selectedDriverId ?? internalSelectedId;
  const visibleDrivers = drivers.filter((d) => {
    if (d.status !== 'active') return false;
    if (filter === 'available') return d.availability === 'available';
    if (filter === 'busy') return d.availability === 'busy';
    return d.availability !== 'offline';
  });

  const selectedDriver = visibleDrivers.find((d) => d.id === activeSelectionId) ?? visibleDrivers[0] ?? null;
  const linkedOrder = selectedDriver?.activeOrderId
    ? activeOrders.find((o) => o.id === selectedDriver.activeOrderId) ?? null
    : null;

  return (
    <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DEFF] px-5 py-3.5">
        <div>
          <h3 className="text-sm font-semibold text-[#202035]">
            Live Fleet & Ride Dispatch Map
          </h3>
          <p className="text-xs text-[#8989A5]">
            {backendConfig.isLocationApiConfigured
              ? 'Connected to VEYRA Location API'
              : 'Sandbox telemetry preview — connect VITE_LOCATION_API_URL for live Driver App GPS'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 p-0.5">
            {(['all', 'available', 'busy'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  filter === tab
                    ? 'bg-white text-[#202035] shadow-xs'
                    : 'text-neutral-600 hover:text-[#202035]'
                }`}
              >
                {tab === 'all' ? 'All Online' : tab === 'available' ? 'Available' : 'On Ride'}
              </button>
            ))}
          </div>

          {onRefreshPositions && (
            <Button variant="outline" size="sm" onClick={onRefreshPositions}>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sync GPS</span>
            </Button>
          )}
        </div>
      </div>

      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'}`}>
        <div
          className={`relative overflow-hidden bg-[#F3F5F4] ${
            compact ? 'h-[300px]' : 'h-[380px] lg:col-span-8 lg:border-r lg:border-[#E4DEFF]'
          }`}
        >
          {/* Interactive Zoomable Street Grid SVG */}
          <div
            className="h-full w-full transition-transform duration-200 origin-center"
            style={{ transform: `scale(${zoom})` }}
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="h-full w-full select-none"
              aria-label="VEYRA city dispatch map"
            >
              {/* Parkland & Water contours */}
              <path d="M 0 0 L 100 0 L 100 18 Q 76 14 54 10 T 0 14 Z" fill="#E6EEF0" />
              <path d="M 80 0 L 100 0 L 100 100 L 86 100 Q 82 62 80 0 Z" fill="#E6EEF0" />
              <rect x="6" y="34" width="14" height="22" rx="2" fill="#E6F1E9" />
              <rect x="64" y="66" width="12" height="14" rx="2" fill="#E6F1E9" />

              {/* Major arterial roads */}
              <g stroke="#FFFFFF" strokeWidth="1.2" fill="none">
                <path d="M 10 22 L 84 22" />
                <path d="M 8 44 L 82 44" />
                <path d="M 12 66 L 80 66" />
                <path d="M 18 85 L 78 85" />
                <path d="M 24 12 L 24 92" />
                <path d="M 46 10 L 46 92" />
                <path d="M 66 12 L 66 90" />
                <path d="M 14 78 L 76 18" strokeWidth="1.6" />
              </g>

              {/* Secondary grid */}
              <g stroke="#E2E8E5" strokeWidth="0.45" fill="none">
                <path d="M 0 33 L 82 33" />
                <path d="M 0 55 L 82 55" />
                <path d="M 0 75 L 82 75" />
                <path d="M 35 12 L 35 92" />
                <path d="M 56 12 L 56 92" />
              </g>

              {/* Active Delivery Route Lines */}
              {visibleDrivers
                .filter((d) => d.availability === 'busy')
                .map((driver, idx) => {
                  const vendor = VENDOR_NODES[idx % VENDOR_NODES.length];
                  return (
                    <line
                      key={`route-${driver.id}`}
                      x1={vendor.x}
                      y1={vendor.y}
                      x2={driver.location.mapX}
                      y2={driver.location.mapY}
                      stroke="#6957F5"
                      strokeWidth="0.7"
                      strokeDasharray="1.8 1.2"
                    />
                  );
                })}
            </svg>

            {/* Zone labels */}
            {ZONE_LABELS.map((z) => (
              <div
                key={z.name}
                style={{ left: `${z.x}%`, top: `${z.y}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[10px] font-medium tracking-wide text-neutral-500/80 whitespace-nowrap"
              >
                {z.name}
              </div>
            ))}

            {/* Vendor pickup pins */}
            {VENDOR_NODES.map((v) => (
              <div
                key={v.id}
                style={{ left: `${v.x}%`, top: `${v.y}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md border border-neutral-300 bg-white text-neutral-700 shadow-xs">
                  <Store className="h-3 w-3" />
                </span>
              </div>
            ))}

            {/* Interactive Driver Pins */}
            {visibleDrivers.map((driver) => {
              const isSelected = selectedDriver?.id === driver.id;
              const isAvailable = driver.availability === 'available';
              return (
                <button
                  key={driver.id}
                  type="button"
                  onClick={() => {
                    setInternalSelectedId(driver.id);
                    onSelectDriver?.(driver);
                  }}
                  style={{ left: `${driver.location.mapX}%`, top: `${driver.location.mapY}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium shadow-sm transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6957F5] ${
                    isSelected
                      ? 'z-20 border-[#202035] bg-[#202035] text-white'
                      : isAvailable
                      ? 'z-10 border-[#6957F5]/40 bg-white text-[#6957F5]'
                      : 'z-10 border-neutral-300 bg-white text-[#202035]'
                  }`}
                >
                  <Navigation className="h-3 w-3 shrink-0" />
                  <span className="whitespace-nowrap">{driver.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          {/* Map Zoom Controls */}
          <div className="absolute bottom-3 right-3 z-30 flex flex-col gap-1 rounded-lg border border-[#E4DEFF] bg-white p-1 shadow-xs">
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
              className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-700 hover:bg-neutral-100"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
              className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-700 hover:bg-neutral-100"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Reset zoom"
              onClick={() => setZoom(1)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-700 hover:bg-neutral-100"
            >
              <Compass className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Subtle Legend */}
          <div className="absolute bottom-3 left-3 z-30 flex items-center gap-3 rounded-lg border border-[#E4DEFF] bg-white/95 px-3 py-1.5 text-[11px] text-neutral-600">
            <span className="inline-flex items-center gap-1 text-[#6957F5] font-medium">
              <Navigation className="h-3 w-3" /> Available ({drivers.filter((d) => d.availability === 'available').length})
            </span>
            <span aria-hidden="true" className="text-neutral-300">·</span>
            <span className="inline-flex items-center gap-1 text-[#202035] font-medium">
              <Truck className="h-3 w-3" /> On Delivery ({drivers.filter((d) => d.availability === 'busy').length})
            </span>
          </div>
        </div>

        {/* Driver Telemetry Inspector Sidebar (full mode) */}
        {!compact && (
          <div className="flex flex-col justify-between p-5 lg:col-span-4 bg-white">
            {selectedDriver ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-neutral-500">Selected Courier</p>
                    <h4 className="text-base font-semibold text-[#202035]">{selectedDriver.name}</h4>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {selectedDriver.vehicleType.toUpperCase()} · {selectedDriver.vehiclePlate}
                    </p>
                  </div>
                  <StatusIndicator status={selectedDriver.availability} />
                </div>

                <div className="grid grid-cols-2 gap-3 border-y border-neutral-100 py-3.5 text-xs">
                  <div>
                    <span className="text-neutral-500 block">Service Zone</span>
                    <span className="font-medium text-[#202035]">{selectedDriver.location.zone}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Last Ping</span>
                    <span className="font-mono tabular-nums text-[#202035]">
                      {formatRelativeTime(selectedDriver.location.updatedAt)}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">Coordinates</span>
                    <span className="font-mono tabular-nums text-[#202035]">
                      {selectedDriver.location.lat.toFixed(4)}, {selectedDriver.location.lng.toFixed(4)}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block">On-Time Rate</span>
                    <span className="font-mono tabular-nums font-medium text-[#6957F5]">
                      {selectedDriver.onTimeRate.toFixed(1)}%
                    </span>
                  </div>
                </div>

                {linkedOrder ? (
                  <div className="rounded-lg border border-[#E4DEFF] bg-neutral-50/60 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#202035]">
                        {linkedOrder.orderNumber}
                      </span>
                      <StatusIndicator status={linkedOrder.status} />
                    </div>
                    <p className="text-xs text-neutral-700 font-medium">{linkedOrder.vendorName}</p>
                    <p className="text-xs text-neutral-500 truncate">{linkedOrder.deliveryAddress}</p>
                    <p className="text-[11px] text-neutral-500 tabular-nums">
                      ETA {linkedOrder.estimatedDeliveryMinutes} min · Customer: {linkedOrder.customerName}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-[#E4DEFF] p-3.5 text-xs text-neutral-500">
                    Courier is currently idle and ready for next dispatch assignment in{' '}
                    <span className="font-medium text-neutral-800">{selectedDriver.serviceArea}</span>.
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-neutral-500">No online drivers match the selected filter.</div>
            )}

            <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
              <span>{visibleDrivers.length} couriers plotted</span>
              <span className="font-mono tabular-nums">Zoom {Math.round(zoom * 100)}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
