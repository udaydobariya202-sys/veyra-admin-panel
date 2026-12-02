import { useMemo, useState } from 'react';
import { Ban, CheckCircle2, Eye, Search, Star } from 'lucide-react';
import { useData } from '@/src/contexts/DataContext';
import { usePermissions } from '@/src/hooks/usePermissions';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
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
import { ConfirmDialog } from '@/src/components/shared/ConfirmDialog';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { TableSkeleton } from '@/src/components/shared/LoadingSkeletons';
import { formatCurrency, formatDate, formatRelativeTime } from '@/src/utils/format';
import type { Customer } from '@/src/types';

export function CustomersPage() {
  const { customers, orders, reviews, isLoading, toggleCustomerStatus } = useData();
  const { can } = usePermissions();

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'blocked'>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [blockTarget, setBlockTarget] = useState<Customer | null>(null);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedId) ?? null,
    [customers, selectedId]
  );

  const customerOrders = useMemo(
    () => (selectedCustomer ? orders.filter((o) => o.customerId === selectedCustomer.id) : []),
    [orders, selectedCustomer]
  );

  const customerReviews = useMemo(
    () => (selectedCustomer ? reviews.filter((r) => r.customerId === selectedCustomer.id) : []),
    [reviews, selectedCustomer]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.serviceArea.toLowerCase().includes(q)
      );
    });
  }, [customers, statusFilter, search]);

  if (isLoading) return <TableSkeleton rows={6} cols={6} />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
          Customer Management
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Inspect customer profiles, order histories, submitted reviews, and account standing
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 p-1">
          {(['all', 'active', 'blocked'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === tab
                  ? 'bg-white text-[#202035] shadow-xs'
                  : 'text-neutral-600 hover:text-[#202035]'
              }`}
            >
              {tab === 'all' ? 'All Customers' : tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, email, phone..."
            className="pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No customers matched"
          description="Clear your search filter to see all registered customers."
        />
      ) : (
        <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Zone / Tier</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Lifetime Spend</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Last Order</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell>
                    <div className="text-xs font-semibold text-[#202035]">{customer.name}</div>
                    <div className="text-[11px] text-neutral-500">
                      Joined {formatDate(customer.joinedAt)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-neutral-700">{customer.email}</div>
                    <div className="font-mono text-[11px] text-neutral-500">{customer.phone}</div>
                  </TableCell>
                  <TableCell className="text-xs text-neutral-600">
                    {customer.serviceArea} · <span className="font-medium text-[#202035]">{customer.loyaltyTier}</span>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {customer.totalOrders}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium tabular-nums">
                    {formatCurrency(customer.totalSpent)}
                  </TableCell>
                  <TableCell>
                    <StatusIndicator status={customer.status} />
                  </TableCell>
                  <TableCell className="text-right text-xs text-neutral-500 tabular-nums">
                    {formatRelativeTime(customer.lastOrderAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedId(customer.id)}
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

      {/* Customer Profile Sheet */}
      <Sheet open={Boolean(selectedCustomer)} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent className="overflow-y-auto">
          {selectedCustomer && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-3">
                  <SheetTitle>{selectedCustomer.name}</SheetTitle>
                  <StatusIndicator status={selectedCustomer.status} />
                </div>
                <SheetDescription>
                  {selectedCustomer.email} · {selectedCustomer.phone}
                </SheetDescription>
              </SheetHeader>

              <div className="p-6 space-y-5">
                {can('block_customers') && (
                  <div>
                    <Button
                      size="sm"
                      variant={selectedCustomer.status === 'active' ? 'destructive' : 'default'}
                      onClick={() => setBlockTarget(selectedCustomer)}
                    >
                      {selectedCustomer.status === 'active' ? (
                        <>
                          <Ban className="h-3.5 w-3.5" />
                          <span>Block Customer Account</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Unblock Customer Account</span>
                        </>
                      )}
                    </Button>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg border border-[#E4DEFF] p-3">
                    <span className="text-neutral-500">Total Orders</span>
                    <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                      {selectedCustomer.totalOrders}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E4DEFF] p-3">
                    <span className="text-neutral-500">Total Spent</span>
                    <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                      {formatCurrency(selectedCustomer.totalSpent)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E4DEFF] p-3">
                    <span className="text-neutral-500">Avg Order</span>
                    <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                      {formatCurrency(selectedCustomer.averageOrderValue)}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-neutral-600 rounded-lg border border-[#E4DEFF] p-3.5 space-y-1">
                  <div className="text-neutral-400">Default Delivery Address</div>
                  <div className="font-medium text-[#202035]">{selectedCustomer.defaultAddress}</div>
                  <div className="text-neutral-500">
                    Zone: {selectedCustomer.serviceArea} · Tier: {selectedCustomer.loyaltyTier}
                  </div>
                </div>

                <Tabs defaultValue="orders">
                  <TabsList className="w-full">
                    <TabsTrigger value="orders" className="flex-1">
                      Orders ({customerOrders.length})
                    </TabsTrigger>
                    <TabsTrigger value="activity" className="flex-1">
                      Activity
                    </TabsTrigger>
                    <TabsTrigger value="reviews" className="flex-1">
                      Reviews ({customerReviews.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="orders" className="space-y-2.5">
                    {customerOrders.length === 0 ? (
                      <div className="text-xs text-neutral-500 py-6 text-center">
                        No recent orders in current window.
                      </div>
                    ) : (
                      customerOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="flex items-center justify-between rounded-lg border border-[#E4DEFF] px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <div className="font-mono font-semibold text-[#202035]">
                              {ord.orderNumber}
                            </div>
                            <div className="text-[11px] text-neutral-500">
                              {ord.vendorName} · {formatDate(ord.createdAt)}
                            </div>
                          </div>
                          <div className="text-right space-y-0.5">
                            <div className="font-mono font-medium tabular-nums">
                              {formatCurrency(ord.totalAmount)}
                            </div>
                            <StatusIndicator status={ord.status} showIcon={false} />
                          </div>
                        </div>
                      ))
                    )}
                  </TabsContent>

                  <TabsContent value="activity" className="space-y-3">
                    {selectedCustomer.recentActivity.map((act) => (
                      <div key={act.id} className="flex items-start justify-between gap-3 border-b border-neutral-100 pb-2.5 text-xs">
                        <span className="text-neutral-700">{act.description}</span>
                        <span className="text-[11px] text-neutral-400 tabular-nums whitespace-nowrap">
                          {formatRelativeTime(act.timestamp)}
                        </span>
                      </div>
                    ))}
                  </TabsContent>

                  <TabsContent value="reviews" className="space-y-2.5">
                    {customerReviews.length === 0 ? (
                      <div className="text-xs text-neutral-500 py-6 text-center">
                        No reviews submitted by this customer.
                      </div>
                    ) : (
                      customerReviews.map((rev) => (
                        <div key={rev.id} className="rounded-lg border border-[#E4DEFF] p-3 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#202035]">{rev.targetName}</span>
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Star className="h-3 w-3 text-[#B45309] fill-[#B45309]" />
                              {rev.rating}.0
                            </span>
                          </div>
                          <p className="text-neutral-600">{rev.comment}</p>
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

      <ConfirmDialog
        open={Boolean(blockTarget)}
        onOpenChange={(open) => !open && setBlockTarget(null)}
        title={
          blockTarget?.status === 'active'
            ? `Block ${blockTarget.name}?`
            : `Unblock ${blockTarget?.name}?`
        }
        description={
          blockTarget?.status === 'active'
            ? 'Blocked customers cannot place new orders or redeem promotions until reinstated.'
            : 'Restores full customer ordering access immediately.'
        }
        confirmLabel={blockTarget?.status === 'active' ? 'Block Customer' : 'Unblock Customer'}
        variant={blockTarget?.status === 'active' ? 'destructive' : 'default'}
        onConfirm={async () => {
          if (blockTarget) await toggleCustomerStatus(blockTarget.id);
        }}
      />
    </div>
  );
}
