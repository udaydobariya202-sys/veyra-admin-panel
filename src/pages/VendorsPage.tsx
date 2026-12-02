import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Eye,
  FileText,
  Pencil,
  Plus,
  Search,
  Star,
  XCircle,
} from 'lucide-react';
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
import { ConfirmDialog } from '@/src/components/shared/ConfirmDialog';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { TableSkeleton } from '@/src/components/shared/LoadingSkeletons';
import { formatCurrency, formatDate, formatNumber } from '@/src/utils/format';
import type { Vendor, VendorStatus } from '@/src/types';

interface VendorFormState {
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  cuisineType: string;
  address: string;
  serviceArea: string;
  commissionRate: string;
  avgPrepMinutes: string;
}

const EMPTY_FORM: VendorFormState = {
  name: '',
  ownerName: '',
  email: '',
  phone: '',
  cuisineType: 'Healthy Bowls & Salads',
  address: '',
  serviceArea: 'Downtown Core',
  commissionRate: '18',
  avgPrepMinutes: '15',
};

export function VendorsPage() {
  const {
    vendors,
    orders,
    serviceAreas,
    isLoading,
    createVendor,
    updateVendor,
    setVendorStatus,
    verifyVendorDocument,
  } = useData();
  const { can } = usePermissions();

  const [statusFilter, setStatusFilter] = useState<'all' | VendorStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [form, setForm] = useState<VendorFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    vendor: Vendor;
    nextStatus: VendorStatus;
    title: string;
    description: string;
    confirmLabel: string;
    variant: 'destructive' | 'default';
  } | null>(null);

  const selectedVendor = useMemo(
    () => vendors.find((v) => v.id === selectedVendorId) ?? null,
    [vendors, selectedVendorId]
  );

  const vendorOrders = useMemo(
    () => (selectedVendor ? orders.filter((o) => o.vendorId === selectedVendor.id) : []),
    [orders, selectedVendor]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vendors.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q) ||
        v.cuisineType.toLowerCase().includes(q) ||
        v.serviceArea.toLowerCase().includes(q)
      );
    });
  }, [vendors, statusFilter, search]);

  const openAddDialog = () => {
    setEditingVendor(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditDialog = (vendor: Vendor) => {
    setEditingVendor(vendor);
    setForm({
      name: vendor.name,
      ownerName: vendor.ownerName,
      email: vendor.email,
      phone: vendor.phone,
      cuisineType: vendor.cuisineType,
      address: vendor.address,
      serviceArea: vendor.serviceArea,
      commissionRate: String(vendor.commissionRate),
      avgPrepMinutes: String(vendor.avgPrepMinutes),
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name.trim() || !form.ownerName.trim() || !form.email.includes('@')) {
      setFormError('Please enter a valid kitchen name, owner name, and business email.');
      return;
    }
    const commission = Number(form.commissionRate);
    const prep = Number(form.avgPrepMinutes);
    if (Number.isNaN(commission) || commission < 0 || commission > 45) {
      setFormError('Commission rate must be between 0% and 45%.');
      return;
    }

    if (editingVendor) {
      await updateVendor(editingVendor.id, {
        name: form.name.trim(),
        ownerName: form.ownerName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        cuisineType: form.cuisineType.trim(),
        address: form.address.trim(),
        serviceArea: form.serviceArea,
        commissionRate: commission,
        avgPrepMinutes: Number.isNaN(prep) ? 15 : prep,
      });
    } else {
      await createVendor({
        name: form.name.trim(),
        ownerName: form.ownerName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        cuisineType: form.cuisineType.trim(),
        address: form.address.trim(),
        serviceArea: form.serviceArea,
        commissionRate: commission,
        avgPrepMinutes: Number.isNaN(prep) ? 15 : prep,
        status: 'pending_approval',
        verificationStatus: 'pending',
      });
    }
    setFormOpen(false);
  };

  if (isLoading) return <TableSkeleton rows={7} cols={7} />;

  const counts = {
    all: vendors.length,
    active: vendors.filter((v) => v.status === 'active').length,
    pending_approval: vendors.filter((v) => v.status === 'pending_approval').length,
    suspended: vendors.filter((v) => v.status === 'suspended').length,
  };

  const perfChartData = vendors
    .filter((v) => v.totalRevenue > 0)
    .slice(0, 6)
    .map((v) => ({
      name: v.name.split(' ')[0],
      revenue: Math.round(v.totalRevenue),
      commission: Math.round(v.totalRevenue * (v.commissionRate / 100)),
    }));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Vendor Management
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Onboard partner kitchens, verify compliance documents, and manage commissions synced with the Vendor App
          </p>
        </div>
        {can('manage_vendors') && (
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4" />
            <span>Add New Vendor</span>
          </Button>
        )}
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Registered Vendors</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums">{counts.all}</div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Active Kitchens</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#6957F5]">
            {counts.active}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Pending Approval</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#B45309]">
            {counts.pending_approval}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Suspended</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#DC2626]">
            {counts.suspended}
          </div>
        </div>
      </div>

      {/* Vendor Revenue & Commission Chart */}
      <div className="rounded-xl border border-[#E4DEFF] bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#202035]">Vendor Revenue & Commission Analytics</h3>
            <p className="text-xs text-neutral-500">Cumulative gross revenue vs platform commission by vendor</p>
          </div>
        </div>
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={perfChartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: '#6B7280' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#fff', borderColor: '#E5E7EB', borderRadius: '8px', fontSize: '12px' }}
                formatter={(v: unknown) => formatCurrency(Number(v))}
              />
              <Bar dataKey="revenue" name="Gross Revenue" fill="#6957F5" radius={[4, 4, 0, 0]} maxBarSize={32} />
              <Bar dataKey="commission" name="Commission" fill="#202035" radius={[4, 4, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 p-1 overflow-x-auto">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'active', label: 'Active' },
              { key: 'pending_approval', label: 'Pending Approval' },
              { key: 'suspended', label: 'Suspended' },
              { key: 'rejected', label: 'Rejected' },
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
            placeholder="Search kitchen, owner, cuisine..."
            className="pl-9"
          />
        </div>
      </div>

      {/* Vendor Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No vendors match your filters"
          description="Adjust your search query or register a new partner kitchen."
          actionLabel={can('manage_vendors') ? 'Add New Vendor' : undefined}
          onAction={can('manage_vendors') ? openAddDialog : undefined}
        />
      ) : (
        <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor</TableHead>
                <TableHead>Service Area</TableHead>
                <TableHead>Verification</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Rating</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Revenue / Comm.</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((vendor) => (
                <TableRow key={vendor.id}>
                  <TableCell>
                    <div className="text-xs font-semibold text-[#202035]">{vendor.name}</div>
                    <div className="text-[11px] text-neutral-500">
                      {vendor.ownerName} · {vendor.cuisineType}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-neutral-600">{vendor.serviceArea}</TableCell>
                  <TableCell>
                    <StatusIndicator status={vendor.verificationStatus} />
                  </TableCell>
                  <TableCell>
                    <StatusIndicator status={vendor.status} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {vendor.rating > 0 ? (
                      <span className="inline-flex items-center gap-1 justify-end">
                        <Star className="h-3 w-3 text-[#B45309] fill-[#B45309]" />
                        {vendor.rating.toFixed(1)}
                      </span>
                    ) : (
                      <span className="text-neutral-400">New</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {formatNumber(vendor.totalOrders)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="font-mono text-xs font-medium tabular-nums">
                      {formatCurrency(vendor.totalRevenue)}
                    </div>
                    <div className="font-mono text-[11px] text-neutral-400 tabular-nums">
                      {vendor.commissionRate}% fee
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedVendorId(vendor.id)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Inspect</span>
                      </Button>
                      {can('manage_vendors') && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${vendor.name}`}
                          onClick={() => openEditDialog(vendor)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Vendor Detail Sheet */}
      <Sheet open={Boolean(selectedVendor)} onOpenChange={(open) => !open && setSelectedVendorId(null)}>
        <SheetContent className="overflow-y-auto">
          {selectedVendor && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-3">
                  <SheetTitle>{selectedVendor.name}</SheetTitle>
                  <StatusIndicator status={selectedVendor.status} />
                </div>
                <SheetDescription>
                  {selectedVendor.cuisineType} · {selectedVendor.address} · Joined{' '}
                  {formatDate(selectedVendor.joinedAt)}
                </SheetDescription>
              </SheetHeader>

              <div className="p-6 space-y-5">
                {/* Action Bar */}
                {can('manage_vendors') && (
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedVendor.status === 'pending_approval' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() =>
                            setConfirmAction({
                              vendor: selectedVendor,
                              nextStatus: 'active',
                              title: `Approve ${selectedVendor.name}?`,
                              description:
                                'Approving activates this fleet partner across the VEYRA User App and Driver App immediately.',
                              confirmLabel: 'Approve & Activate',
                              variant: 'default',
                            })
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve Application</span>
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() =>
                            setConfirmAction({
                              vendor: selectedVendor,
                              nextStatus: 'rejected',
                              title: `Reject ${selectedVendor.name}?`,
                              description:
                                'The applicant will be notified via email that their onboarding application was rejected.',
                              confirmLabel: 'Reject Application',
                              variant: 'destructive',
                            })
                          }
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </Button>
                      </>
                    )}

                    {selectedVendor.status === 'active' && can('suspend_vendors') && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-[#DC2626] hover:text-[#DC2626]"
                        onClick={() =>
                          setConfirmAction({
                            vendor: selectedVendor,
                            nextStatus: 'suspended',
                            title: `Suspend ${selectedVendor.name}?`,
                            description:
                              'Suspending takes this kitchen offline immediately and pauses incoming customer orders.',
                            confirmLabel: 'Suspend Vendor',
                            variant: 'destructive',
                          })
                        }
                      >
                        Suspend Vendor
                      </Button>
                    )}

                    {(selectedVendor.status === 'suspended' || selectedVendor.status === 'rejected') && (
                      <Button
                        size="sm"
                        onClick={() =>
                          setConfirmAction({
                            vendor: selectedVendor,
                            nextStatus: 'active',
                            title: `Reactivate ${selectedVendor.name}?`,
                            description: 'This fleet partner will regain active status on the VEYRA platform.',
                            confirmLabel: 'Activate Vendor',
                            variant: 'default',
                          })
                        }
                      >
                        Activate Vendor
                      </Button>
                    )}

                    <Button variant="outline" size="sm" onClick={() => openEditDialog(selectedVendor)}>
                      Edit Details
                    </Button>
                  </div>
                )}

                <Tabs defaultValue="overview">
                  <TabsList className="w-full">
                    <TabsTrigger value="overview" className="flex-1">Overview</TabsTrigger>
                    <TabsTrigger value="documents" className="flex-1">
                      Documents ({selectedVendor.documents.length})
                    </TabsTrigger>
                    <TabsTrigger value="orders" className="flex-1">
                      Orders ({vendorOrders.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-lg border border-[#E4DEFF] p-3">
                        <span className="text-neutral-500">Total Revenue</span>
                        <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                          {formatCurrency(selectedVendor.totalRevenue)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#E4DEFF] p-3">
                        <span className="text-neutral-500">Platform Commission ({selectedVendor.commissionRate}%)</span>
                        <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#6957F5]">
                          {formatCurrency(
                            selectedVendor.totalRevenue * (selectedVendor.commissionRate / 100)
                          )}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#E4DEFF] p-3">
                        <span className="text-neutral-500">Avg Prep Time</span>
                        <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                          {selectedVendor.avgPrepMinutes} min
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#E4DEFF] p-3">
                        <span className="text-neutral-500">Acceptance Rate</span>
                        <div className="mt-1 font-mono text-base font-semibold tabular-nums">
                          {selectedVendor.acceptanceRate.toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs border-t border-neutral-100 pt-3">
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Owner / Manager</span>
                        <span className="font-medium text-[#202035]">{selectedVendor.ownerName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Email</span>
                        <span className="font-medium text-[#202035]">{selectedVendor.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Phone</span>
                        <span className="font-mono text-[#202035]">{selectedVendor.phone}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Service Area</span>
                        <span className="font-medium text-[#202035]">{selectedVendor.serviceArea}</span>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="documents" className="space-y-3">
                    {selectedVendor.documents.map((doc) => (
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
                        {can('manage_vendors') && doc.status !== 'verified' && (
                          <div className="flex items-center gap-2 pt-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void verifyVendorDocument(selectedVendor.id, doc.id, 'verified')
                              }
                            >
                              Verify Document
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-[#DC2626]"
                              onClick={() =>
                                void verifyVendorDocument(selectedVendor.id, doc.id, 'rejected')
                              }
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </TabsContent>

                  <TabsContent value="orders" className="space-y-2.5">
                    {vendorOrders.length === 0 ? (
                      <div className="text-xs text-neutral-500 py-6 text-center">
                        No recent orders recorded for this kitchen yet.
                      </div>
                    ) : (
                      vendorOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="flex items-center justify-between rounded-lg border border-[#E4DEFF] px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <div className="font-mono font-semibold text-[#202035]">
                              {ord.orderNumber}
                            </div>
                            <div className="text-[11px] text-neutral-500">
                              {ord.customerName} · {formatDate(ord.createdAt)}
                            </div>
                          </div>
                          <div className="text-right space-y-0.5">
                            <div className="font-mono font-semibold tabular-nums">
                              {formatCurrency(ord.totalAmount)}
                            </div>
                            <StatusIndicator status={ord.status} showIcon={false} />
                          </div>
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

      {/* Add / Edit Vendor Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingVendor ? 'Edit Vendor Profile' : 'Register New Vendor'}</DialogTitle>
            <DialogDescription>
              {editingVendor
                ? 'Update kitchen contact details, service area, and commission terms.'
                : 'Add a fleet partner to the VEYRA onboarding queue.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleSaveForm(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="v-name">Kitchen / Restaurant Name</Label>
                <Input
                  id="v-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Harvest Table Grill"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-owner">Owner Name</Label>
                <Input
                  id="v-owner"
                  value={form.ownerName}
                  onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
                  placeholder="Full legal name"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-email">Business Email</Label>
                <Input
                  id="v-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="ops@restaurant.com"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-phone">Phone</Label>
                <Input
                  id="v-phone"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+1 (415) 555-0142"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-cuisine">Cuisine Type</Label>
                <Input
                  id="v-cuisine"
                  value={form.cuisineType}
                  onChange={(e) => setForm((f) => ({ ...f, cuisineType: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Service Area</Label>
                <Select
                  value={form.serviceArea}
                  onValueChange={(val) => setForm((f) => ({ ...f, serviceArea: val }))}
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
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="v-address">Street Address</Label>
                <Input
                  id="v-address"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="1200 Market St, Suite 200"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-comm">Commission Rate (%)</Label>
                <Input
                  id="v-comm"
                  type="number"
                  min={0}
                  max={45}
                  step="0.5"
                  value={form.commissionRate}
                  onChange={(e) => setForm((f) => ({ ...f, commissionRate: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-prep">Avg Prep Time (min)</Label>
                <Input
                  id="v-prep"
                  type="number"
                  min={5}
                  max={90}
                  value={form.avgPrepMinutes}
                  onChange={(e) => setForm((f) => ({ ...f, avgPrepMinutes: e.target.value }))}
                  required
                />
              </div>
            </div>

            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#DC2626]">
                {formError}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingVendor ? 'Save Changes' : 'Register Vendor'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Status Dialog */}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={confirmAction?.title ?? ''}
        description={confirmAction?.description ?? ''}
        confirmLabel={confirmAction?.confirmLabel ?? 'Confirm'}
        variant={confirmAction?.variant ?? 'destructive'}
        onConfirm={async () => {
          if (confirmAction) {
            await setVendorStatus(confirmAction.vendor.id, confirmAction.nextStatus);
          }
        }}
      />
    </div>
  );
}
