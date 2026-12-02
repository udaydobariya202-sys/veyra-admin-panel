import { useCallback, useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { DataProvider } from '@/src/contexts/DataContext';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import { RouteGuard } from '@/src/routes/RouteGuard';
import { ALL_NAV_ITEMS } from '@/src/routes/navConfig';
import { LoginPage } from '@/src/pages/LoginPage';
import { DashboardPage } from '@/src/pages/DashboardPage';
import { OrdersPage } from '@/src/pages/OrdersPage';
import { VendorsPage } from '@/src/pages/VendorsPage';
import { DriversPage } from '@/src/pages/DriversPage';
import { CustomersPage } from '@/src/pages/CustomersPage';
import { FinancePage } from '@/src/pages/FinancePage';
import { CatalogPage } from '@/src/pages/CatalogPage';
import { MarketingPage } from '@/src/pages/MarketingPage';
import { LogisticsPage } from '@/src/pages/LogisticsPage';
import { SupportPage } from '@/src/pages/SupportPage';
import { NotificationsPage } from '@/src/pages/NotificationsPage';
import { AdminUsersPage } from '@/src/pages/AdminUsersPage';
import { SettingsPage } from '@/src/pages/SettingsPage';
import type { PageRouteId } from '@/src/types';

const VALID_ROUTES = new Set<PageRouteId>(ALL_NAV_ITEMS.map((item) => item.id));

function parseRouteFromHash(): PageRouteId {
  const raw = window.location.hash.replace(/^#\/?/, '') as PageRouteId;
  return VALID_ROUTES.has(raw) ? raw : 'dashboard';
}

function AdminAppShell() {
  const { isAuthenticated } = useAuth();
  const [activeRoute, setActiveRoute] = useState<PageRouteId>(() => parseRouteFromHash());

  const handleNavigate = useCallback((route: PageRouteId) => {
    setActiveRoute(route);
    window.location.hash = `#/${route}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => setActiveRoute(parseRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case 'orders':
        return <OrdersPage />;
      case 'vendors':
        return <VendorsPage />;
      case 'drivers':
        return <DriversPage />;
      case 'customers':
        return <CustomersPage />;
      case 'finance':
        return <FinancePage />;
      case 'categories':
        return <CatalogPage mode="categories" />;
      case 'food-items':
        return <CatalogPage mode="food-items" />;
      case 'promotions':
        return <MarketingPage mode="promotions" />;
      case 'banners':
        return <MarketingPage mode="banners" />;
      case 'delivery-charges':
        return <LogisticsPage mode="delivery-charges" />;
      case 'service-areas':
        return <LogisticsPage mode="service-areas" />;
      case 'complaints':
        return <SupportPage mode="complaints" />;
      case 'support-tickets':
        return <SupportPage mode="support-tickets" />;
      case 'reviews':
        return <SupportPage mode="reviews" />;
      case 'notifications':
        return <NotificationsPage />;
      case 'admin-users':
        return <AdminUsersPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <DataProvider>
      <AdminLayout activeRoute={activeRoute} onNavigate={handleNavigate}>
        <RouteGuard route={activeRoute} onNavigateDashboard={() => handleNavigate('dashboard')}>
          {renderPage()}
        </RouteGuard>
      </AdminLayout>
    </DataProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AdminAppShell />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#FFFFFF',
            color: '#202035',
            border: '1px solid #E5E7EB',
            fontFamily: 'var(--font-sans)',
          },
        }}
      />
    </AuthProvider>
  );
}
