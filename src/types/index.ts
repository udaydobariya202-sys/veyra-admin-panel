export type AdminRole = 'super_admin' | 'operations_admin' | 'support_admin';

export type DateRangeKey = 'today' | '7d' | '30d' | '90d';

export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'ready_for_pickup'
  | 'assigned_to_driver'
  | 'picked_up'
  | 'delivered'
  | 'cancelled'
  | 'failed_delivery';

export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'refunded' | 'partially_refunded';

export type VendorStatus = 'active' | 'pending_approval' | 'suspended' | 'rejected';

export type VerificationStatus = 'verified' | 'pending' | 'rejected' | 'expired';

export type DriverStatus = 'active' | 'inactive' | 'pending_approval' | 'suspended';

export type DriverAvailability = 'available' | 'busy' | 'offline';

export type CustomerStatus = 'active' | 'blocked';

export type PayoutStatus = 'pending' | 'processing' | 'completed' | 'failed';

export type RefundStatus = 'pending' | 'approved' | 'rejected' | 'processed';

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export type ComplaintSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'active' | 'suspended';
  department: string;
  lastLogin: string;
  createdAt: string;
  mfaEnabled: boolean;
}

export interface AuthSession {
  user: AdminUser;
  token: string;
  expiresAt: string;
  mode: 'live' | 'sandbox';
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  timestamp: string;
  actor: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  serviceArea: string;
  vendorId: string;
  vendorName: string;
  driverId: string | null;
  driverName: string | null;
  driverPhone: string | null;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  tax: number;
  discount: number;
  totalAmount: number;
  platformCommission: number;
  paymentMethod: 'card' | 'wallet' | 'apple_pay' | 'cash_on_delivery';
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  estimatedDeliveryMinutes: number;
  timeline: OrderTimelineEvent[];
  cancellationReason?: string;
}

export interface ComplianceDocument {
  id: string;
  title: string;
  type: string;
  fileName: string;
  uploadedAt: string;
  expiresAt: string;
  status: VerificationStatus;
  referenceNumber: string;
}

export interface Vendor {
  id: string;
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  cuisineType: string;
  address: string;
  serviceArea: string;
  status: VendorStatus;
  verificationStatus: VerificationStatus;
  rating: number;
  reviewCount: number;
  totalOrders: number;
  totalRevenue: number;
  commissionRate: number;
  avgPrepMinutes: number;
  acceptanceRate: number;
  isOpenNow: boolean;
  joinedAt: string;
  documents: ComplianceDocument[];
}

export interface DriverLocation {
  lat: number;
  lng: number;
  mapX: number; // 0-100 normalized viewport coordinate
  mapY: number; // 0-100 normalized viewport coordinate
  zone: string;
  heading: number;
  updatedAt: string;
}

export interface Driver {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehicleType: 'motorcycle' | 'car' | 'ebike' | 'scooter';
  vehiclePlate: string;
  status: DriverStatus;
  availability: DriverAvailability;
  verificationStatus: VerificationStatus;
  rating: number;
  totalDeliveries: number;
  onTimeRate: number;
  totalEarnings: number;
  todayEarnings: number;
  activeOrderId: string | null;
  activeOrderNumber: string | null;
  serviceArea: string;
  joinedAt: string;
  location: DriverLocation;
  documents: ComplianceDocument[];
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: CustomerStatus;
  totalOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  lastOrderAt: string;
  joinedAt: string;
  defaultAddress: string;
  serviceArea: string;
  loyaltyTier: 'Standard' | 'Plus' | 'Premier';
  recentActivity: { id: string; description: string; timestamp: string }[];
}

export interface FinancialTransaction {
  id: string;
  reference: string;
  orderNumber: string | null;
  type: 'order_payment' | 'vendor_payout' | 'driver_payout' | 'refund' | 'commission';
  counterparty: string;
  amount: number;
  platformFee: number;
  netAmount: number;
  status: PaymentStatus | PayoutStatus;
  method: string;
  createdAt: string;
}

export interface PayoutRecord {
  id: string;
  recipientType: 'vendor' | 'driver';
  recipientId: string;
  recipientName: string;
  period: string;
  orderCount: number;
  grossAmount: number;
  commissionDeducted: number;
  netPayout: number;
  bankAccountLast4: string;
  status: PayoutStatus;
  requestedAt: string;
  completedAt: string | null;
}

export interface RefundRequest {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  vendorName: string;
  amount: number;
  reason: string;
  status: RefundStatus;
  requestedAt: string;
  resolvedBy: string | null;
}

