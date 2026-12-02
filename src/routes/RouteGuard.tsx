import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { usePermissions } from '@/src/hooks/usePermissions';
import type { PageRouteId } from '@/src/types';

interface RouteGuardProps {
  route: PageRouteId;
  onNavigateDashboard: () => void;
  children: React.ReactNode;
}

export function RouteGuard({ route, onNavigateDashboard, children }: RouteGuardProps) {
  const { canAccessRoute, roleLabel } = usePermissions();

  if (!canAccessRoute(route)) {
    return (
      <div className="mx-auto my-16 max-w-md rounded-xl border border-[#E4DEFF] bg-white p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-red-50 text-[#DC2626]">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-[#202035]">Access Restricted</h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-500">
          Your current role (<span className="font-medium text-neutral-800">{roleLabel}</span>) does
          not include permission to view or modify this module. Contact a Super Admin to request
          elevated access.
        </p>
        <Button className="mt-6" onClick={onNavigateDashboard}>
          Return to Dashboard
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
