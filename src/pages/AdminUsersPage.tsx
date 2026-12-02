import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, Search } from 'lucide-react';
import { useData } from '@/src/contexts/DataContext';
import { useAuth } from '@/src/contexts/AuthContext';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { StatusIndicator } from '@/src/components/shared/StatusIndicator';
import { ConfirmDialog } from '@/src/components/shared/ConfirmDialog';
import { formatDateTime } from '@/src/utils/format';
import type { AdminRole, AdminUser } from '@/src/types';

const PERMISSION_MATRIX = [
  { capability: 'Orders Lifecycle & Dispatch', super: true, ops: true, support: true },
  { capability: 'Cancel Orders / Mark Failed', super: true, ops: true, support: false },
  { capability: 'Vendors & Drivers Onboarding', super: true, ops: true, support: false },
  { capability: 'Suspend Vendors / Drivers', super: true, ops: true, support: false },
  { capability: 'Block / Unblock Customers', super: true, ops: false, support: true },
  { capability: 'Approve Vendor & Driver Payouts', super: true, ops: false, support: false },
  { capability: 'Process Customer Refunds', super: true, ops: false, support: true },
  { capability: 'Catalog, Promotions & Delivery Zones', super: true, ops: true, support: false },
  { capability: 'Complaints, Support Tickets & Reviews', super: true, ops: true, support: true },
  { capability: 'Admin Users, RBAC & System Settings', super: true, ops: false, support: false },
];

export function AdminUsersPage() {
  const { adminUsers, auditLogs, createAdminUser, updateAdminUser } = useData();
  const { session } = useAuth();

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'operations_admin' as AdminRole,
    department: 'Dispatch & Vendor Ops',
  });
  const [suspendTarget, setSuspendTarget] = useState<AdminUser | null>(null);
  const [auditSearch, setAuditSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter(
      (log) =>
        !q ||
        log.actorName.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.module.toLowerCase().includes(q) ||
        log.target.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q)
    );
  }, [auditLogs, auditSearch]);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.includes('@')) return;
    await createAdminUser(form);
    setAddOpen(false);
    setForm({
      name: '',
      email: '',
      role: 'operations_admin',
      department: 'Dispatch & Vendor Ops',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Admin Users, Permissions & Audit Logs
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Enforce least-privilege administrative roles and inspect immutable activity logs
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>Add Admin User</span>
        </Button>
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Admin Team ({adminUsers.length})</TabsTrigger>
          <TabsTrigger value="matrix">Role Permission Matrix</TabsTrigger>
          <TabsTrigger value="audit">Activity & Audit Logs ({auditLogs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Administrator</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>MFA</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Last Login</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adminUsers.map((adm) => {
                  const isSelf = adm.email === session?.user.email;
                  return (
                    <TableRow key={adm.id}>
                      <TableCell>
                        <div className="text-xs font-semibold text-[#202035]">
                          {adm.name} {isSelf && <span className="text-[#6957F5]">(You)</span>}
                        </div>
                        <div className="text-[11px] text-neutral-500">{adm.email}</div>
                      </TableCell>
                      <TableCell className="text-xs text-neutral-600">{adm.department}</TableCell>
                      <TableCell>
                        <Select
                          value={adm.role}
                          disabled={isSelf}
                          onValueChange={(val) =>
                            void updateAdminUser(adm.id, { role: val as AdminRole })
                          }
                        >
                          <SelectTrigger className="h-8 w-[165px] text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="super_admin">Super Admin</SelectItem>
                            <SelectItem value="operations_admin">Operations Admin</SelectItem>
                            <SelectItem value="support_admin">Support Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-xs text-neutral-600">
                        {adm.mfaEnabled ? 'Enabled' : 'Disabled'}
                      </TableCell>
                      <TableCell>
                        <StatusIndicator status={adm.status} />
                      </TableCell>
                      <TableCell className="text-right text-xs text-neutral-500 tabular-nums">
                        {adm.lastLogin === 'Never' ? 'Never' : formatDateTime(adm.lastLogin)}
                      </TableCell>
                      <TableCell className="text-right">
                        {!isSelf && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className={adm.status === 'active' ? 'text-[#DC2626]' : 'text-[#6957F5]'}
                            onClick={() => setSuspendTarget(adm)}
                          >
                            {adm.status === 'active' ? 'Suspend' : 'Activate'}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="matrix">
          <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Platform Capability</TableHead>
                  <TableHead className="text-center">Super Admin</TableHead>
                  <TableHead className="text-center">Operations Admin</TableHead>
                  <TableHead className="text-center">Support Admin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {PERMISSION_MATRIX.map((row) => (
                  <TableRow key={row.capability}>
                    <TableCell className="text-xs font-medium text-[#202035]">{row.capability}</TableCell>
                    <TableCell className="text-center">
                      {row.super ? (
                        <Check className="h-4 w-4 text-[#6957F5] mx-auto" />
                      ) : (
                        <Minus className="h-4 w-4 text-neutral-300 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {row.ops ? (
                        <Check className="h-4 w-4 text-[#6957F5] mx-auto" />
                      ) : (
                        <Minus className="h-4 w-4 text-neutral-300 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {row.support ? (
                        <Check className="h-4 w-4 text-[#6957F5] mx-auto" />
                      ) : (
                        <Minus className="h-4 w-4 text-neutral-300 mx-auto" />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="audit" className="space-y-3">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <Input
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Filter audit logs by actor, module, or action..."
              className="pl-9"
            />
          </div>

          <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Administrator</TableHead>
                  <TableHead>Action / Module</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-mono text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(log.timestamp)}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-semibold">{log.actorName}</div>
                      <div className="text-[11px] text-neutral-400 capitalize">
                        {log.actorRole.replace('_', ' ')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-[#202035]">{log.action}</div>
                      <div className="text-[11px] text-neutral-500">{log.module}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-neutral-700">{log.target}</TableCell>
                    <TableCell className="text-xs text-neutral-600 max-w-md">{log.details}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Administrator</DialogTitle>
            <DialogDescription>Provision an admin seat with role-based permissions.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleCreateAdmin(e)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="a-name">Full Name</Label>
              <Input
                id="a-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Hannah Brooks"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="a-email">Work Email</Label>
              <Input
                id="a-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="hannah@veyra.io"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select
                  value={form.role}
                  onValueChange={(v) => setForm((f) => ({ ...f, role: v as AdminRole }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                    <SelectItem value="operations_admin">Operations Admin</SelectItem>
                    <SelectItem value="support_admin">Support Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-dept">Department</Label>
                <Input
                  id="a-dept"
                  value={form.department}
                  onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  required
                />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Admin</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(suspendTarget)}
        onOpenChange={(open) => !open && setSuspendTarget(null)}
        title={
          suspendTarget?.status === 'active'
            ? `Suspend ${suspendTarget.name}?`
            : `Reactivate ${suspendTarget?.name}?`
        }
        description={
          suspendTarget?.status === 'active'
            ? 'Revokes dashboard access immediately and invalidates active tokens.'
            : 'Restores dashboard access under the assigned role.'
        }
        confirmLabel={suspendTarget?.status === 'active' ? 'Suspend Admin' : 'Activate Admin'}
        variant={suspendTarget?.status === 'active' ? 'destructive' : 'default'}
        onConfirm={async () => {
          if (suspendTarget) {
            await updateAdminUser(suspendTarget.id, {
              status: suspendTarget.status === 'active' ? 'suspended' : 'active',
            });
          }
        }}
      />
    </div>
  );
}
