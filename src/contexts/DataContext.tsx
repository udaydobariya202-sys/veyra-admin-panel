import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { nexobitesApi } from '@/src/services/nexobitesApi';
import type {
  AdminRole,
  AdminUser,
  AuditLogEntry,
  BroadcastNotification,
  Customer,
  CustomerComplaint,
  DashboardAnalytics,
  DateRangeKey,
  DeliveryChargeRule,
  Driver,
  DriverStatus,
  FinancialTransaction,
  FoodCategory,
  FoodItem,
  Order,
  OrderStatus,
  PayoutRecord,
  PlatformReview,
  PromotionCoupon,
  PromotionalBanner,
  RefundRequest,
  ServiceArea,
  SupportTicket,
  SystemSettings,
  TicketStatus,
  Vendor,
  VendorStatus,
  VerificationStatus,
} from '@/src/types';

export interface NotificationTemplate {
  id: string;
  event_key: string;
  target: 'rider' | 'driver';
  title: string;
  body: string;
  is_active: boolean;
  updated_at?: string;
}

interface DataContextValue {
  isLoading: boolean;
  error: string | null;
  lastSyncedAt: string;
  refreshData: () => Promise<void>;

  orders: Order[];
  vendors: Vendor[];
  drivers: Driver[];
  customers: Customer[];
  transactions: FinancialTransaction[];
  payouts: PayoutRecord[];
  refunds: RefundRequest[];
  categories: FoodCategory[];
  foodItems: FoodItem[];
  promotions: PromotionCoupon[];
  banners: PromotionalBanner[];
  deliveryCharges: DeliveryChargeRule[];
  serviceAreas: ServiceArea[];
  complaints: CustomerComplaint[];
  tickets: SupportTicket[];
  reviews: PlatformReview[];
  notifications: BroadcastNotification[];
  adminUsers: AdminUser[];
  auditLogs: AuditLogEntry[];
  settings: SystemSettings;

  getAnalytics: (range: DateRangeKey) => DashboardAnalytics;

  // Order operations
  updateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => Promise<void>;
  assignDriverToOrder: (orderId: string, driverId: string) => Promise<void>;

  // Vendor operations
  createVendor: (input: Omit<Vendor, 'id' | 'rating' | 'reviewCount' | 'totalOrders' | 'totalRevenue' | 'acceptanceRate' | 'isOpenNow' | 'joinedAt' | 'documents'>) => Promise<void>;
  updateVendor: (vendorId: string, patch: Partial<Vendor>) => Promise<void>;
  setVendorStatus: (vendorId: string, status: VendorStatus, reason?: string) => Promise<void>;
  verifyVendorDocument: (vendorId: string, docId: string, status: VerificationStatus) => Promise<void>;

  // Driver operations
  createDriver: (input: { name: string; email: string; phone: string; vehicleType: Driver['vehicleType']; vehiclePlate: string; serviceArea: string }) => Promise<void>;
  setDriverStatus: (driverId: string, status: DriverStatus) => Promise<void>;
  verifyDriverDocument: (driverId: string, docId: string, status: VerificationStatus) => Promise<void>;
  nudgeSandboxDriverLocations: () => void;

  // Customer operations
  toggleCustomerStatus: (customerId: string) => Promise<void>;

  // Finance operations
  approvePayout: (payoutId: string) => Promise<void>;
  resolveRefund: (refundId: string, decision: 'approved' | 'rejected') => Promise<void>;

  // Catalog operations
  createCategory: (input: { name: string; description: string }) => Promise<void>;
  toggleCategoryActive: (categoryId: string) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  toggleFoodItemAvailability: (itemId: string) => Promise<void>;

  // Marketing operations
  createPromotion: (input: Omit<PromotionCoupon, 'id' | 'usageCount'>) => Promise<void>;
  togglePromotionActive: (promoId: string) => Promise<void>;
  deletePromotion: (promoId: string) => Promise<void>;
  createBanner: (input: Omit<PromotionalBanner, 'id' | 'impressions' | 'clicks'>) => Promise<void>;
  toggleBannerActive: (bannerId: string) => Promise<void>;
  deleteBanner: (bannerId: string) => Promise<void>;

  // Logistics operations
  updateDeliveryCharge: (ruleId: string, patch: Partial<DeliveryChargeRule>) => Promise<void>;
  createServiceArea: (input: Omit<ServiceArea, 'id' | 'activeVendors' | 'activeDrivers'>) => Promise<void>;
  toggleServiceAreaActive: (areaId: string) => Promise<void>;

  // Support operations
  updateComplaintStatus: (complaintId: string, status: TicketStatus, resolutionNote?: string) => Promise<void>;
  replyToTicket: (ticketId: string, message: string, nextStatus?: TicketStatus) => Promise<void>;
  moderateReview: (reviewId: string, status: PlatformReview['status']) => Promise<void>;

  // Notifications
  notificationTemplates: NotificationTemplate[];
  sendBroadcastNotification: (input: { title: string; message: string; audience: BroadcastNotification['audience']; channel: BroadcastNotification['channel'] }) => Promise<void>;
  saveNotificationTemplate: (input: { id?: string; event_key: string; target: 'rider' | 'driver'; title: string; body: string; is_active: boolean }) => Promise<void>;
  deleteNotificationTemplate: (id: string) => Promise<void>;

