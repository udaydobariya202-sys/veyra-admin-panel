import { useMemo } from 'react';
import { useAuth } from '@/src/contexts/AuthContext';
import type { AdminRole, PageRouteId } from '@/src/types';

export type PermissionAction =
  | 'manage_orders'
  | 'cancel_orders'
  | 'manage_vendors'
  | 'suspend_vendors'
  | 'manage_drivers'
  | 'suspend_drivers'
  | 'manage_customers'
  | 'block_customers'
  | 'view_finance'
  | 'approve_payouts'
  | 'process_refunds'
  | 'manage_catalog'
  | 'manage_marketing'
  | 'manage_logistics'
  | 'manage_support'
  | 'send_notifications'
  | 'manage_admins'
  | 'manage_settings';

const ROLE_PERMISSIONS: Record<AdminRole, PermissionAction[]> = {
  super_admin: [
    'manage_orders',
    'cancel_orders',
    'manage_vendors',
    'suspend_vendors',
    'manage_drivers',
    'suspend_drivers',
    'manage_customers',
    'block_customers',
    'view_finance',
    'approve_payouts',
    'process_refunds',
    'manage_catalog',
    'manage_marketing',
    'manage_logistics',
    'manage_support',
    'send_notifications',
    'manage_admins',
    'manage_settings',
  ],
  operations_admin: [
    'manage_orders',
    'cancel_orders',
    'manage_vendors',
    'suspend_vendors',
    'manage_drivers',
    'suspend_drivers',
    'manage_customers',
    'view_finance',
    'manage_catalog',
    'manage_marketing',
    'manage_logistics',
    'manage_support',
    'send_notifications',
  ],
  support_admin: [
    'manage_orders',
    'manage_customers',
    'block_customers',
    'process_refunds',
    'manage_support',
    'send_notifications',
  ],
};

const RESTRICTED_ROUTES: Record<AdminRole, PageRouteId[]> = {
  super_admin: [],
  operations_admin: ['admin-users', 'settings'],
  support_admin: ['finance', 'delivery-charges', 'service-areas', 'banners', 'admin-users', 'settings'],
};

export function usePermissions() {
  const { session } = useAuth();
  const role: AdminRole = session?.user.role ?? 'support_admin';

  return useMemo(
    () => ({
      role,
      can: (action: PermissionAction) => ROLE_PERMISSIONS[role].includes(action),
      canAccessRoute: (route: PageRouteId) => !RESTRICTED_ROUTES[role].includes(route),
      roleLabel:
        role === 'super_admin'
          ? 'Super Admin'
          : role === 'operations_admin'
          ? 'Operations Admin'
          : 'Support Admin',
    }),
    [role]
  );
}
