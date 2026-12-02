import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Shield,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useData } from '@/src/contexts/DataContext';
import { usePermissions } from '@/src/hooks/usePermissions';
import { NAV_GROUPS, getNavItem } from '@/src/routes/navConfig';
import { backendConfig } from '@/src/services/apiClient';
import { Button } from '@/src/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import { getInitials } from '@/src/utils/format';
import { VeyraLogo } from '@/src/components/shared/VeyraLogo';
import type { AdminRole, PageRouteId } from '@/src/types';

interface AdminLayoutProps {
  activeRoute: PageRouteId;
  onNavigate: (route: PageRouteId) => void;
  children: React.ReactNode;
}

export function AdminLayout({ activeRoute, onNavigate, children }: AdminLayoutProps) {
  const { session, logout, switchSandboxRole } = useAuth();
  const { refreshData, isLoading } = useData();
  const { canAccessRoute, roleLabel } = usePermissions();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const group of NAV_GROUPS) {
      initial[group.id] = group.defaultOpen ?? true;
    }
    return initial;
  });

  const currentNav = getNavItem(activeRoute);

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleSelectRoute = (route: PageRouteId) => {
    onNavigate(route);
    setMobileMenuOpen(false);
    // Ensure parent group is expanded
    const parentGroup = NAV_GROUPS.find((g) => g.items.some((item) => item.id === route));
    if (parentGroup) {
      setOpenGroups((prev) => ({ ...prev, [parentGroup.id]: true }));
    }
  };

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E4DEFF] px-4">
        <button
          type="button"
          onClick={() => handleSelectRoute('dashboard')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6957F5] rounded-md"
        >
          <VeyraLogo size="sm" tone="light" showWordmark={!collapsed} />
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expandable Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
        {NAV_GROUPS.map((group) => {
          const accessibleItems = group.items.filter((item) => canAccessRoute(item.id));
          if (accessibleItems.length === 0) return null;
          const isOpen = collapsed ? true : (openGroups[group.id] ?? true);

          return (
            <div key={group.id}>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="mb-1.5 flex w-full items-center justify-between px-2 py-1 text-xs font-medium text-neutral-500 hover:text-[#202035] transition-colors"
                >
                  <span className="truncate">{group.label}</span>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                  )}
                </button>
              )}

              {isOpen && (
                <ul className="space-y-0.5">
                  {accessibleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeRoute === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectRoute(item.id)}
                          title={collapsed ? item.label : undefined}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150 ${
                            isActive
                              ? 'bg-[#F0ECFF] text-[#6957F5]'
                              : 'text-[#8989A5] hover:bg-[#F0ECFF]/60 hover:text-[#202035]'
                          } ${collapsed ? 'justify-center px-2' : ''}`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-[#6957F5]' : 'text-[#8989A5]'
                            }`}
                            aria-hidden="true"
                          />
                          {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Sidebar Footer: Environment clarity (never fake telemetry) */}
      <div className="shrink-0 border-t border-[#E4DEFF] p-3">
        {collapsed ? (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expand sidebar"
            className="mx-auto flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-[#202035]"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        ) : (
          <div className="px-2 py-1 text-xs text-neutral-500 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-medium text-neutral-700">
                {backendConfig.isLiveBackendConfigured ? 'Shared API Connected' : 'Sandbox Data Mode'}
              </span>
            </div>
            <p className="text-[11px] leading-snug text-[#8989A5]">
              {backendConfig.isLiveBackendConfigured
                ? 'Synced with VEYRA User & Driver backend'
                : 'Set VITE_API_BASE_URL to connect live backend'}
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F8FF] text-[#202035]">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-[#E4DEFF] bg-white transition-[width] duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[256px]'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile / Tablet Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-neutral-950/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full bg-white border-r border-[#E4DEFF] shadow-2xl">
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 z-20 rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E4DEFF] bg-white/95 backdrop-blur-xs px-4 sm:px-6">
          {/* Zone 1: Mobile trigger + Breadcrumb trail */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4DEFF] text-neutral-700 hover:bg-neutral-50"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-neutral-400 whitespace-nowrap">
                {currentNav.section}
              </span>
              <span className="hidden sm:inline text-neutral-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-display text-sm sm:text-base font-semibold text-[#202035] truncate whitespace-nowrap">
                {currentNav.label}
              </h1>
            </div>
          </div>

          {/* Zone 2 & 3: Refresh + Account Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refreshData()}
              disabled={isLoading}
              className="hidden sm:inline-flex"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 rounded-lg border border-[#E4DEFF] bg-white px-2.5 py-1.5 text-left transition-colors hover:bg-[#F0ECFF]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6957F5]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#6957F5] text-xs font-semibold text-white">
                    {getInitials(session?.user.name ?? 'Admin')}
                  </span>
                  <div className="hidden md:block leading-tight pr-1">
                    <div className="text-xs font-semibold text-[#202035] whitespace-nowrap">
                      {session?.user.name}
                    </div>
                    <div className="text-[11px] text-[#8989A5] whitespace-nowrap">
                      {roleLabel}
                    </div>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-neutral-400 hidden md:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>
                  <div className="text-xs font-semibold text-[#202035]">{session?.user.name}</div>
                  <div className="text-[11px] font-normal text-neutral-500 truncate">
                    {session?.user.email}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                {session?.mode === 'sandbox' && (
                  <>
                    <DropdownMenuLabel className="text-[11px] text-neutral-400">
                      Preview RBAC Role (Sandbox)
                    </DropdownMenuLabel>
                    {(
                      [
                        { role: 'super_admin', label: 'Super Admin' },
                        { role: 'operations_admin', label: 'Operations Admin' },
                        { role: 'support_admin', label: 'Support Admin' },
                      ] as { role: AdminRole; label: string }[]
                    ).map((opt) => (
                      <DropdownMenuItem
                        key={opt.role}
                        onClick={() => switchSandboxRole(opt.role)}
                        className="justify-between"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Shield className="h-3.5 w-3.5 text-neutral-400" />
                          {opt.label}
                        </span>
                        {session.user.role === opt.role && (
                          <span className="text-[11px] font-medium text-[#6957F5]">Active</span>
                        )}
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                  </>
                )}

                <DropdownMenuItem
                  onClick={() => void logout()}
                  className="text-[#DC2626] focus:text-[#DC2626] focus:bg-red-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