export interface FoodCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  itemCount: number;
  vendorCount: number;
  displayOrder: number;
  isActive: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  vendorId: string;
  vendorName: string;
  categoryId: string;
  categoryName: string;
  price: number;
  isAvailable: boolean;
  isFeatured: boolean;
  rating: number;
  ordersLast30d: number;
  prepTimeMinutes: number;
  dietaryTags: string[];
}

export interface PromotionCoupon {
  id: string;
  code: string;
  title: string;
  discountType: 'percentage' | 'fixed_amount' | 'free_delivery';
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  usageCount: number;
  usageLimit: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
  applicableScope: 'all_orders' | 'first_order' | 'selected_vendors';
}

export interface PromotionalBanner {
  id: string;
  title: string;
  subtitle: string;
  placement: 'home_hero' | 'category_spotlight' | 'checkout_upsell';
  targetAudience: 'all_customers' | 'new_users' | 'plus_members';
  accentTone: 'emerald' | 'charcoal' | 'amber' | 'slate';
  ctaLabel: string;
  startDate: string;
  endDate: string;
  impressions: number;
  clicks: number;
  isActive: boolean;
}

export interface DeliveryChargeRule {
  id: string;
  zoneName: string;
  baseFee: number;
  perKmRate: number;
  freeDeliveryThreshold: number;
  peakHourMultiplier: number;
  driverSharePercent: number;
  isActive: boolean;
  updatedAt: string;
}

export interface ServiceArea {
  id: string;
  name: string;
  city: string;
  postalCodes: string[];
  radiusKm: number;
  activeVendors: number;
  activeDrivers: number;
  minOrderValue: number;
  operatingHours: string;
  isActive: boolean;
}

export interface CustomerComplaint {
  id: string;
  orderNumber: string;
  customerName: string;
  vendorName: string;
  driverName: string | null;
  category: 'missing_item' | 'late_delivery' | 'food_quality' | 'driver_conduct' | 'billing';
  severity: ComplaintSeverity;
  summary: string;
  status: TicketStatus;
  createdAt: string;
  resolutionNote?: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  requesterType: 'customer' | 'vendor' | 'driver';
  requesterName: string;
  requesterEmail: string;
  subject: string;
  priority: ComplaintSeverity;
  status: TicketStatus;
  assignedTo: string;
  createdAt: string;
  updatedAt: string;
  messages: {
    id: string;
    sender: string;
    role: 'requester' | 'admin';
    body: string;
    timestamp: string;
  }[];
}

export interface PlatformReview {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  targetType: 'vendor' | 'driver';
  targetName: string;
  rating: number;
  comment: string;
  status: 'published' | 'flagged' | 'hidden';
  createdAt: string;
}

export interface BroadcastNotification {
  id: string;
  title: string;
  message: string;
  audience: 'all' | 'customers' | 'vendors' | 'drivers';
  channel: 'push' | 'in_app' | 'email';
  status: 'sent' | 'scheduled' | 'draft';
  sentAt: string;
  recipientCount: number;
  openRate: number;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  module: string;
  target: string;
  details: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface SystemSettings {
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  defaultCurrency: string;
  defaultCommissionPercent: number;
  taxRatePercent: number;
  autoCancelUnacceptedMinutes: number;
  driverAssignmentRadiusKm: number;
  requireVendorDocumentVerification: boolean;
  requireDriverBackgroundCheck: boolean;
  enableScheduledOrders: boolean;
  enableCashOnDelivery: boolean;
  maintenanceMode: boolean;
}

export interface DashboardAnalytics {
  kpis: {
    totalOrders: number;
    todaysOrders: number;
    totalRevenue: number;
    todaysRevenue: number;
    activeVendors: number;
    totalRegisteredVendors: number;
    activeDrivers: number;
    availableDrivers: number;
    totalCustomers: number;
    cancelledOrders: number;
    pendingOrders: number;
    completedDeliveries: number;
  };
  revenueSeries: {
    label: string;
    revenue: number;
    commission: number;
    orders: number;
  }[];
  orderStatusDistribution: {
    status: string;
    count: number;
    fill: string;
  }[];
  vendorPerformance: {
    name: string;
    revenue: number;
    orders: number;
    rating: number;
  }[];
  driverPerformance: {
    name: string;
    deliveries: number;
    onTimeRate: number;
    earnings: number;
  }[];
}

export type PageRouteId =
  | 'dashboard'
  | 'orders'
  | 'vendors'
  | 'drivers'
  | 'customers'
  | 'finance'
  | 'categories'
  | 'food-items'
  | 'promotions'
  | 'banners'
  | 'delivery-charges'
  | 'service-areas'
  | 'complaints'
  | 'support-tickets'
  | 'reviews'
  | 'notifications'
  | 'admin-users'
  | 'settings';
