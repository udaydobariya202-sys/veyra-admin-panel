import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useData } from '@/src/contexts/DataContext';
import { backendConfig } from '@/src/services/apiClient';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Switch } from '@/src/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { ConfirmDialog } from '@/src/components/shared/ConfirmDialog';
import { StatusIndicator } from '@/src/components/shared/StatusIndicator';
import type { SystemSettings } from '@/src/types';

export function SettingsPage() {
  const { settings, updateSettings } = useData();
  const [form, setForm] = useState<SystemSettings>(settings);
  const [confirmMaintenance, setConfirmMaintenance] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(form);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
          System Settings & Shared Backend Integration
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Configure platform-wide defaults, compliance rules, and shared Vendor/Driver backend bindings
        </p>
      </div>

      <Tabs defaultValue="platform">
        <TabsList>
          <TabsTrigger value="platform">Platform Configuration</TabsTrigger>
          <TabsTrigger value="backend">Shared Backend Integration</TabsTrigger>
        </TabsList>

        <TabsContent value="platform">
          <form
            onSubmit={(e) => void handleSave(e)}
            className="rounded-xl border border-[#E4DEFF] bg-white p-6 space-y-6 max-w-3xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="s-name">Platform Name</Label>
                <Input
                  id="s-name"
                  value={form.platformName}
                  onChange={(e) => setForm((f) => ({ ...f, platformName: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-currency">Default Currency</Label>
                <Input
                  id="s-currency"
                  value={form.defaultCurrency}
                  onChange={(e) => setForm((f) => ({ ...f, defaultCurrency: e.target.value.toUpperCase() }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-email">Support Email</Label>
                <Input
                  id="s-email"
                  type="email"
                  value={form.supportEmail}
                  onChange={(e) => setForm((f) => ({ ...f, supportEmail: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-phone">Support Phone</Label>
                <Input
                  id="s-phone"
                  value={form.supportPhone}
                  onChange={(e) => setForm((f) => ({ ...f, supportPhone: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-comm">Default Vendor Commission (%)</Label>
                <Input
                  id="s-comm"
                  type="number"
                  step="0.5"
                  min={0}
                  max={45}
                  value={form.defaultCommissionPercent}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, defaultCommissionPercent: Number(e.target.value) }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-tax">Default Tax Rate (%)</Label>
                <Input
                  id="s-tax"
                  type="number"
                  step="0.1"
                  min={0}
                  max={25}
                  value={form.taxRatePercent}
                  onChange={(e) => setForm((f) => ({ ...f, taxRatePercent: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-cancel">Auto-Cancel Unaccepted Order (min)</Label>
                <Input
                  id="s-cancel"
                  type="number"
                  min={2}
                  max={30}
                  value={form.autoCancelUnacceptedMinutes}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, autoCancelUnacceptedMinutes: Number(e.target.value) }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-radius">Driver Dispatch Radius (km)</Label>
                <Input
                  id="s-radius"
                  type="number"
                  step="0.5"
                  min={1}
                  max={25}
                  value={form.driverAssignmentRadiusKm}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, driverAssignmentRadiusKm: Number(e.target.value) }))
                  }
                />
              </div>
            </div>

            <div className="divide-y divide-neutral-100 border-t border-[#E4DEFF] pt-2">
              {(
                [
                  {
                    key: 'requireVendorDocumentVerification',
                    label: 'Require Vendor Document Verification',
                    desc: 'Hold new kitchens in Pending Approval until business & hygiene permits are verified.',
                  },
                  {
                    key: 'requireDriverBackgroundCheck',
                    label: 'Require Driver Background Clearance',
                    desc: 'Block Driver App dispatch eligibility until license and safety documents pass review.',
                  },
                  {
                    key: 'enableScheduledOrders',
                    label: 'Allow Scheduled Future Orders',
                    desc: 'Enable customers to schedule delivery windows up to 72 hours ahead.',
                  },
                  {
                    key: 'enableCashOnDelivery',
                    label: 'Allow Cash on Delivery (COD)',
                    desc: 'Permit cash collection by drivers on eligible low-risk accounts.',
                  },
                ] as const
              ).map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <div className="text-xs font-semibold text-[#202035]">{item.label}</div>
                    <div className="text-[11px] text-neutral-500">{item.desc}</div>
                  </div>
                  <Switch
                    checked={form[item.key]}
                    onCheckedChange={(checked) => setForm((f) => ({ ...f, [item.key]: checked }))}
                  />
                </div>
              ))}

              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <div className="text-xs font-semibold text-[#DC2626]">Platform Maintenance Mode</div>
                  <div className="text-[11px] text-neutral-500">
                    Temporarily pause new customer checkouts while keeping active deliveries running.
                  </div>
                </div>
                <Switch
                  checked={form.maintenanceMode}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setConfirmMaintenance(true);
                    } else {
                      setForm((f) => ({ ...f, maintenanceMode: false }));
                    }
                  }}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit">
                <Save className="h-4 w-4" />
                <span>Save Settings</span>
              </Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="backend">
          <div className="rounded-xl border border-[#E4DEFF] bg-white p-6 space-y-5 max-w-3xl">
            <div>
              <h3 className="text-sm font-semibold text-[#202035]">
                Shared User App & Driver App Backend Contract
              </h3>
              <p className="text-xs text-[#8989A5] mt-1 leading-relaxed">
                VEYRA Super Admin uses a centralized API adapter (<code className="font-mono">src/services/nexobitesApi.ts</code>)
                configured purely through Vite environment variables. No duplicate database or
                disconnected backend is created. When environment variables are unset, the UI
                transparently runs on clearly labeled Sandbox Data.
              </p>
            </div>

            <div className="divide-y divide-neutral-100 border-y border-[#E4DEFF] text-xs">
              <div className="flex items-center justify-between py-3">
                <div>
                  <div className="font-mono font-semibold text-[#202035]">VITE_API_BASE_URL</div>
                  <div className="text-neutral-500">Shared REST API base URL (Orders, Vendors, Drivers, Finance)</div>
                </div>
                <StatusIndicator
                  status={backendConfig.isLiveBackendConfigured ? 'active' : 'pending'}
                />
              </div>
              <div className="flex items-center justify-between py-3">
                <div>
                  <div className="font-mono font-semibold text-[#202035]">VITE_WS_URL</div>
                  <div className="text-neutral-500">Existing real-time WebSocket stream for order & driver updates</div>
                </div>
                <StatusIndicator
                  status={backendConfig.isRealtimeConfigured ? 'active' : 'pending'}
                />
              </div>
              <div className="flex items-center justify-between py-3">
                <div>
                  <div className="font-mono font-semibold text-[#202035]">VITE_LOCATION_API_URL</div>
                  <div className="text-neutral-500">Live courier GPS coordinates feed from Driver App</div>
                </div>
                <StatusIndicator
                  status={backendConfig.isLocationApiConfigured ? 'active' : 'pending'}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#202035]">Adapter Endpoint Mapping</div>
              <pre className="rounded-lg bg-neutral-50 border border-[#E4DEFF] p-4 font-mono text-[11px] text-neutral-700 overflow-x-auto leading-relaxed">
{`POST   /admin/auth/login                  -> Authenticate & receive Bearer JWT
GET    /admin/bootstrap                   -> Fetch synchronized operational entities
PATCH  /admin/orders/:id/status           -> Update order lifecycle (syncs Vendor/Driver apps)
POST   /admin/orders/:id/assign-driver    -> Dispatch available courier
PATCH  /admin/vendors/:id/status          -> Approve, suspend, or reactivate partner kitchen
PATCH  /admin/drivers/:id/status          -> Approve, suspend, or reactivate courier
POST   /admin/finance/payouts/:id/approve -> Release vendor or driver payout settlement`}
              </pre>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirmMaintenance}
        onOpenChange={setConfirmMaintenance}
        title="Enable Platform Maintenance Mode?"
        description="Customers will temporarily see a maintenance notice and cannot submit new orders until you disable maintenance mode and save."
        confirmLabel="Enable Maintenance Mode"
        onConfirm={() => {
          setForm((f) => ({ ...f, maintenanceMode: true }));
        }}
      />
    </div>
  );
}