  // Admin & Settings
  createAdminUser: (input: { name: string; email: string; role: AdminRole; department: string }) => Promise<void>;
  updateAdminUser: (adminId: string, patch: Partial<Pick<AdminUser, 'role' | 'status' | 'department'>>) => Promise<void>;
  updateSettings: (patch: Partial<SystemSettings>) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

const DEFAULT_SETTINGS: SystemSettings = {
  platformName: 'VEYRA',
  supportEmail: 'operations@veyra.io',
  supportPhone: '+1 (800) 555-0194',
  defaultCurrency: 'USD',
  defaultCommissionPercent: 18.5,
  taxRatePercent: 8.5,
  autoCancelUnacceptedMinutes: 8,
  driverAssignmentRadiusKm: 5.5,
  requireVendorDocumentVerification: true,
  requireDriverBackgroundCheck: true,
  enableScheduledOrders: true,
  enableCashOnDelivery: false,
  maintenanceMode: false,
};

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { session, isAuthenticated } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(new Date().toISOString());

  const [orders, setOrders] = useState<Order[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [categories, setCategories] = useState<FoodCategory[]>([]);
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [promotions, setPromotions] = useState<PromotionCoupon[]>([]);
  const [banners, setBanners] = useState<PromotionalBanner[]>([]);
  const [deliveryCharges, setDeliveryCharges] = useState<DeliveryChargeRule[]>([]);
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [complaints, setComplaints] = useState<CustomerComplaint[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [reviews, setReviews] = useState<PlatformReview[]>([]);
  const [notifications, setNotifications] = useState<BroadcastNotification[]>([]);
  const [notificationTemplates, setNotificationTemplates] = useState<NotificationTemplate[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);

  const appendAudit = useCallback(
    (action: string, module: string, target: string, details: string, severity: AuditLogEntry['severity'] = 'info') => {
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actorName: session?.user.name ?? 'System Admin',
        actorRole: session?.user.role ?? 'super_admin',
        action,
        module,
        target,
        details,
        timestamp: new Date().toISOString(),
        severity,
      };
      setAuditLogs((prev) => [entry, ...prev]);
    },
    [session?.user.name, session?.user.role]
  );

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await nexobitesApi.fetchDashboardBootstrap();
      setOrders(data.orders);
      setVendors(data.vendors);
      setDrivers(data.drivers);
      setCustomers(data.customers);
      setTransactions(data.transactions);
      setPayouts(data.payouts);
      setRefunds(data.refunds);
      setCategories(data.categories);
      setFoodItems(data.foodItems);
      setPromotions(data.promotions);
      setBanners(data.banners);
      setDeliveryCharges(data.deliveryCharges);
      setServiceAreas(data.serviceAreas);
      setComplaints(data.complaints);
      setTickets(data.tickets);
      setReviews(data.reviews);
      setNotifications(data.notifications);
      setNotificationTemplates(data.notificationTemplates ?? []);
      setAdminUsers(data.adminUsers);
      setAuditLogs(data.auditLogs);
      setSettings(data.settings);
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      const msg = (err as Error)?.message ?? 'Unable to load VEYRA operational data.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void refreshData();
    }
  }, [isAuthenticated, refreshData]);

  // Order operations
  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus, note?: string) => {
      await nexobitesApi.mutate(`/admin/orders/${orderId}/status`, 'PATCH', { status, note });
      const target = orders.find((o) => o.id === orderId);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status,
                paymentStatus: status === 'cancelled' && o.paymentStatus === 'paid' ? 'refunded' : o.paymentStatus,
                cancellationReason: status === 'cancelled' || status === 'failed_delivery' ? note ?? o.cancellationReason : o.cancellationReason,
                updatedAt: new Date().toISOString(),
                timeline: [
                  ...o.timeline,
                  {
                    status,
                    timestamp: new Date().toISOString(),
                    actor: session?.user.name ?? 'Admin',
                    note,
                  },
                ],
              }
            : o
        )
      );
      if (target) {
        appendAudit(
          'Updated Order Status',
          'Orders',
          target.orderNumber,
          `Changed order status to ${status.replace(/_/g, ' ')}${note ? ` — ${note}` : ''}`,
          status === 'cancelled' || status === 'failed_delivery' ? 'warning' : 'info'
        );
      }
      toast.success(`Order ${target?.orderNumber ?? orderId} updated to ${status.replace(/_/g, ' ')}`);
    },
    [orders, session?.user.name, appendAudit]
  );

  const assignDriverToOrder = useCallback(
    async (orderId: string, driverId: string) => {
      const drv = drivers.find((d) => d.id === driverId);
      const ord = orders.find((o) => o.id === orderId);
      if (!drv || !ord) return;

      await nexobitesApi.mutate(`/admin/orders/${orderId}/assign-driver`, 'POST', { driverId });
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                driverId: drv.id,
                driverName: drv.name,
                driverPhone: drv.phone,
                status: o.status === 'ready_for_pickup' || o.status === 'preparing' || o.status === 'accepted' ? 'assigned_to_driver' : o.status,
                updatedAt: new Date().toISOString(),
                timeline: [
                  ...o.timeline,
                  {
                    status: 'assigned_to_driver',
                    timestamp: new Date().toISOString(),
                    actor: session?.user.name ?? 'Dispatch Admin',
                    note: `Assigned driver ${drv.name}`,
                  },
                ],
              }
            : o
        )
      );
      setDrivers((prev) =>
        prev.map((d) =>
          d.id === driverId
            ? { ...d, availability: 'busy', activeOrderId: ord.id, activeOrderNumber: ord.orderNumber }
            : d
        )
      );
      appendAudit('Assigned Driver', 'Orders', ord.orderNumber, `Dispatched ${drv.name} to ${ord.orderNumber}`);
      toast.success(`${drv.name} assigned to ${ord.orderNumber}`);
    },
    [drivers, orders, session?.user.name, appendAudit]
  );

  // Vendor operations
  const createVendor: DataContextValue['createVendor'] = useCallback(
    async (input) => {
      await nexobitesApi.mutate('/admin/vendors', 'POST', input);
      const newVendor: Vendor = {
        ...input,
        id: `vnd-${Date.now().toString().slice(-4)}`,
        rating: 0,
        reviewCount: 0,
        totalOrders: 0,
        totalRevenue: 0,
        acceptanceRate: 100,
        isOpenNow: input.status === 'active',
        joinedAt: new Date().toISOString(),
        documents: [
          {
            id: `doc-${Date.now()}`,
            title: 'Municipal Business License',
            type: 'Business Registration',
            fileName: `${input.name.toLowerCase().replace(/\s+/g, '_')}_license.pdf`,
            uploadedAt: new Date().toISOString(),
            expiresAt: '2028-01-01',
            status: input.verificationStatus,
            referenceNumber: `BL-${Math.floor(100000 + Math.random() * 899999)}`,
          },
        ],
      };
      setVendors((prev) => [newVendor, ...prev]);
      appendAudit('Created Vendor', 'Vendors', newVendor.name, `Registered vendor in ${newVendor.serviceArea} (${newVendor.commissionRate}% commission)`);
      toast.success(`Vendor "${newVendor.name}" registered`);
    },
    [appendAudit]
  );

  const updateVendor = useCallback(
    async (vendorId: string, patch: Partial<Vendor>) => {
      await nexobitesApi.mutate(`/admin/vendors/${vendorId}`, 'PATCH', patch);
      const existing = vendors.find((v) => v.id === vendorId);
      setVendors((prev) => prev.map((v) => (v.id === vendorId ? { ...v, ...patch } : v)));
      if (existing) {
        appendAudit('Updated Vendor Profile', 'Vendors', existing.name, `Updated vendor configuration fields.`);
      }
      toast.success('Vendor details saved');
    },
    [vendors, appendAudit]
  );

  const setVendorStatus = useCallback(
    async (vendorId: string, status: VendorStatus, reason?: string) => {
      await nexobitesApi.mutate(`/admin/vendors/${vendorId}/status`, 'PATCH', { status, reason });
      const existing = vendors.find((v) => v.id === vendorId);
      setVendors((prev) =>
        prev.map((v) =>
          v.id === vendorId
            ? {
                ...v,
                status,
                verificationStatus: status === 'active' ? 'verified' : v.verificationStatus,
                isOpenNow: status === 'active',
              }
            : v
        )
      );
      if (existing) {
        appendAudit(
          `Vendor ${status.replace(/_/g, ' ')}`,
          'Vendors',
          existing.name,
          reason || `Vendor status changed from ${existing.status} to ${status}`,
          status === 'suspended' || status === 'rejected' ? 'warning' : 'info'
        );
      }
      toast.success(`${existing?.name ?? 'Vendor'} marked as ${status.replace(/_/g, ' ')}`);
    },
    [vendors, appendAudit]
  );

  const verifyVendorDocument = useCallback(
    async (vendorId: string, docId: string, status: VerificationStatus) => {
      await nexobitesApi.mutate(`/admin/vendors/${vendorId}/documents/${docId}`, 'PATCH', { status });
      setVendors((prev) =>
        prev.map((v) => {
          if (v.id !== vendorId) return v;
          const nextDocs = v.documents.map((d) => (d.id === docId ? { ...d, status } : d));
          const allVerified = nextDocs.every((d) => d.status === 'verified');
          return {
            ...v,
            documents: nextDocs,
            verificationStatus: allVerified ? 'verified' : status === 'rejected' ? 'rejected' : 'pending',
          };
        })
      );
      appendAudit('Reviewed Vendor Document', 'Vendors', vendorId, `Document ${docId} marked ${status}`);
      toast.success(`Document marked ${status}`);
    },
    [appendAudit]
  );

  // Driver operations
  const createDriver: DataContextValue['createDriver'] = useCallback(
    async (input) => {
      await nexobitesApi.mutate('/admin/drivers', 'POST', input);
      const newDriver: Driver = {
        id: `drv-${Date.now().toString().slice(-4)}`,
        name: input.name,
        email: input.email,
        phone: input.phone,
        vehicleType: input.vehicleType,
        vehiclePlate: input.vehiclePlate,
        status: 'pending_approval',
        availability: 'offline',
        verificationStatus: 'pending',
        rating: 0,
        totalDeliveries: 0,
        onTimeRate: 0,
        totalEarnings: 0,
        todayEarnings: 0,
        activeOrderId: null,
        activeOrderNumber: null,
        serviceArea: input.serviceArea,
        joinedAt: new Date().toISOString(),
        location: {
          lat: 37.78,
          lng: -122.41,
          mapX: 45 + Math.round(Math.random() * 20),
          mapY: 35 + Math.round(Math.random() * 30),
          zone: input.serviceArea,
          heading: 90,
          updatedAt: new Date().toISOString(),
        },
        documents: [
          {
            id: `doc-drv-${Date.now()}`,
            title: 'Driver License & Background Check',
            type: 'Government ID',
            fileName: `${input.name.toLowerCase().replace(/\s+/g, '_')}_license.pdf`,
            uploadedAt: new Date().toISOString(),
            expiresAt: '2029-01-01',
            status: 'pending',
            referenceNumber: `DL-${Math.floor(1000000 + Math.random() * 8999999)}`,
          },
        ],
      };
      setDrivers((prev) => [newDriver, ...prev]);
      appendAudit('Registered Driver', 'Drivers', newDriver.name, `Added driver applicant in ${newDriver.serviceArea}`);
      toast.success(`Driver "${newDriver.name}" added for verification`);
    },
    [appendAudit]
  );

  const setDriverStatus = useCallback(
    async (driverId: string, status: DriverStatus) => {
      await nexobitesApi.mutate(`/admin/drivers/${driverId}/status`, 'PATCH', { status });
      const existing = drivers.find((d) => d.id === driverId);
      setDrivers((prev) =>
        prev.map((d) =>
          d.id === driverId
            ? {
                ...d,
                status,
                verificationStatus: status === 'active' ? 'verified' : d.verificationStatus,
                availability: status === 'active' ? (d.activeOrderId ? 'busy' : 'available') : 'offline',
              }
            : d
        )
      );
      if (existing) {
        appendAudit(
          `Driver ${status.replace(/_/g, ' ')}`,
          'Drivers',
          existing.name,
          `Driver status updated from ${existing.status} to ${status}`,
          status === 'suspended' ? 'warning' : 'info'
        );
      }
      toast.success(`${existing?.name ?? 'Driver'} status updated to ${status.replace(/_/g, ' ')}`);
    },
    [drivers, appendAudit]
  );

  const verifyDriverDocument = useCallback(
    async (driverId: string, docId: string, status: VerificationStatus) => {
      await nexobitesApi.mutate(`/admin/drivers/${driverId}/documents/${docId}`, 'PATCH', { status });
      setDrivers((prev) =>
        prev.map((d) => {
          if (d.id !== driverId) return d;
          const nextDocs = d.documents.map((doc) => (doc.id === docId ? { ...doc, status } : doc));
          const allVerified = nextDocs.every((doc) => doc.status === 'verified');
          return {
            ...d,
            documents: nextDocs,
            verificationStatus: allVerified ? 'verified' : status === 'rejected' ? 'rejected' : 'pending',
          };
        })
      );
      appendAudit('Verified Driver Document', 'Drivers', driverId, `Document ${docId} marked ${status}`);
      toast.success(`Driver document marked ${status}`);
    },
    [appendAudit]
  );

  const nudgeSandboxDriverLocations = useCallback(() => {
    setDrivers((prev) =>
      prev.map((d) => {
        if (d.status !== 'active' || d.availability === 'offline') return d;
        const dx = (Math.random() - 0.5) * 3.5;
        const dy = (Math.random() - 0.5) * 3.5;
        return {
          ...d,
          location: {
            ...d.location,
            mapX: Math.min(88, Math.max(12, Number((d.location.mapX + dx).toFixed(1)))),
            mapY: Math.min(86, Math.max(14, Number((d.location.mapY + dy).toFixed(1)))),
            lat: Number((d.location.lat + dy * 0.0005).toFixed(4)),
            lng: Number((d.location.lng + dx * 0.0005).toFixed(4)),
            updatedAt: new Date().toISOString(),
          },
        };
      })
    );
    setLastSyncedAt(new Date().toISOString());
  }, []);

  // Customer operations
  const toggleCustomerStatus = useCallback(
    async (customerId: string) => {
      const existing = customers.find((c) => c.id === customerId);
      if (!existing) return;
      const nextStatus = existing.status === 'active' ? 'blocked' : 'active';
      await nexobitesApi.mutate(`/admin/customers/${customerId}/status`, 'PATCH', { status: nextStatus });
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === customerId
            ? {
                ...c,
                status: nextStatus,
                recentActivity: [
                  {
                    id: `act-${Date.now()}`,
                    description: `Account ${nextStatus === 'blocked' ? 'blocked' : 'reactivated'} by ${session?.user.name ?? 'Admin'}`,
                    timestamp: new Date().toISOString(),
                  },
                  ...c.recentActivity,
                ],
              }
            : c
        )
      );
      appendAudit(
        nextStatus === 'blocked' ? 'Blocked Customer' : 'Unblocked Customer',
        'Customers',
        existing.name,
        `Changed customer account status to ${nextStatus}`,
        nextStatus === 'blocked' ? 'critical' : 'info'
      );
      toast.success(`${existing.name} is now ${nextStatus}`);
    },
    [customers, session?.user.name, appendAudit]
  );

  // Finance operations
  const approvePayout = useCallback(
    async (payoutId: string) => {
      const po = payouts.find((p) => p.id === payoutId);
      if (!po) return;
      await nexobitesApi.mutate(`/admin/finance/payouts/${payoutId}/approve`, 'POST');
      const nowIso = new Date().toISOString();
      setPayouts((prev) =>
        prev.map((p) => (p.id === payoutId ? { ...p, status: 'completed', completedAt: nowIso } : p))
      );
      setTransactions((prev) => [
        {
          id: `txn-${Date.now()}`,
          reference: `PAY-2026-${Math.floor(10000 + Math.random() * 89999)}`,
          orderNumber: null,
          type: po.recipientType === 'vendor' ? 'vendor_payout' : 'driver_payout',
          counterparty: po.recipientName,
          amount: po.grossAmount,
          platformFee: po.commissionDeducted,
          netAmount: po.netPayout,
          status: 'completed',
          method: `Bank •••• ${po.bankAccountLast4}`,
          createdAt: nowIso,
        },
        ...prev,
      ]);
      appendAudit('Completed Payout', 'Finance', po.recipientName, `Released $${po.netPayout.toFixed(2)} for period ${po.period}`);
      toast.success(`Payout of $${po.netPayout.toFixed(2)} released to ${po.recipientName}`);
    },
    [payouts, appendAudit]
  );

  const resolveRefund = useCallback(
    async (refundId: string, decision: 'approved' | 'rejected') => {
      const ref = refunds.find((r) => r.id === refundId);
      if (!ref) return;
      await nexobitesApi.mutate(`/admin/finance/refunds/${refundId}`, 'PATCH', { decision });
      const nextStatus = decision === 'approved' ? 'processed' : 'rejected';
      setRefunds((prev) =>
        prev.map((r) =>
          r.id === refundId
            ? { ...r, status: nextStatus, resolvedBy: session?.user.name ?? 'Admin' }
            : r
        )
      );
      if (decision === 'approved') {
        setTransactions((prev) => [
          {
            id: `txn-ref-${Date.now()}`,
            reference: `REF-2026-${Math.floor(10000 + Math.random() * 89999)}`,
            orderNumber: ref.orderNumber,
            type: 'refund',
            counterparty: ref.customerName,
            amount: -ref.amount,
            platformFee: 0,
            netAmount: -ref.amount,
            status: 'refunded',
            method: 'Original Payment Method',
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      appendAudit(
        decision === 'approved' ? 'Processed Refund' : 'Rejected Refund',
        'Finance',
        ref.orderNumber,
        `${decision === 'approved' ? 'Refunded' : 'Declined'} $${ref.amount.toFixed(2)} for ${ref.customerName}`,
        decision === 'approved' ? 'warning' : 'info'
      );
      toast.success(`Refund request for ${ref.orderNumber} ${nextStatus}`);
    },
    [refunds, session?.user.name, appendAudit]
  );

  // Catalog
  const createCategory = useCallback(
    async (input: { name: string; description: string }) => {
      await nexobitesApi.mutate('/admin/categories', 'POST', input);
      const next: FoodCategory = {
        id: `cat-${Date.now().toString().slice(-4)}`,
        name: input.name,
        slug: input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: input.description,
        itemCount: 0,
        vendorCount: 0,
        displayOrder: categories.length + 1,
        isActive: true,
      };
      setCategories((prev) => [...prev, next]);
      appendAudit('Created Food Category', 'Categories', next.name, input.description);
      toast.success(`Category "${next.name}" created`);
    },
    [categories.length, appendAudit]
  );

  const toggleCategoryActive = useCallback(
    async (categoryId: string) => {
      await nexobitesApi.mutate(`/admin/categories/${categoryId}/toggle`, 'PATCH');
      setCategories((prev) =>
        prev.map((c) => (c.id === categoryId ? { ...c, isActive: !c.isActive } : c))
      );
      toast.success('Category visibility updated');
    },
    []
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      const cat = categories.find((c) => c.id === categoryId);
      await nexobitesApi.mutate(`/admin/categories/${categoryId}`, 'DELETE');
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
      if (cat) appendAudit('Deleted Category', 'Categories', cat.name, 'Removed food category', 'warning');
      toast.success('Category deleted');
    },
    [categories, appendAudit]
  );

  const toggleFoodItemAvailability = useCallback(async (itemId: string) => {
    await nexobitesApi.mutate(`/admin/food-items/${itemId}/toggle`, 'PATCH');
    setFoodItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, isAvailable: !item.isAvailable } : item))
    );
    toast.success('Menu item availability updated');
  }, []);

  // Marketing
  const createPromotion: DataContextValue['createPromotion'] = useCallback(
    async (input) => {
      await nexobitesApi.mutate('/admin/promotions', 'POST', input);
      const next: PromotionCoupon = { ...input, id: `prm-${Date.now()}`, usageCount: 0 };
      setPromotions((prev) => [next, ...prev]);
      appendAudit('Created Coupon', 'Promotions', next.code, next.title);
      toast.success(`Coupon ${next.code} created`);
    },
    [appendAudit]
  );

  const togglePromotionActive = useCallback(async (promoId: string) => {
    await nexobitesApi.mutate(`/admin/promotions/${promoId}/toggle`, 'PATCH');
    setPromotions((prev) => prev.map((p) => (p.id === promoId ? { ...p, isActive: !p.isActive } : p)));
    toast.success('Promotion status updated');
  }, []);

  const deletePromotion = useCallback(
    async (promoId: string) => {
      const existing = promotions.find((p) => p.id === promoId);
      await nexobitesApi.mutate(`/admin/promotions/${promoId}`, 'DELETE');
      setPromotions((prev) => prev.filter((p) => p.id !== promoId));
      if (existing) appendAudit('Deleted Coupon', 'Promotions', existing.code, 'Removed promotion code', 'warning');
      toast.success('Promotion deleted');
    },
    [promotions, appendAudit]
  );

  const createBanner: DataContextValue['createBanner'] = useCallback(
    async (input) => {
      await nexobitesApi.mutate('/admin/banners', 'POST', input);
      const next: PromotionalBanner = { ...input, id: `bnr-${Date.now()}`, impressions: 0, clicks: 0 };
      setBanners((prev) => [next, ...prev]);
      appendAudit('Created Banner', 'Banners', next.title, `Placement: ${next.placement}`);
      toast.success(`Banner "${next.title}" published`);
    },
    [appendAudit]
  );

  const toggleBannerActive = useCallback(async (bannerId: string) => {
    await nexobitesApi.mutate(`/admin/banners/${bannerId}/toggle`, 'PATCH');
    setBanners((prev) => prev.map((b) => (b.id === bannerId ? { ...b, isActive: !b.isActive } : b)));
    toast.success('Banner state updated');
  }, []);

  const deleteBanner = useCallback(
    async (bannerId: string) => {
      const existing = banners.find((b) => b.id === bannerId);
      await nexobitesApi.mutate(`/admin/banners/${bannerId}`, 'DELETE');
      setBanners((prev) => prev.filter((b) => b.id !== bannerId));
      if (existing) appendAudit('Deleted Banner', 'Banners', existing.title, 'Removed promotional banner', 'warning');
      toast.success('Banner removed');
    },
    [banners, appendAudit]
  );

  // Logistics
  const updateDeliveryCharge = useCallback(
    async (ruleId: string, patch: Partial<DeliveryChargeRule>) => {
      await nexobitesApi.mutate(`/admin/delivery-charges/${ruleId}`, 'PATCH', patch);
      const existing = deliveryCharges.find((r) => r.id === ruleId);
      setDeliveryCharges((prev) =>
        prev.map((r) => (r.id === ruleId ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r))
      );
      if (existing) appendAudit('Updated Delivery Charge', 'Delivery Charges', existing.zoneName, 'Modified zone pricing rules');
      toast.success('Delivery charge rule updated');
    },
    [deliveryCharges, appendAudit]
  );

  const createServiceArea: DataContextValue['createServiceArea'] = useCallback(
    async (input) => {
      await nexobitesApi.mutate('/admin/service-areas', 'POST', input);
      const next: ServiceArea = {
        ...input,
        id: `sa-${Date.now()}`,
        activeVendors: 0,
        activeDrivers: 0,
      };
      setServiceAreas((prev) => [...prev, next]);
      appendAudit('Added Service Area', 'Service Areas', next.name, `${next.city} (${next.radiusKm} km radius)`);
      toast.success(`Service area "${next.name}" added`);
    },
    [appendAudit]
  );

  const toggleServiceAreaActive = useCallback(async (areaId: string) => {
    await nexobitesApi.mutate(`/admin/service-areas/${areaId}/toggle`, 'PATCH');
    setServiceAreas((prev) => prev.map((a) => (a.id === areaId ? { ...a, isActive: !a.isActive } : a)));
    toast.success('Service area status updated');
  }, []);

  // Support
  const updateComplaintStatus = useCallback(
    async (complaintId: string, status: TicketStatus, resolutionNote?: string) => {
      await nexobitesApi.mutate(`/admin/complaints/${complaintId}`, 'PATCH', { status, resolutionNote });
      const existing = complaints.find((c) => c.id === complaintId);
      setComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? { ...c, status, resolutionNote: resolutionNote ?? c.resolutionNote }
            : c
        )
      );
      if (existing) {
        appendAudit('Updated Complaint', 'Complaints', existing.orderNumber, `Marked ${status}${resolutionNote ? `: ${resolutionNote}` : ''}`);
      }
      toast.success(`Complaint marked as ${status.replace(/_/g, ' ')}`);
    },
    [complaints, appendAudit]
  );

  const replyToTicket = useCallback(
    async (ticketId: string, message: string, nextStatus?: TicketStatus) => {
      await nexobitesApi.mutate(`/admin/tickets/${ticketId}/reply`, 'POST', { message, nextStatus });
      const nowIso = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: nextStatus ?? t.status,
                updatedAt: nowIso,
                messages: [
                  ...t.messages,
                  {
                    id: `msg-${Date.now()}`,
                    sender: session?.user.name ?? 'Support Admin',
                    role: 'admin',
                    body: message,
                    timestamp: nowIso,
                  },
                ],
              }
            : t
        )
      );
      appendAudit('Replied to Ticket', 'Support Tickets', ticketId, 'Sent administrative response');
      toast.success('Reply sent to requester');
    },
    [session?.user.name, appendAudit]
  );

  const moderateReview = useCallback(
    async (reviewId: string, status: PlatformReview['status']) => {
      await nexobitesApi.mutate(`/admin/reviews/${reviewId}`, 'PATCH', { status });
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, status } : r)));
      appendAudit('Moderated Review', 'Reviews', reviewId, `Set review visibility to ${status}`);
      toast.success(`Review marked ${status}`);
    },
    [appendAudit]
  );

  // Notifications
  const sendBroadcastNotification: DataContextValue['sendBroadcastNotification'] = useCallback(
    async (input) => {
      await nexobitesApi.mutate('/admin/notifications/broadcast', 'POST', input);
      const countMap = {
        all: customers.length * 2400 + vendors.length * 25 + drivers.length * 18,
        customers: 14820,
        vendors: 204,
        drivers: 142,
      };
      const next: BroadcastNotification = {
        id: `ntf-${Date.now()}`,
        title: input.title,
        message: input.message,
        audience: input.audience,
        channel: input.channel,
        status: 'sent',
        sentAt: new Date().toISOString(),
        recipientCount: countMap[input.audience],
        openRate: 0,
      };
      setNotifications((prev) => [next, ...prev]);
      appendAudit('Sent Broadcast', 'Notifications', input.title, `Dispatched via ${input.channel} to ${input.audience}`);
      toast.success(`Notification dispatched to ${input.audience}`);
    },
    [customers.length, vendors.length, drivers.length, appendAudit]
  );

  const saveNotificationTemplate: DataContextValue['saveNotificationTemplate'] = useCallback(
    async (input) => {
      const endpoint = input.id
        ? `/admin/notifications/templates/${input.id}`
        : '/admin/notifications/templates';
      const method = input.id ? 'PUT' : 'POST';
      const res = await nexobitesApi.mutate<{ data?: NotificationTemplate }>(endpoint, method, input);
      const saved: NotificationTemplate = res?.data ?? {
        id: input.id ?? `tpl-${Date.now()}`,
        event_key: input.event_key,
        target: input.target,
        title: input.title,
        body: input.body,
        is_active: input.is_active,
        updated_at: new Date().toISOString(),
      };
      setNotificationTemplates((prev) => {
        const exists = prev.some((t) => t.id === saved.id || (t.event_key === saved.event_key && t.target === saved.target));
        if (exists) {
          return prev.map((t) =>
            t.id === saved.id || (t.event_key === saved.event_key && t.target === saved.target) ? saved : t
          );
        }
        return [saved, ...prev];
      });
      appendAudit(input.id ? 'Updated Template' : 'Created Template', 'Notifications', saved.event_key, `${saved.target}: ${saved.title}`);
      toast.success(`Template "${saved.event_key}" saved`);
    },
    [appendAudit]
  );

  const deleteNotificationTemplate: DataContextValue['deleteNotificationTemplate'] = useCallback(
    async (id) => {
      await nexobitesApi.mutate(`/admin/notifications/templates/${id}`, 'DELETE');
      setNotificationTemplates((prev) => prev.filter((t) => t.id !== id));
      toast.success('Notification template deleted');
    },
    []
  );

  // Admin & Settings
  const createAdminUser: DataContextValue['createAdminUser'] = useCallback(
    async (input) => {
      await nexobitesApi.mutate('/admin/users', 'POST', input);
      const next: AdminUser = {
        id: `adm-${Date.now().toString().slice(-4)}`,
        name: input.name,
        email: input.email,
        role: input.role,
        status: 'active',
        department: input.department,
        lastLogin: 'Never',
        createdAt: new Date().toISOString(),
        mfaEnabled: true,
      };
      setAdminUsers((prev) => [next, ...prev]);
      appendAudit('Added Admin User', 'Admin Users', next.email, `Assigned role ${next.role}`, 'warning');
      toast.success(`Admin user ${next.name} created`);
    },
    [appendAudit]
  );

  const updateAdminUser: DataContextValue['updateAdminUser'] = useCallback(
    async (adminId, patch) => {
      await nexobitesApi.mutate(`/admin/users/${adminId}`, 'PATCH', patch);
      const existing = adminUsers.find((u) => u.id === adminId);
      setAdminUsers((prev) => prev.map((u) => (u.id === adminId ? { ...u, ...patch } : u)));
      if (existing) {
        appendAudit(
          'Updated Admin Access',
          'Admin Users',
          existing.email,
          `Updated role/status: ${JSON.stringify(patch)}`,
          patch.status === 'suspended' ? 'critical' : 'warning'
        );
      }
      toast.success('Admin permissions updated');
    },
    [adminUsers, appendAudit]
  );

  const updateSettings = useCallback(
    async (patch: Partial<SystemSettings>) => {
      await nexobitesApi.mutate('/admin/settings', 'PATCH', patch);
      setSettings((prev) => ({ ...prev, ...patch }));
      appendAudit('Updated System Settings', 'Settings', 'Global Configuration', `Modified ${Object.keys(patch).join(', ')}`, 'warning');
      toast.success('Platform settings saved');
    },
    [appendAudit]
  );

  // Compute Dashboard Analytics dynamically from current state + date range scaling
  const getAnalytics = useCallback(
    (range: DateRangeKey): DashboardAnalytics => {
      const activeVendors = vendors.filter((v) => v.status === 'active').length;
      const activeDrivers = drivers.filter((d) => d.status === 'active').length;
      const availableDrivers = drivers.filter((d) => d.status === 'active' && d.availability === 'available').length;
      const pendingOrdersLive = orders.filter((o) =>
        ['pending', 'accepted', 'preparing', 'ready_for_pickup', 'assigned_to_driver', 'picked_up'].includes(o.status)
      ).length;
      const cancelledLive = orders.filter((o) => o.status === 'cancelled' || o.status === 'failed_delivery').length;
      const deliveredLive = orders.filter((o) => o.status === 'delivered').length;

      const scaleMap: Record<DateRangeKey, { ordersMult: number; revMult: number }> = {
        today: { ordersMult: 1, revMult: 1 },
        '7d': { ordersMult: 6.8, revMult: 6.9 },
        '30d': { ordersMult: 28.4, revMult: 29.1 },
        '90d': { ordersMult: 84.2, revMult: 86.5 },
      };
      const mult = scaleMap[range];

      const baseTodayOrders = 412 + orders.length;
      const baseTodayRevenue = 18420.5 + orders.reduce((acc, o) => acc + (o.status !== 'cancelled' ? o.totalAmount : 0), 0);

      const revenueSeriesByRange: Record<DateRangeKey, DashboardAnalytics['revenueSeries']> = {
        today: [
          { label: '08:00', revenue: 1420, commission: 264, orders: 38 },
          { label: '10:00', revenue: 2180, commission: 405, orders: 56 },
          { label: '12:00', revenue: 4860, commission: 904, orders: 118 },
          { label: '14:00', revenue: 3120, commission: 580, orders: 74 },
          { label: '16:00', revenue: 1940, commission: 360, orders: 49 },
          { label: '18:00', revenue: 3690, commission: 686, orders: 89 },
          { label: '20:00', revenue: 1680, commission: 312, orders: 41 },
        ],
        '7d': [
          { label: 'Thu', revenue: 16840, commission: 3115, orders: 384 },
          { label: 'Fri', revenue: 22410, commission: 4145, orders: 512 },
          { label: 'Sat', revenue: 26890, commission: 4974, orders: 604 },
          { label: 'Sun', revenue: 24120, commission: 4462, orders: 548 },
          { label: 'Mon', revenue: 15920, commission: 2945, orders: 362 },
          { label: 'Tue', revenue: 17480, commission: 3233, orders: 398 },
          { label: 'Wed', revenue: Math.round(baseTodayRevenue), commission: Math.round(baseTodayRevenue * 0.185), orders: baseTodayOrders },
        ],
        '30d': [
          { label: 'Wk 1', revenue: 118400, commission: 21904, orders: 2740 },
          { label: 'Wk 2', revenue: 129650, commission: 23985, orders: 2980 },
          { label: 'Wk 3', revenue: 136210, commission: 25198, orders: 3120 },
          { label: 'Wk 4', revenue: 148920, commission: 27550, orders: 3415 },
        ],
        '90d': [
          { label: 'Sep', revenue: 462000, commission: 85470, orders: 10640 },
          { label: 'Oct', revenue: 518400, commission: 95904, orders: 11920 },
          { label: 'Nov', revenue: 564200, commission: 104377, orders: 12980 },
        ],
      };

      const totalPeriodOrders = Math.round(baseTodayOrders * mult.ordersMult);
      const totalPeriodRevenue = Number((baseTodayRevenue * mult.revMult).toFixed(2));
      const completedDeliveries = Math.round((376 + deliveredLive) * mult.ordersMult);
      const cancelledOrders = Math.round((14 + cancelledLive) * mult.ordersMult);

      const vendorPerformance = [...vendors]
        .filter((v) => v.totalRevenue > 0)
        .sort((a, b) => b.totalRevenue - a.totalRevenue)
        .slice(0, 5)
        .map((v) => ({
          name: v.name.split(' ').slice(0, 2).join(' '),
          revenue: Math.round(v.totalRevenue / (range === 'today' ? 90 : range === '7d' ? 14 : range === '30d' ? 3.5 : 1.2)),
          orders: Math.round(v.totalOrders / (range === 'today' ? 90 : range === '7d' ? 14 : range === '30d' ? 3.5 : 1.2)),
          rating: v.rating,
        }));

      const driverPerformance = [...drivers]
        .filter((d) => d.totalDeliveries > 0)
        .sort((a, b) => b.totalDeliveries - a.totalDeliveries)
        .slice(0, 5)
        .map((d) => ({
          name: d.name.split(' ')[0],
          deliveries: Math.round(d.totalDeliveries / (range === 'today' ? 60 : range === '7d' ? 12 : range === '30d' ? 3 : 1)),
          onTimeRate: d.onTimeRate,
          earnings: Math.round(d.totalEarnings / (range === 'today' ? 60 : range === '7d' ? 12 : range === '30d' ? 3 : 1)),
        }));

      return {
        kpis: {
          totalOrders: totalPeriodOrders,
          todaysOrders: baseTodayOrders,
          totalRevenue: totalPeriodRevenue,
          todaysRevenue: Number(baseTodayRevenue.toFixed(2)),
          activeVendors: 186 + activeVendors,
          totalRegisteredVendors: 204 + vendors.length,
          activeDrivers: 136 + activeDrivers,
          availableDrivers: 48 + availableDrivers,
          totalCustomers: 14820 + customers.length,
          cancelledOrders,
          pendingOrders: 22 + pendingOrdersLive,
          completedDeliveries,
        },
        revenueSeries: revenueSeriesByRange[range],
        orderStatusDistribution: [
          { status: 'Delivered', count: completedDeliveries, fill: '#6957F5' },
          { status: 'In Transit', count: Math.round(28 * Math.sqrt(mult.ordersMult)), fill: '#0F766E' },
          { status: 'Preparing', count: Math.round(19 * Math.sqrt(mult.ordersMult)), fill: '#334155' },
          { status: 'Pending', count: 14 + pendingOrdersLive, fill: '#D97706' },
          { status: 'Cancelled', count: cancelledOrders, fill: '#DC2626' },
        ],
        vendorPerformance,
        driverPerformance,
      };
    },
    [orders, vendors, drivers, customers]
  );

  const value = useMemo<DataContextValue>(
    () => ({
      isLoading,
      error,
      lastSyncedAt,
      refreshData,
      orders,
      vendors,
      drivers,
      customers,
      transactions,
      payouts,
      refunds,
      categories,
      foodItems,
      promotions,
      banners,
      deliveryCharges,
      serviceAreas,
      complaints,
      tickets,
      reviews,
      notifications,
      adminUsers,
      auditLogs,
      settings,
      getAnalytics,
      updateOrderStatus,
      assignDriverToOrder,
      createVendor,
      updateVendor,
      setVendorStatus,
      verifyVendorDocument,
      createDriver,
      setDriverStatus,
      verifyDriverDocument,
      nudgeSandboxDriverLocations,
      toggleCustomerStatus,
      approvePayout,
      resolveRefund,
      createCategory,
      toggleCategoryActive,
      deleteCategory,
      toggleFoodItemAvailability,
      createPromotion,
      togglePromotionActive,
      deletePromotion,
      createBanner,
      toggleBannerActive,
      deleteBanner,
      updateDeliveryCharge,
      createServiceArea,
      toggleServiceAreaActive,
      updateComplaintStatus,
      replyToTicket,
      moderateReview,
      notificationTemplates,
      sendBroadcastNotification,
      saveNotificationTemplate,
      deleteNotificationTemplate,
      createAdminUser,
      updateAdminUser,
      updateSettings,
    }),
    [
      isLoading,
      error,
      lastSyncedAt,
      refreshData,
      orders,
      vendors,
      drivers,
      customers,
      transactions,
      payouts,
      refunds,
      categories,
      foodItems,
      promotions,
      banners,
      deliveryCharges,
      serviceAreas,
      complaints,
      tickets,
      reviews,
      notifications,
      adminUsers,
      auditLogs,
      settings,
      getAnalytics,
      updateOrderStatus,
      assignDriverToOrder,
      createVendor,
      updateVendor,
      setVendorStatus,
      verifyVendorDocument,
      createDriver,
      setDriverStatus,
      verifyDriverDocument,
      nudgeSandboxDriverLocations,
      toggleCustomerStatus,
      approvePayout,
      resolveRefund,
      createCategory,
      toggleCategoryActive,
      deleteCategory,
      toggleFoodItemAvailability,
      createPromotion,
      togglePromotionActive,
      deletePromotion,
      createBanner,
      toggleBannerActive,
      deleteBanner,
      updateDeliveryCharge,
      createServiceArea,
      toggleServiceAreaActive,
      updateComplaintStatus,
      replyToTicket,
      moderateReview,
      notificationTemplates,
      sendBroadcastNotification,
      saveNotificationTemplate,
      deleteNotificationTemplate,
      createAdminUser,
      updateAdminUser,
      updateSettings,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
