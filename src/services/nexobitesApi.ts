import { apiRequest, backendConfig } from '@/src/services/apiClient';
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
    status_label?: string;
    target: 'rider' | 'driver';
    title: string;
    body: string;
    channel_id?: string;
    sound?: string;
    icon_url?: string;
    is_active: boolean;
    locked?: boolean;
    updated_at?: string;
  }>;
  adminUsers: AdminUser[];
  auditLogs: AuditLogEntry[];
  settings: SystemSettings;
}

/**
 * Live API service layer for VEYRA Admin Panel.
 * All requests route directly to the shared VEYRA backend (no sandbox/dummy fallbacks).
 */
export const nexobitesApi = {
  isLiveBackend: backendConfig.isLiveBackendConfigured,

  async login(
    email: string,
    password: string,
    _role?: AdminRole
  ): Promise<AuthSession> {
    return apiRequest<AuthSession>('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async logout(): Promise<void> {
    await apiRequest<void>('/admin/auth/logout', { method: 'POST' });
  },

  async fetchDashboardBootstrap(): Promise<BootstrapPayload> {
    return apiRequest<BootstrapPayload>('/admin/bootstrap');
  },

  async mutate<T>(
    endpoint: string,
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    payload?: unknown
  ): Promise<T | null> {
    return apiRequest<T>(endpoint, {
      method,
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
    });
  },
};
