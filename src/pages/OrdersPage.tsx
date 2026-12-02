import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { useData } from '@/src/contexts/DataContext';
import { usePermissions } from '@/src/hooks/usePermissions';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { Separator } from '@/src/components/ui/separator';
import { StatusIndicator } from '@/src/components/shared/StatusIndicator';
import { ConfirmDialog } from '@/src/components/shared/ConfirmDialog';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { TableSkeleton } from '@/src/components/shared/LoadingSkeletons';
import { exportToCsv } from '@/src/utils/exportCsv';
import { formatCurrency, formatDateTime } from '@/src/utils/format';
import type { Order, OrderStatus } from '@/src/types';

const STATUS_TABS: { key: 'all' | OrderStatus; label: string }[] = [
  { key: 'all', label: 'All Orders' },
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready_for_pickup', label: 'Ready for Pickup' },
  { key: 'assigned_to_driver', label: 'Assigned' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'failed_delivery', label: 'Failed' },
];

const NEXT_STATUS_FLOW: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: 'accepted',
  accepted: 'preparing',
  preparing: 'ready_for_pickup',
  ready_for_pickup: 'assigned_to_driver',
  assigned_to_driver: 'picked_up',
  picked_up: 'delivered',
};

const PAGE_SIZE = 8;

