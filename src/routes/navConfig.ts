import {
  AlertTriangle,
  Bell,
  DollarSign,
  FolderTree,
  Headphones,
  Image,
  LayoutDashboard,
  MapPin,
  Percent,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PageRouteId } from '@/src/types';

export interface NavItemConfig {
  id: PageRouteId;
  label: string;
  icon: LucideIcon;
  section: string;
  description: string;
}

export interface NavGroupConfig {
  id: string;
  label: string;
  defaultOpen?: boolean;
  items: NavItemConfig[];
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'core',
    label: 'Overview & Dispatch',
    defaultOpen: true,
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        section: 'Overview',
        description: 'Platform performance, ride bookings, revenue, and live fleet pulse',
      },
      {
        id: 'orders',
        label: 'Ride Bookings',
        icon: ShoppingBag,
        section: 'Operations',
        description: 'End-to-end ride lifecycle tracking, dispatch, and intervention',
      },
      {
        id: 'vendors',
        label: 'Fleet Partners',
        icon: Store,
        section: 'Operations',
        description: 'Fleet operators, onboarding approvals, documents, and commissions',
      },
      {
        id: 'drivers',
        label: 'Drivers',
        icon: Truck,
        section: 'Operations',
        description: 'Driver roster, document verification, earnings, and live map',
      },
      {
        id: 'customers',
        label: 'Passengers',
        icon: Users,
        section: 'Operations',
        description: 'Passenger profiles, ride history, reviews, and account status',
      },
    ],
  },
  {
    id: 'finance',
    label: 'Finance & Pricing',
    defaultOpen: true,
    items: [
      {
        id: 'finance',
        label: 'Financials & Payouts',
        icon: Wallet,
        section: 'Finance',
        description: 'Ride revenue splits, partner & driver payouts, refunds, and ledger exports',
      },
      {
        id: 'delivery-charges',
        label: 'Fare & Surge Rules',
        icon: DollarSign,
        section: 'Logistics',
        description: 'Zone base fares, per-kilometer pricing, and surge multipliers',
      },
      {
        id: 'service-areas',
        label: 'Service Areas',
        icon: MapPin,
        section: 'Logistics',
        description: 'Active ride zones, coverage areas, and operating windows',
      },
    ],
  },
  {
    id: 'catalog',
    label: 'Catalog & Growth',
    defaultOpen: false,
    items: [
      {
        id: 'categories',
        label: 'Vehicle Categories',
        icon: FolderTree,
        section: 'Catalog',
        description: 'Ride fleet vehicle taxonomy and visibility ordering',
      },
      {
        id: 'food-items',
        label: 'Vehicle Classes',
        icon: UtensilsCrossed,
        section: 'Catalog',
        description: 'Cross-fleet vehicle tier availability and performance',
      },
      {
        id: 'promotions',
        label: 'Promotions & Coupons',
        icon: Percent,
        section: 'Growth',
        description: 'Ride promo codes, redemption caps, and campaign rules',
      },
      {
        id: 'banners',
        label: 'Banners & Ads',
        icon: Image,
        section: 'Growth',
        description: 'User app placements, schedules, and engagement metrics',
      },
    ],
  },
  {
    id: 'trust',
    label: 'Support & Quality',
    defaultOpen: false,
    items: [
      {
        id: 'complaints',
        label: 'Complaints',
        icon: AlertTriangle,
        section: 'Support',
        description: 'Ride incidents, severity triage, and resolution tracking',
      },
      {
        id: 'support-tickets',
        label: 'Support Tickets',
        icon: Headphones,
        section: 'Support',
        description: 'Passenger, partner, and driver inbox conversations',
      },
      {
        id: 'reviews',
        label: 'Reviews & Ratings',
        icon: Star,
        section: 'Quality',
        description: 'Ratings moderation across fleet partners and drivers',
      },
      {
        id: 'notifications',
        label: 'Notifications',
        icon: Bell,
        section: 'Engagement',
        description: 'Targeted push, in-app, and email operational broadcasts',
      },
    ],
  },
  {
    id: 'system',
    label: 'Administration',
    defaultOpen: false,
    items: [
      {
        id: 'admin-users',
        label: 'Admins & Audit Logs',
        icon: ShieldCheck,
        section: 'Security',
        description: 'Role-based access control, team members, and audit trail',
      },
      {
        id: 'settings',
        label: 'System Settings',
        icon: Settings,
        section: 'System',
        description: 'Platform defaults, commission rules, and backend API contract',
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItemConfig[] = NAV_GROUPS.flatMap((g) => g.items);

export function getNavItem(route: PageRouteId): NavItemConfig {
  return ALL_NAV_ITEMS.find((item) => item.id === route) ?? ALL_NAV_ITEMS[0];
}
