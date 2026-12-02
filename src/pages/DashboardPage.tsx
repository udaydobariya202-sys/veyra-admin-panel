import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Download } from 'lucide-react';
import { useData } from '@/src/contexts/DataContext';
import { useRealtimeFeed } from '@/src/hooks/useRealtimeFeed';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { StatusIndicator } from '@/src/components/shared/StatusIndicator';
import { DashboardSkeleton } from '@/src/components/shared/LoadingSkeletons';
import { DispatchMapCanvas } from '@/src/components/shared/DispatchMapCanvas';
import { exportToCsv } from '@/src/utils/exportCsv';
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatRelativeTime,
} from '@/src/utils/format';
import type { DateRangeKey, PageRouteId } from '@/src/types';

interface DashboardPageProps {
  onNavigate: (route: PageRouteId) => void;
}

const DATE_RANGES: { key: DateRangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: '90d', label: '90 Days' },
];

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const {
    isLoading,
    orders,
    drivers,
    auditLogs,
    getAnalytics,
    lastSyncedAt,
    nudgeSandboxDriverLocations,
  } = useData();
  const { isLiveSocketConfigured, status: wsStatus } = useRealtimeFeed();
  const [dateRange, setDateRange] = useState<DateRangeKey>('7d');

  const analytics = useMemo(() => getAnalytics(dateRange), [getAnalytics, dateRange]);

  const activeDeliveries = useMemo(
    () =>
      orders.filter((o) =>
        ['accepted', 'preparing', 'ready_for_pickup', 'assigned_to_driver', 'picked_up'].includes(
          o.status
        )
      ),
    [orders]
  );

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const kpiCards = [
    { label: 'Total Ride Bookings', value: formatNumber(analytics.kpis.totalOrders), sub: `Range: ${dateRange.toUpperCase()}` },
    { label: "Today's Rides", value: formatNumber(analytics.kpis.todaysOrders), sub: 'Current 24h cycle', accent: true },
    { label: 'Total Ride Revenue', value: formatCompactCurrency(analytics.kpis.totalRevenue), sub: 'Gross booking value' },
    { label: "Today's Revenue", value: formatCurrency(analytics.kpis.todaysRevenue), sub: 'Settled & pending', accent: true },
    { label: 'Active Fleet Partners', value: formatNumber(analytics.kpis.activeVendors), sub: 'Accepting rides now' },
    { label: 'Registered Partners', value: formatNumber(analytics.kpis.totalRegisteredVendors), sub: 'Total fleet operators' },
    { label: 'Active Drivers', value: formatNumber(analytics.kpis.activeDrivers), sub: 'Verified driver roster' },
    { label: 'Available Drivers', value: formatNumber(analytics.kpis.availableDrivers), sub: 'Ready for dispatch', accent: true },
    { label: 'Total Passengers', value: formatNumber(analytics.kpis.totalCustomers), sub: 'Registered accounts' },
    { label: 'Pending Rides', value: formatNumber(analytics.kpis.pendingOrders), sub: 'In active lifecycle', warn: true },
    { label: 'Completed Rides', value: formatNumber(analytics.kpis.completedDeliveries), sub: 'Fulfilled on platform' },
    { label: 'Cancelled Rides', value: formatNumber(analytics.kpis.cancelledOrders), sub: 'Cancelled or failed', danger: true },
  ];

  const handleExportSummary = () => {
    exportToCsv(
      `veyra-summary-${dateRange}.csv`,
      analytics.revenueSeries.map((row) => ({
        Period: row.label,
        RevenueUSD: row.revenue,
        CommissionUSD: row.commission,
        RideBookings: row.orders,
      }))
    );
  };

  return (
    <div className="space-y-6">
      {/* Toolbar Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Operations Overview
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Last refreshed {formatRelativeTime(lastSyncedAt)}
            <span aria-hidden="true"> · </span>
            {isLiveSocketConfigured
              ? `Real-time stream: ${wsStatus}`
              : 'Sandbox dataset active (connect VITE_API_BASE_URL for live production telemetry)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E4DEFF] bg-white p-1">
            {DATE_RANGES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setDateRange(item.key)}
                className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  dateRange === item.key
                    ? 'bg-[#202035] text-white'
                    : 'text-neutral-600 hover:text-[#202035]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={handleExportSummary}>
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {/* 12-Metric Unified KPI Strip (Single Elevation Hairline Grid) */}
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#E4DEFF] bg-white p-4 flex flex-col justify-between"
          >
            <span className="text-xs font-medium text-neutral-500">{kpi.label}</span>
            <div
              className={`mt-2 font-mono text-xl font-semibold tracking-tight tabular-nums ${
                kpi.danger
                  ? 'text-[#DC2626]'
                  : kpi.warn
                  ? 'text-[#B45309]'
                  : kpi.accent
                  ? 'text-[#6957F5]'
                  : 'text-[#202035]'
              }`}
            >
              {kpi.value}
            </div>
            <span className="mt-1 text-[11px] text-neutral-400 truncate">{kpi.sub}</span>
          </div>
        ))}
      </div>

      {/* Row 1 Analytics: Revenue Analytics + Order Statistics */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <div>
              <CardTitle>Revenue & Platform Commission</CardTitle>
              <CardDescription>
                Gross booking value compared against net VEYRA commission
              </CardDescription>
            </div>
            <div className="hidden sm:flex items-center gap-4 text-xs text-neutral-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#6957F5]" /> Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#202035]" /> Commission
              </span>
            </div>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.revenueSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="nbRevenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6957F5" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#6957F5" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatCurrency(Number(value)),
                    name === 'revenue' ? 'Gross Revenue' : 'Commission',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#6957F5"
                  strokeWidth={2}
                  fill="url(#nbRevenueFill)"
                />
                <Area
                  type="monotone"
                  dataKey="commission"
                  stroke="#202035"
                  strokeWidth={1.75}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <CardTitle>Order Statistics</CardTitle>
            <CardDescription>Distribution by fulfillment outcome</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.orderStatusDistribution}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown) => [formatNumber(Number(value)), 'Orders']}
                />
                <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={36}>
                  {analytics.orderStatusDistribution.map((entry) => (
                    <Cell key={entry.status} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 2 Analytics: Vendor Performance + Driver Performance */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Top Vendor Performance</CardTitle>
              <CardDescription>Revenue volume across leading partner kitchens</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('vendors')}>
              <span>All Vendors</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.vendorPerformance}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`)}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={108}
                  tick={{ fontSize: 11, fill: '#374151' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown) => [formatCurrency(Number(value)), 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#6957F5" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Driver Delivery & On-Time Performance</CardTitle>
              <CardDescription>Completed drops and on-time percentage by courier</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('drivers')}>
              <span>All Drivers</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={analytics.driverPerformance} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[80, 100]}
                  tick={{ fontSize: 11, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar yAxisId="left" dataKey="deliveries" name="Deliveries" fill="#202035" radius={[4, 4, 0, 0]} barSize={24} />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="onTimeRate"
                  name="On-Time %"
                  stroke="#6957F5"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#6957F5' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Live Delivery Overview + Map */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <DispatchMapCanvas
            drivers={drivers}
            activeOrders={activeDeliveries}
            onRefreshPositions={nudgeSandboxDriverLocations}
            compact
          />
        </div>

        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Live Delivery Queue</CardTitle>
              <CardDescription>{activeDeliveries.length} orders actively in progress</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('orders')}>
              <span>Manage</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 divide-y divide-neutral-100">
            {activeDeliveries.slice(0, 5).map((ord) => (
              <div
                key={ord.id}
                onClick={() => onNavigate('orders')}
                className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-neutral-50/80 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#202035]">{ord.orderNumber}</span>
                    <span className="text-neutral-300" aria-hidden="true">·</span>
                    <span className="text-neutral-600 truncate">{ord.vendorName}</span>
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-0.5 truncate">
                    {ord.driverName ? `Courier: ${ord.driverName}` : 'Awaiting courier assignment'} · ETA{' '}
                    <span className="font-mono tabular-nums">{ord.estimatedDeliveryMinutes}m</span>
                  </div>
                </div>
                <StatusIndicator status={ord.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders + Recent Activities */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8 overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between border-b border-neutral-100 pb-4">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>Latest orders synchronized across customer, vendor, and driver apps</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => onNavigate('orders')}>
              View All Orders
            </Button>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.map((ord) => (
                <TableRow
                  key={ord.id}
                  onClick={() => onNavigate('orders')}
                  className="cursor-pointer"
                >
                  <TableCell className="font-mono text-xs font-semibold">{ord.orderNumber}</TableCell>
                  <TableCell className="text-xs font-medium">{ord.customerName}</TableCell>
                  <TableCell className="text-xs text-neutral-600">{ord.vendorName}</TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums font-medium">
                    {formatCurrency(ord.totalAmount)}
                  </TableCell>
                  <TableCell>
                    <StatusIndicator status={ord.status} />
                  </TableCell>
                  <TableCell className="text-right text-xs text-neutral-500 tabular-nums">
                    {formatRelativeTime(ord.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Recent Activities</CardTitle>
              <CardDescription>Audited operational and admin events</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('admin-users')}>
              Audit Log
            </Button>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {auditLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="border-b border-neutral-100 pb-3 last:border-0 last:pb-0">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#202035]">{log.action}</span>
                  <span className="text-[11px] text-neutral-400 tabular-nums whitespace-nowrap">
                    {formatRelativeTime(log.timestamp)}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 mt-0.5 line-clamp-2">{log.details}</p>
                <div className="mt-1 text-[11px] text-neutral-400">
                  {log.actorName} · {log.module} · {log.target}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