export function OrdersPage() {
  const { orders, drivers, isLoading, updateOrderStatus, assignDriverToOrder } = useData();
  const { can } = usePermissions();

  const [statusTab, setStatusTab] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'createdAt' | 'totalAmount'>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [failTarget, setFailTarget] = useState<Order | null>(null);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const availableDrivers = useMemo(
    () => drivers.filter((d) => d.status === 'active' && d.availability === 'available'),
    [drivers]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (statusTab !== 'all' && o.status !== statusTab) return false;
        if (paymentFilter !== 'all' && o.paymentStatus !== paymentFilter) return false;
        if (!q) return true;
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.vendorName.toLowerCase().includes(q) ||
          (o.driverName?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => {
        const diff =
          sortBy === 'totalAmount'
            ? a.totalAmount - b.totalAmount
            : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return sortDir === 'asc' ? diff : -diff;
      });
  }, [orders, statusTab, paymentFilter, search, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleSort = (field: 'createdAt' | 'totalAmount') => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const handleExport = () => {
    exportToCsv(
      'veyra-ride-bookings.csv',
      filtered.map((o) => ({
        OrderID: o.orderNumber,
        Customer: o.customerName,
        Vendor: o.vendorName,
        Driver: o.driverName ?? 'Unassigned',
        TotalUSD: o.totalAmount,
        PaymentStatus: o.paymentStatus,
        OrderStatus: o.status,
        CreatedAt: o.createdAt,
      }))
    );
  };

  if (isLoading) {
    return <TableSkeleton rows={8} cols={7} />;
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Order Management
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Track, filter, dispatch, and intervene across every order stage in real time
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-3.5 w-3.5" />
          <span>Export Filtered CSV</span>
        </Button>
      </div>

      {/* Lifecycle Filter Bar */}
      <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E4DEFF] bg-white p-1.5">
        {STATUS_TABS.map((tab) => {
          const active = statusTab === tab.key;
          const count = statusCounts[tab.key] ?? 0;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusTab(tab.key);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#202035] text-white'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#202035]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  active ? 'text-neutral-300' : 'text-neutral-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search order ID, customer, vendor, or driver..."
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <Select
            value={paymentFilter}
            onValueChange={(v) => {
              setPaymentFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[170px]">
              <SelectValue placeholder="Payment status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payments</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>

          {(search || paymentFilter !== 'all' || statusTab !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setPaymentFilter('all');
                setStatusTab('all');
                setPage(1);
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      {paginated.length === 0 ? (
        <EmptyState
          title="No matching orders"
          description="Try clearing your search query or switching to another order status filter."
          actionLabel="Show All Orders"
          onAction={() => {
            setSearch('');
            setPaymentFilter('all');
            setStatusTab('all');
          }}
        />
      ) : (
        <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead className="text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('totalAmount')}
                    className="inline-flex items-center gap-1 hover:text-[#202035]"
                  >
                    <span>Amount</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Order Status</TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort('createdAt')}
                    className="inline-flex items-center gap-1 hover:text-[#202035]"
                  >
                    <span>Date & Time</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs font-semibold text-[#202035]">
                    {order.orderNumber}
                  </TableCell>
                  <TableCell>
                    <div className="text-xs font-medium text-[#202035]">{order.customerName}</div>
                    <div className="text-[11px] text-neutral-500">{order.serviceArea}</div>
                  </TableCell>
                  <TableCell className="text-xs text-neutral-700">{order.vendorName}</TableCell>
                  <TableCell className="text-xs text-neutral-600">
                    {order.driverName ?? <span className="text-neutral-400">Unassigned</span>}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium tabular-nums">
                    {formatCurrency(order.totalAmount)}
                  </TableCell>
                  <TableCell>
                    <StatusIndicator status={order.paymentStatus} showIcon={false} />
                  </TableCell>
                  <TableCell>
                    <StatusIndicator status={order.status} />
                  </TableCell>
                  <TableCell className="text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                    {formatDateTime(order.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedOrderId(order.id)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Details</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Pagination Footer */}
          <div className="flex items-center justify-between border-t border-[#E4DEFF] px-4 py-3 text-xs text-neutral-500">
            <span className="tabular-nums">
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of{' '}
              {filtered.length} orders
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </Button>
              <span className="px-2 font-mono tabular-nums text-[#202035]">
                {safePage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Slide-Over Sheet */}
      <Sheet open={Boolean(selectedOrder)} onOpenChange={(open) => !open && setSelectedOrderId(null)}>
        <SheetContent className="overflow-y-auto">
          {selectedOrder && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-3">
                  <SheetTitle className="font-mono">{selectedOrder.orderNumber}</SheetTitle>
                  <StatusIndicator status={selectedOrder.status} />
                </div>
                <SheetDescription>
                  Placed {formatDateTime(selectedOrder.createdAt)} · {selectedOrder.serviceArea}
                </SheetDescription>
              </SheetHeader>

              <div className="p-6 space-y-6 text-sm">
                {/* Action Controls */}
                {can('manage_orders') &&
                  selectedOrder.status !== 'delivered' &&
                  selectedOrder.status !== 'cancelled' &&
                  selectedOrder.status !== 'failed_delivery' && (
                    <div className="rounded-lg border border-[#E4DEFF] bg-neutral-50/70 p-4 space-y-3">
                      <div className="text-xs font-semibold text-[#202035]">Operational Actions</div>

                      <div className="flex flex-wrap items-center gap-2">
                        {NEXT_STATUS_FLOW[selectedOrder.status] && (
                          <Button
                            size="sm"
                            onClick={() =>
                              void updateOrderStatus(
                                selectedOrder.id,
                                NEXT_STATUS_FLOW[selectedOrder.status]!
                              )
                            }
                          >
                            Advance to{' '}
                            {NEXT_STATUS_FLOW[selectedOrder.status]!.replace(/_/g, ' ')}
                          </Button>
                        )}

                        {can('cancel_orders') && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-[#DC2626] hover:text-[#DC2626]"
                              onClick={() => setCancelTarget(selectedOrder)}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Cancel Order</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-[#B45309]"
                              onClick={() => setFailTarget(selectedOrder)}
                            >
                              Mark Failed Delivery
                            </Button>
                          </>
                        )}
                      </div>

                      {!selectedOrder.driverId && availableDrivers.length > 0 && (
                        <div className="pt-2 border-t border-[#E4DEFF] space-y-1.5">
                          <label className="text-xs font-medium text-neutral-600 flex items-center gap-1.5">
                            <Truck className="h-3.5 w-3.5" /> Assign Available Driver
                          </label>
                          <Select
                            onValueChange={(driverId) =>
                              void assignDriverToOrder(selectedOrder.id, driverId)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select an available driver..." />
                            </SelectTrigger>
                            <SelectContent>
                              {availableDrivers.map((d) => (
                                <SelectItem key={d.id} value={d.id}>
                                  {d.name} ({d.serviceArea} · ★ {d.rating.toFixed(1)})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  )}

                {/* Parties Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="text-neutral-400">Customer</span>
                    <div className="font-semibold text-[#202035]">{selectedOrder.customerName}</div>
                    <div className="text-neutral-600">{selectedOrder.customerPhone}</div>
                    <div className="text-neutral-500">{selectedOrder.deliveryAddress}</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-neutral-400">Vendor & Courier</span>
                    <div className="font-semibold text-[#202035]">{selectedOrder.vendorName}</div>
                    <div className="text-neutral-600">
                      Driver: {selectedOrder.driverName ?? 'Not assigned yet'}
                    </div>
                    {selectedOrder.driverPhone && (
                      <div className="text-neutral-500">{selectedOrder.driverPhone}</div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Items & Financial Summary */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-[#202035]">Order Items</div>
                  <div className="divide-y divide-neutral-100 rounded-lg border border-[#E4DEFF]">
                    {selectedOrder.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-neutral-500 mr-2">
                            {item.quantity}×
                          </span>
                          <span className="font-medium text-[#202035]">{item.name}</span>
                        </div>
                        <span className="font-mono tabular-nums font-medium">
                          {formatCurrency(item.quantity * item.unitPrice)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-2 text-xs">
                    <div className="flex justify-between text-neutral-600">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">{formatCurrency(selectedOrder.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-neutral-600">
                      <span>Delivery Fee</span>
                      <span className="font-mono tabular-nums">{formatCurrency(selectedOrder.deliveryFee)}</span>
                    </div>
                    <div className="flex justify-between text-neutral-600">
                      <span>Tax</span>
                      <span className="font-mono tabular-nums">{formatCurrency(selectedOrder.tax)}</span>
                    </div>
                    {selectedOrder.discount > 0 && (
                      <div className="flex justify-between text-[#6957F5]">
                        <span>Discount Applied</span>
                        <span className="font-mono tabular-nums">
                          -{formatCurrency(selectedOrder.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#E4DEFF] pt-2 text-sm font-semibold text-[#202035]">
                      <span>Total ({selectedOrder.paymentMethod.replace(/_/g, ' ')})</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(selectedOrder.totalAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-neutral-500">
                      <span>Platform Commission</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(selectedOrder.platformCommission)}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedOrder.cancellationReason && (
                  <div className="rounded-lg border border-red-200 bg-red-50/70 p-3 text-xs text-[#DC2626]">
                    <span className="font-semibold">Incident Note:</span>{' '}
                    {selectedOrder.cancellationReason}
                  </div>
                )}

                <Separator />

                {/* Status Timeline */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#202035]">Fulfillment Timeline</div>
                  <ol className="space-y-3">
                    {selectedOrder.timeline.map((ev, idx) => (
                      <li key={`${ev.status}-${idx}`} className="flex items-start justify-between gap-3 text-xs">
                        <div>
                          <div className="font-medium text-[#202035]">
                            {ev.status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                          </div>
                          <div className="text-[11px] text-neutral-500">
                            {ev.actor}
                            {ev.note ? ` · ${ev.note}` : ''}
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-neutral-400 tabular-nums whitespace-nowrap">
                          {formatDateTime(ev.timestamp)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Destructive Confirm Dialogs */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title={`Cancel order ${cancelTarget?.orderNumber}?`}
        description="This immediately notifies the VEYRA User App and Driver App, halts dispatch, and marks paid bookings for refund processing."
        confirmLabel="Cancel Order"
        onConfirm={async () => {
          if (cancelTarget) {
            await updateOrderStatus(cancelTarget.id, 'cancelled', 'Cancelled by Super Admin');
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(failTarget)}
        onOpenChange={(open) => !open && setFailTarget(null)}
        title={`Mark ${failTarget?.orderNumber} as failed delivery?`}
        description="Failed deliveries are logged for support follow-up and driver payout review."
        confirmLabel="Mark Failed"
        onConfirm={async () => {
          if (failTarget) {
            await updateOrderStatus(
              failTarget.id,
              'failed_delivery',
              'Marked failed delivery by operations administrator'
            );
          }
        }}
      />
    </div>
  );
}
