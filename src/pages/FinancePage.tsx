import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Download, Search, XCircle } from 'lucide-react';
import { useData } from '@/src/contexts/DataContext';
import { usePermissions } from '@/src/hooks/usePermissions';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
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
import { exportToCsv } from '@/src/utils/exportCsv';
import { formatCompactCurrency, formatCurrency, formatDateTime } from '@/src/utils/format';
import type { DateRangeKey, PayoutRecord, RefundRequest } from '@/src/types';

export function FinancePage() {
  const {
    transactions,
    payouts,
    refunds,
    vendors,
    drivers,
    isLoading,
    approvePayout,
    resolveRefund,
  } = useData();
  const { can } = usePermissions();

  const [range, setRange] = useState<DateRangeKey>('30d');
  const [search, setSearch] = useState('');
  const [payoutTarget, setPayoutTarget] = useState<PayoutRecord | null>(null);
  const [refundAction, setRefundAction] = useState<{
    refund: RefundRequest;
    decision: 'approved' | 'rejected';
  } | null>(null);

  const rangeFactor = range === 'today' ? 0.04 : range === '7d' ? 0.25 : range === '30d' ? 1 : 2.9;

  const totals = useMemo(() => {
    const grossVendorRev = vendors.reduce((s, v) => s + v.totalRevenue, 0);
    const totalPlatformRevenue = grossVendorRev * rangeFactor;
    const platformCommission =
      vendors.reduce((s, v) => s + v.totalRevenue * (v.commissionRate / 100), 0) * rangeFactor;
    const driverEarnings = drivers.reduce((s, d) => s + d.totalEarnings, 0) * rangeFactor;
    const vendorEarnings = Math.max(0, totalPlatformRevenue - platformCommission);
    const pendingPayoutTotal = payouts
      .filter((p) => p.status === 'pending')
      .reduce((s, p) => s + p.netPayout, 0);
    const completedPayoutTotal = payouts
      .filter((p) => p.status === 'completed')
      .reduce((s, p) => s + p.netPayout, 0);

    return {
      totalPlatformRevenue,
      vendorEarnings,
      driverEarnings,
      platformCommission,
      pendingPayoutTotal,
      completedPayoutTotal,
    };
  }, [vendors, drivers, payouts, rangeFactor]);

  const splitChartData = [
    { name: 'Wk 1', vendor: Math.round(totals.vendorEarnings * 0.22), driver: Math.round(totals.driverEarnings * 0.23), commission: Math.round(totals.platformCommission * 0.22) },
    { name: 'Wk 2', vendor: Math.round(totals.vendorEarnings * 0.25), driver: Math.round(totals.driverEarnings * 0.24), commission: Math.round(totals.platformCommission * 0.25) },
    { name: 'Wk 3', vendor: Math.round(totals.vendorEarnings * 0.26), driver: Math.round(totals.driverEarnings * 0.26), commission: Math.round(totals.platformCommission * 0.26) },
    { name: 'Wk 4', vendor: Math.round(totals.vendorEarnings * 0.27), driver: Math.round(totals.driverEarnings * 0.27), commission: Math.round(totals.platformCommission * 0.27) },
  ];

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (!q) return true;
      return (
        t.reference.toLowerCase().includes(q) ||
        t.counterparty.toLowerCase().includes(q) ||
        (t.orderNumber?.toLowerCase().includes(q) ?? false) ||
        t.type.toLowerCase().includes(q)
      );
    });
  }, [transactions, search]);

  const pendingPayouts = payouts.filter((p) => p.status === 'pending' || p.status === 'processing');
  const completedPayouts = payouts.filter((p) => p.status === 'completed');

  const handleDownloadReport = () => {
    exportToCsv(
      `veyra-financial-report-${range}.csv`,
      transactions.map((t) => ({
        Reference: t.reference,
        Order: t.orderNumber ?? '-',
        Type: t.type,
        Counterparty: t.counterparty,
        GrossAmount: t.amount,
        PlatformFee: t.platformFee,
        NetAmount: t.netAmount,
        Status: t.status,
        Method: t.method,
        Timestamp: t.createdAt,
      }))
    );
  };

  if (isLoading) return <TableSkeleton rows={7} cols={7} />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Financial Management & Settlements
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Track platform revenue, commission splits, vendor and driver payouts, refunds, and ledger exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E4DEFF] bg-white p-1">
            {(['today', '7d', '30d', '90d'] as DateRangeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors ${
                  range === key ? 'bg-[#202035] text-white' : 'text-neutral-600 hover:text-[#202035]'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={handleDownloadReport}>
            <Download className="h-3.5 w-3.5" />
            <span>Download Report (CSV)</span>
          </Button>
        </div>
      </div>

      {/* Financial KPI Grid */}
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Platform Revenue</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums">
            {formatCompactCurrency(totals.totalPlatformRevenue)}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Vendor Earnings</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums">
            {formatCompactCurrency(totals.vendorEarnings)}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Driver Earnings</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums">
            {formatCompactCurrency(totals.driverEarnings)}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Platform Commission</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#6957F5]">
            {formatCompactCurrency(totals.platformCommission)}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Pending Payouts</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#B45309]">
            {formatCurrency(totals.pendingPayoutTotal)}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4DEFF] bg-white p-4">
          <span className="text-xs text-neutral-500">Completed Payouts</span>
          <div className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#6957F5]">
            {formatCurrency(totals.completedPayoutTotal)}
          </div>
        </div>
      </div>

      {/* Revenue Split Analytics */}
      <div className="rounded-xl border border-[#E4DEFF] bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#202035]">Settlement & Commission Breakdown</h3>
            <p className="text-xs text-neutral-500">Vendor payouts, courier disbursements, and net commission</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#6957F5]" /> Vendor Share
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#202035]" /> Commission
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#64748B]" /> Driver Earnings
            </span>
          </div>
        </div>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={splitChartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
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
                formatter={(val: unknown) => formatCurrency(Number(val))}
              />
              <Bar dataKey="vendor" name="Vendor Share" fill="#6957F5" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="commission" name="Platform Commission" fill="#202035" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="driver" name="Driver Earnings" fill="#64748B" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Finance Operations Tabs */}
      <Tabs defaultValue="transactions">
        <TabsList>
          <TabsTrigger value="transactions">
            Transaction History ({transactions.length})
          </TabsTrigger>
          <TabsTrigger value="pending-payouts">
            Pending Payouts ({pendingPayouts.length})
          </TabsTrigger>
          <TabsTrigger value="completed-payouts">
            Completed Payouts ({completedPayouts.length})
          </TabsTrigger>
          <TabsTrigger value="refunds">
            Refund Management ({refunds.length})
          </TabsTrigger>
        </TabsList>

        {/* Transactions */}
        <TabsContent value="transactions" className="space-y-3">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, order ID, counterparty..."
              className="pl-9"
            />
          </div>
          <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Counterparty</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Gross</TableHead>
                  <TableHead className="text-right">Platform Fee</TableHead>
                  <TableHead className="text-right">Net</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.map((txn) => (
                  <TableRow key={txn.id}>
                    <TableCell>
                      <div className="font-mono text-xs font-semibold">{txn.reference}</div>
                      {txn.orderNumber && (
                        <div className="font-mono text-[11px] text-neutral-400">{txn.orderNumber}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs capitalize text-neutral-600">
                      {txn.type.replace(/_/g, ' ')}
                    </TableCell>
                    <TableCell className="text-xs font-medium">{txn.counterparty}</TableCell>
                    <TableCell className="text-xs text-neutral-500">{txn.method}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {formatCurrency(txn.amount)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-neutral-500">
                      {formatCurrency(txn.platformFee)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono text-xs font-semibold tabular-nums ${
                        txn.netAmount < 0 ? 'text-[#DC2626]' : 'text-[#202035]'
                      }`}
                    >
                      {formatCurrency(txn.netAmount)}
                    </TableCell>
                    <TableCell>
                      <StatusIndicator status={txn.status} />
                    </TableCell>
                    <TableCell className="text-right text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(txn.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Pending Payouts */}
        <TabsContent value="pending-payouts">
          {pendingPayouts.length === 0 ? (
            <EmptyState
              title="All payouts settled"
              description="There are no pending vendor or driver payout disbursements awaiting approval."
            />
          ) : (
            <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Cycle</TableHead>
                    <TableHead className="text-right">Orders</TableHead>
                    <TableHead className="text-right">Gross</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead className="text-right">Net Payout</TableHead>
                    <TableHead>Bank</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingPayouts.map((po) => (
                    <TableRow key={po.id}>
                      <TableCell>
                        <div className="text-xs font-semibold">{po.recipientName}</div>
                        <div className="text-[11px] text-neutral-500 capitalize">{po.recipientType}</div>
                      </TableCell>
                      <TableCell className="text-xs text-neutral-600">{po.period}</TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">{po.orderCount}</TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {formatCurrency(po.grossAmount)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums text-neutral-500">
                        {formatCurrency(po.commissionDeducted)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-[#6957F5]">
                        {formatCurrency(po.netPayout)}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-neutral-500">
                        •••• {po.bankAccountLast4}
                      </TableCell>
                      <TableCell className="text-right">
                        {can('approve_payouts') ? (
                          <Button size="sm" onClick={() => setPayoutTarget(po)}>
                            Release Payout
                          </Button>
                        ) : (
                          <span className="text-xs text-neutral-400">Super Admin required</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Completed Payouts */}
        <TabsContent value="completed-payouts">
          <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Cycle</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Net Settled</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Completed At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {completedPayouts.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell>
                      <div className="text-xs font-semibold">{po.recipientName}</div>
                      <div className="text-[11px] text-neutral-500 capitalize">
                        {po.recipientType} · •••• {po.bankAccountLast4}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-neutral-600">{po.period}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">{po.orderCount}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                      {formatCurrency(po.netPayout)}
                    </TableCell>
                    <TableCell>
                      <StatusIndicator status={po.status} />
                    </TableCell>
                    <TableCell className="text-right text-xs text-neutral-500 tabular-nums">
                      {po.completedAt ? formatDateTime(po.completedAt) : '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Refunds */}
        <TabsContent value="refunds">
          <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer / Vendor</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {refunds.map((ref) => (
                  <TableRow key={ref.id}>
                    <TableCell className="font-mono text-xs font-semibold">{ref.orderNumber}</TableCell>
                    <TableCell>
                      <div className="text-xs font-medium">{ref.customerName}</div>
                      <div className="text-[11px] text-neutral-500">{ref.vendorName}</div>
                    </TableCell>
                    <TableCell className="text-xs text-neutral-600 max-w-xs">{ref.reason}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                      {formatCurrency(ref.amount)}
                    </TableCell>
                    <TableCell>
                      <StatusIndicator status={ref.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {ref.status === 'pending' && can('process_refunds') ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            onClick={() => setRefundAction({ refund: ref, decision: 'approved' })}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Approve</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setRefundAction({ refund: ref, decision: 'rejected' })}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Reject</span>
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-neutral-400">
                          {ref.resolvedBy ? `By ${ref.resolvedBy}` : 'Closed'}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={Boolean(payoutTarget)}
        onOpenChange={(open) => !open && setPayoutTarget(null)}
        title={`Release ${payoutTarget ? formatCurrency(payoutTarget.netPayout) : ''} to ${payoutTarget?.recipientName}?`}
        description={`This initiates settlement to bank account ending in ${payoutTarget?.bankAccountLast4} for ${payoutTarget?.period} and records a permanent ledger entry.`}
        confirmLabel="Release Funds"
        variant="default"
        onConfirm={async () => {
          if (payoutTarget) await approvePayout(payoutTarget.id);
        }}
      />

      <ConfirmDialog
        open={Boolean(refundAction)}
        onOpenChange={(open) => !open && setRefundAction(null)}
        title={
          refundAction?.decision === 'approved'
            ? `Approve refund of ${formatCurrency(refundAction.refund.amount)}?`
            : `Reject refund for ${refundAction?.refund.orderNumber}?`
        }
        description={
          refundAction?.decision === 'approved'
            ? `Refunds ${refundAction.refund.customerName} back to their original payment method.`
            : 'Marks the refund claim as rejected and notifies customer support.'
        }
        confirmLabel={refundAction?.decision === 'approved' ? 'Issue Refund' : 'Reject Refund'}
        variant={refundAction?.decision === 'approved' ? 'default' : 'destructive'}
        onConfirm={async () => {
          if (refundAction) {
            await resolveRefund(refundAction.refund.id, refundAction.decision);
          }
        }}
      />
    </div>
  );
}
