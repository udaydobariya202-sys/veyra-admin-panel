import React, { useMemo, useState } from 'react';
import { CheckCircle2, Eye, FileText, Plus, Search, Star } from 'lucide-react';
import { useData } from '@/src/contexts/DataContext';
import { usePermissions } from '@/src/hooks/usePermissions';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/src/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { StatusIndicator } from '@/src/components/shared/StatusIndicator';
import { DispatchMapCanvas } from '@/src/components/shared/DispatchMapCanvas';
import { ConfirmDialog } from '@/src/components/shared/ConfirmDialog';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { TableSkeleton } from '@/src/components/shared/LoadingSkeletons';
import { formatCurrency, formatDate, formatNumber } from '@/src/utils/format';
import type { Driver, DriverStatus } from '@/src/types';

export function DriversPage() {
  const {
    drivers,
    orders,
    serviceAreas,
    isLoading,
    createDriver,
    setDriverStatus,
    verifyDriverDocument,
    nudgeSandboxDriverLocations,
  } = useData();
  const { can } = usePermissions();

  const [statusFilter, setStatusFilter] = useState<'all' | DriverStatus | 'available' | 'busy'>('all');
  const [search, setSearch] = useState('');
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    vehicleType: 'ebike' as Driver['vehicleType'],
    vehiclePlate: '',
    serviceArea: 'Downtown Core',
  });
  const [confirmAction, setConfirmAction] = useState<{
    driver: Driver;
    nextStatus: DriverStatus;
    title: string;
    description: string;
    confirmLabel: string;
    variant: 'destructive' | 'default';
  } | null>(null);

  const selectedDriver = useMemo(
    () => drivers.find((d) => d.id === selectedDriverId) ?? null,
    [drivers, selectedDriverId]
  );

  const driverDeliveries = useMemo(
    () => (selectedDriver ? orders.filter((o) => o.driverId === selectedDriver.id) : []),
    [orders, selectedDriver]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers.filter((d) => {
      if (statusFilter === 'available' && d.availability !== 'available') return false;
      if (statusFilter === 'busy' && d.availability !== 'busy') return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'available' &&
        statusFilter !== 'busy' &&
        d.status !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.vehiclePlate.toLowerCase().includes(q) ||
        d.serviceArea.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q)
      );
    });
  }, [drivers, statusFilter, search]);

  const handleRegisterDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.includes('@') || !form.vehiclePlate.trim()) return;
    await createDriver(form);
    setAddOpen(false);
    setForm({
      name: '',
      email: '',
      phone: '',
      vehicleType: 'ebike',
      vehiclePlate: '',
      serviceArea: 'Downtown Core',
    });
  };

  if (isLoading) return <TableSkeleton rows={7} cols={7} />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Driver Management & Fleet Dispatch
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Monitor courier locations, verify onboarding documents, track earnings, and manage fleet status
          </p>
        </div>
        {can('manage_drivers') && (
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Register Driver</span>
          </Button>
        )}
      </div>

      {/* Fleet Summary */}
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Active Fleet</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums">
            {drivers.filter((d) => d.status === 'active').length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Available Now</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#6957F5]">
            {drivers.filter((d) => d.availability === 'available').length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">On Active Delivery</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#0F766E]">
            {drivers.filter((d) => d.availability === 'busy').length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Pending Approval</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#B45309]">
            {drivers.filter((d) => d.status === 'pending_approval').length}
          </div>
        </div>
      </div>

      {/* Interactive Fleet Map */}
      <DispatchMapCanvas
        drivers={drivers}
        activeOrders={orders}
        selectedDriverId={selectedDriverId}
        onSelectDriver={(drv) => setSelectedDriverId(drv.id)}
        onRefreshPositions={nudgeSandboxDriverLocations}
      />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 p-1 overflow-x-auto">
          {(
            [
              { key: 'all', label: 'All Drivers' },
              { key: 'available', label: 'Available' },
              { key: 'busy', label: 'On Delivery' },
              { key: 'pending_approval', label: 'Pending Approval' },
              { key: 'suspended', label: 'Suspended' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === tab.key
                  ? 'bg-white text-[#202035] shadow-xs'
                  : 'text-neutral-600 hover:text-[#202035]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search driver, plate, zone..."
            className="pl-9"
          />
        </div>
      </div>

      {/* Driver Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No drivers found"
          description="Try resetting your status filter or register a new courier."
        />
      ) : (
        <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Driver</TableHead>
                <TableHead>Vehicle / Zone</TableHead>
                <TableHead>Account Status</TableHead>
                <TableHead>Availability</TableHead>
                <TableHead className="text-right">Rating / On-Time</TableHead>
                <TableHead className="text-right">Deliveries</TableHead>
                <TableHead className="text-right">Earnings (Total)</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((driver) => (
                <TableRow key={driver.id}>
                  <TableCell>
                    <div className="text-xs font-semibold text-[#202035]">{driver.name}</div>
                    <div className="text-[11px] text-neutral-500">{driver.phone}</div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-[#202035] capitalize">
                      {driver.vehicleType} · <span className="font-mono">{driver.vehiclePlate}</span>
                    </div>
                    <div className="text-[11px] text-neutral-500">{driver.serviceArea}</div>
                  </TableCell>
                  <TableCell>
                    <StatusIndicator status={driver.status} />
                  </TableCell>
                  <TableCell>
                    <StatusIndicator status={driver.availability} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {driver.rating > 0 ? (
                      <div>
                        <span className="inline-flex items-center gap-1 justify-end">
                          <Star className="h-3 w-3 text-[#B45309] fill-[#B45309]" />
                          {driver.rating.toFixed(2)}
                        </span>
                        <div className="text-[11px] text-neutral-400">{driver.onTimeRate.toFixed(1)}%</div>
                      </div>
                    ) : (
                      <span className="text-neutral-400">New</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {formatNumber(driver.totalDeliveries)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="font-mono text-xs font-medium tabular-nums">
                      {formatCurrency(driver.totalEarnings)}
                    </div>
                    <div className="font-mono text-[11px] text-[#6957F5] tabular-nums">
                      Today {formatCurrency(driver.todayEarnings)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedDriverId(driver.id)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Profile</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Driver Detail Sheet */}
      <Sheet open={Boolean(selectedDriver)} onOpenChange={(open) => !open && setSelectedDriverId(null)}>
        <SheetContent className="overflow-y-auto">
          {selectedDriver && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-3">
                  <SheetTitle>{selectedDriver.name}</SheetTitle>
                  <StatusIndicator status={selectedDriver.status} />
                </div>
                <SheetDescription>
                  {selectedDriver.vehicleType.toUpperCase()} ({selectedDriver.vehiclePlate}) ·{' '}
                  {selectedDriver.serviceArea}
                </SheetDescription>
              </SheetHeader>

              <div className="p-6 space-y-5">
                {can('manage_drivers') && (
                  <div className="flex flex-wrap gap-2">
                    {selectedDriver.status === 'pending_approval' && (
                      <Button
                        size="sm"
                        onClick={() =>
                          setConfirmAction({
                            driver: selectedDriver,
                            nextStatus: 'active',
                            title: `Approve driver ${selectedDriver.name}?`,
                            description:
                              'Grants full driver access in the VEYRA Driver App to accept live ride bookings.',
                            confirmLabel: 'Approve Driver',
                            variant: 'default',
                          })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve & Activate</span>
                      </Button>
                    )}

                    {selectedDriver.status === 'active' && can('suspend_drivers') && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-[#DC2626] hover:text-[#DC2626]"
                        onClick={() =>
                          setConfirmAction({
                            driver: selectedDriver,
                            nextStatus: 'suspended',
                            title: `Suspend driver ${selectedDriver.name}?`,
                            description:
                              'Courier will immediately be taken offline in the Driver App and blocked from new dispatches.',
                            confirmLabel: 'Suspend Driver',
                            variant: 'destructive',
                          })
                        }
                      >
                        Suspend Driver
                      </Button>
                    )}

                    {(selectedDriver.status === 'suspended' || selectedDriver.status === 'inactive') && (
                      <Button
                        size="sm"
                        onClick={() =>
                          setConfirmAction({
                            driver: selectedDriver,
                            nextStatus: 'active',
                            title: `Activate driver ${selectedDriver.name}?`,
                            description: 'Restores driver access in the VEYRA Driver App.',
                            confirmLabel: 'Activate Driver',
                            variant: 'default',
                          })
                        }
                      >
                        Activate Driver
                      </Button>
                    )}
                  </div>
                )}

                <Tabs defaultValue="performance">
                  <TabsList className="w-full">
                    <TabsTrigger value="performance" className="flex-1">Performance</TabsTrigger>
                    <TabsTrigger value="documents" className="flex-1">
                      Documents ({selectedDriver.documents.length})
                    </TabsTrigger>
                    <TabsTrigger value="history" className="flex-1">
                      Deliveries ({driverDeliveries.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="performance" className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-lg border border-[#E4DEFF] p-3">
                        <span className="text-neutral-500">Total Earnings</span>
                        <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                          {formatCurrency(selectedDriver.totalEarnings)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#E4DEFF] p-3">
                        <span className="text-neutral-500">Today&apos;s Earnings</span>
                        <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#6957F5]">
                          {formatCurrency(selectedDriver.todayEarnings)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#E4DEFF] p-3">
                        <span className="text-neutral-500">Completed Deliveries</span>
                        <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                          {formatNumber(selectedDriver.totalDeliveries)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#E4DEFF] p-3">
                        <span className="text-neutral-500">On-Time Delivery Rate</span>
                        <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                          {selectedDriver.onTimeRate.toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs border-t border-neutral-100 pt-3">
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Email</span>
                        <span className="font-medium">{selectedDriver.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Phone</span>
                        <span className="font-mono">{selectedDriver.phone}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Verification</span>
                        <StatusIndicator status={selectedDriver.verificationStatus} />
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Joined</span>
                        <span className="tabular-nums">{formatDate(selectedDriver.joinedAt)}</span>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="documents" className="space-y-3">
                    {selectedDriver.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="rounded-lg border border-[#E4DEFF] p-3.5 space-y-2 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <FileText className="h-4 w-4 text-neutral-400 mt-0.5 shrink-0" />
                            <div>
                              <div className="font-semibold text-[#202035]">{doc.title}</div>
                              <div className="text-[11px] text-neutral-500">
                                {doc.fileName} · Ref {doc.referenceNumber} · Expires {doc.expiresAt}
                              </div>
                            </div>
                          </div>
                          <StatusIndicator status={doc.status} />
                        </div>
                        {can('manage_drivers') && doc.status !== 'verified' && (
                          <div className="flex items-center gap-2 pt-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void verifyDriverDocument(selectedDriver.id, doc.id, 'verified')
                              }
                            >
                              Verify Document
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-[#DC2626]"
                              onClick={() =>
                                void verifyDriverDocument(selectedDriver.id, doc.id, 'rejected')
                              }
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </TabsContent>

                  <TabsContent value="history" className="space-y-2.5">
                    {driverDeliveries.length === 0 ? (
                      <div className="text-xs text-neutral-500 py-6 text-center">
                        No deliveries recorded yet.
                      </div>
                    ) : (
                      driverDeliveries.map((ord) => (
                        <div
                          key={ord.id}
                          className="flex items-center justify-between rounded-lg border border-[#E4DEFF] px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <div className="font-mono font-semibold text-[#202035]">
                              {ord.orderNumber}
                            </div>
                            <div className="text-[11px] text-neutral-500">
                              {ord.vendorName} → {ord.customerName}
                            </div>
                          </div>
                          <StatusIndicator status={ord.status} />
                        </div>
                      ))
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Register Driver Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Register New Driver</DialogTitle>
            <DialogDescription>
              Create a courier onboarding record for document verification.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleRegisterDriver(e)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="d-name">Full Name</Label>
              <Input
                id="d-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Jordan Reyes"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="d-email">Email</Label>
                <Input
                  id="d-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="driver@veyra.io"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="d-phone">Phone</Label>
                <Input
                  id="d-phone"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+1 (415) 555-0192"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Vehicle Type</Label>
                <Select
                  value={form.vehicleType}
                  onValueChange={(v) => setForm((f) => ({ ...f, vehicleType: v as Driver['vehicleType'] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ebike">E-Bike</SelectItem>
                    <SelectItem value="motorcycle">Motorcycle</SelectItem>
                    <SelectItem value="scooter">Scooter</SelectItem>
                    <SelectItem value="car">Car</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="d-plate">Plate / Fleet ID</Label>
                <Input
                  id="d-plate"
                  value={form.vehiclePlate}
                  onChange={(e) => setForm((f) => ({ ...f, vehiclePlate: e.target.value }))}
                  placeholder="CA-9N120"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Primary Service Area</Label>
              <Select
                value={form.serviceArea}
                onValueChange={(v) => setForm((f) => ({ ...f, serviceArea: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {serviceAreas.map((area) => (
                    <SelectItem key={area.id} value={area.name}>
                      {area.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Driver</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={confirmAction?.title ?? ''}
        description={confirmAction?.description ?? ''}
        confirmLabel={confirmAction?.confirmLabel ?? 'Confirm'}
        variant={confirmAction?.variant ?? 'destructive'}
        onConfirm={async () => {
          if (confirmAction) {
            await setDriverStatus(confirmAction.driver.id, confirmAction.nextStatus);
          }
        }}
      />
    </div>
  );
}
