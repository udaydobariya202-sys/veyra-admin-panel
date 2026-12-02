import { apiRequest, backendConfig } from '@/src/services/apiClient';
import {
  INITIAL_ADMIN_USERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BANNERS,
  INITIAL_CATEGORIES,
  INITIAL_COMPLAINTS,
  INITIAL_CUSTOMERS,
  INITIAL_DELIVERY_CHARGES,
  INITIAL_DRIVERS,
  INITIAL_FOOD_ITEMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PAYOUTS,
  INITIAL_PROMOTIONS,
  INITIAL_REFUNDS,
  INITIAL_REVIEWS,
  INITIAL_SERVICE_AREAS,
  INITIAL_SETTINGS,
  INITIAL_TICKETS,
  INITIAL_TRANSACTIONS,
  INITIAL_VENDORS,
} from '@/src/services/sandboxData';
import type {
  AdminRole,
  AdminUser,
  AuditLogEntry,
  AuthSession,
  BroadcastNotification,
  Customer,
  CustomerComplaint,
  DeliveryChargeRule,
  Driver,
  FinancialTransaction,
  FoodCategory,
  FoodItem,
  Order,
  PayoutRecord,
  PlatformReview,
  PromotionCoupon,
  PromotionalBanner,
  RefundRequest,
  ServiceArea,
  SupportTicket,
  SystemSettings,
  Vendor,
} from '@/src/types';

export interface BootstrapPayload {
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
  notificationTemplates?: Array<{
    id: string;
    event_key: string;
    target: 'rider' | 'driver';
    title: string;
    body: string;
    is_active: boolean;
    updated_at?: string;
  }>;
  adminUsers: AdminUser[];
  auditLogs: AuditLogEntry[];
  settings: SystemSettings;
}

const delay = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/**
 * Centralized, replaceable API service layer for VEYRA.
 * When VITE_API_BASE_URL is configured, requests are routed to the shared User/Driver backend.
 * When unconfigured, clearly identified Sandbox data is returned without inventing fake backend claims.
 */
export const nexobitesApi = {
  isLiveBackend: backendConfig.isLiveBackendConfigured,

  async login(
    email: string,
    password: string,
    sandboxRole?: AdminRole
  ): Promise<AuthSession> {
    if (backendConfig.isLiveBackendConfigured) {
      return apiRequest<AuthSession>('/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    }

    await delay(280);
    const matched =
      INITIAL_ADMIN_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase()) ??
      INITIAL_ADMIN_USERS.find((u) => u.role === (sandboxRole ?? 'super_admin')) ??
      INITIAL_ADMIN_USERS[0];

    if (matched.status === 'suspended') {
      throw new Error('This administrator account is suspended. Contact a Super Admin.');
    }

    const user: AdminUser = {
      ...matched,
      email: email || matched.email,
      role: sandboxRole ?? matched.role,
      lastLogin: new Date().toISOString(),
    };

    return {
      user,
      token: `sandbox-session-${Date.now()}`,
      expiresAt: new Date(Date.now() + 8 * 3_600_000).toISOString(),
      mode: 'sandbox',
    };
  },

  async logout(): Promise<void> {
    if (backendConfig.isLiveBackendConfigured) {
      await apiRequest<void>('/admin/auth/logout', { method: 'POST' });
    }
  },

  async fetchDashboardBootstrap(): Promise<BootstrapPayload> {
    if (backendConfig.isLiveBackendConfigured) {
      return apiRequest<BootstrapPayload>('/admin/bootstrap');
    }

    await delay(220);
    return {
      orders: INITIAL_ORDERS,
      vendors: INITIAL_VENDORS,
      drivers: INITIAL_DRIVERS,
      customers: INITIAL_CUSTOMERS,
      transactions: INITIAL_TRANSACTIONS,
      payouts: INITIAL_PAYOUTS,
      refunds: INITIAL_REFUNDS,
      categories: INITIAL_CATEGORIES,
      foodItems: INITIAL_FOOD_ITEMS,
      promotions: INITIAL_PROMOTIONS,
      banners: INITIAL_BANNERS,
      deliveryCharges: INITIAL_DELIVERY_CHARGES,
      serviceAreas: INITIAL_SERVICE_AREAS,
      complaints: INITIAL_COMPLAINTS,
      tickets: INITIAL_TICKETS,
      reviews: INITIAL_REVIEWS,
      notifications: INITIAL_NOTIFICATIONS,
      adminUsers: INITIAL_ADMIN_USERS,
      auditLogs: INITIAL_AUDIT_LOGS,
      settings: INITIAL_SETTINGS,
    };
  },

  async mutate<T>(endpoint: string, method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', payload?: unknown): Promise<T | null> {
    if (backendConfig.isLiveBackendConfigured) {
      return apiRequest<T>(endpoint, {
        method,
        body: payload !== undefined ? JSON.stringify(payload) : undefined,
      });
    }
    await delay(120);
    return null;
  },
};
