import React, { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { useData } from '@/src/contexts/DataContext';
import { usePermissions } from '@/src/hooks/usePermissions';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Switch } from '@/src/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { StatusIndicator } from '@/src/components/shared/StatusIndicator';
import { formatCurrency, formatDate } from '@/src/utils/format';
import type { DeliveryChargeRule } from '@/src/types';

interface LogisticsPageProps {
  mode: 'delivery-charges' | 'service-areas';
}

export function LogisticsPage({ mode }: LogisticsPageProps) {
  const {
    deliveryCharges,
    serviceAreas,
    updateDeliveryCharge,
    createServiceArea,
    toggleServiceAreaActive,
  } = useData();
  const { can } = usePermissions();

  const [editingRule, setEditingRule] = useState<DeliveryChargeRule | null>(null);
  const [ruleForm, setRuleForm] = useState({
    baseFee: '',
    perKmRate: '',
    freeDeliveryThreshold: '',
    peakHourMultiplier: '',
    driverSharePercent: '',
  });

  const [areaOpen, setAreaOpen] = useState(false);
  const [areaForm, setAreaForm] = useState({
    name: '',
    city: 'San Francisco',
    postalCodes: '',
    radiusKm: '5',
    minOrderValue: '15',
    operatingHours: '08:00 – 00:00',
  });

  const openRuleEdit = (rule: DeliveryChargeRule) => {
    setEditingRule(rule);
    setRuleForm({
      baseFee: String(rule.baseFee),
      perKmRate: String(rule.perKmRate),
      freeDeliveryThreshold: String(rule.freeDeliveryThreshold),
      peakHourMultiplier: String(rule.peakHourMultiplier),
      driverSharePercent: String(rule.driverSharePercent),
    });
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule) return;
    await updateDeliveryCharge(editingRule.id, {
      baseFee: Number(ruleForm.baseFee),
      perKmRate: Number(ruleForm.perKmRate),
      freeDeliveryThreshold: Number(ruleForm.freeDeliveryThreshold),
      peakHourMultiplier: Number(ruleForm.peakHourMultiplier),
      driverSharePercent: Number(ruleForm.driverSharePercent),
    });
    setEditingRule(null);
  };

  const handleSaveArea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!areaForm.name.trim()) return;
    await createServiceArea({
      name: areaForm.name.trim(),
      city: areaForm.city.trim(),
      postalCodes: areaForm.postalCodes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      radiusKm: Number(areaForm.radiusKm) || 5,
      minOrderValue: Number(areaForm.minOrderValue) || 15,
      operatingHours: areaForm.operatingHours,
      isActive: true,
    });
    setAreaOpen(false);
    setAreaForm((f) => ({ ...f, name: '', postalCodes: '' }));
  };

  if (mode === 'delivery-charges') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Delivery Charges & Surge Pricing
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Configure zone-specific base fees, distance rates, free-delivery thresholds, and driver payout splits
          </p>
        </div>

        <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Delivery Zone</TableHead>
                <TableHead className="text-right">Base Fee</TableHead>
                <TableHead className="text-right">Per km</TableHead>
                <TableHead className="text-right">Free Threshold</TableHead>
                <TableHead className="text-right">Peak Multiplier</TableHead>
                <TableHead className="text-right">Driver Share</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveryCharges.map((rule) => (
                <TableRow key={rule.id}>
                  <TableCell className="text-xs font-semibold text-[#202035]">
                    {rule.zoneName}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {formatCurrency(rule.baseFee)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {formatCurrency(rule.perKmRate)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {formatCurrency(rule.freeDeliveryThreshold)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums text-[#B45309]">
                    {rule.peakHourMultiplier.toFixed(2)}×
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums text-[#6957F5]">
                    {rule.driverSharePercent}%
                  </TableCell>
                  <TableCell className="text-xs text-neutral-500 tabular-nums">
                    {formatDate(rule.updatedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    {can('manage_logistics') && (
                      <Button variant="ghost" size="sm" onClick={() => openRuleEdit(rule)}>
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <Dialog open={Boolean(editingRule)} onOpenChange={(open) => !open && setEditingRule(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Delivery Charges — {editingRule?.zoneName}</DialogTitle>
              <DialogDescription>
                Changes recalculate checkout fees and courier earnings immediately.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => void handleSaveRule(e)} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="dc-base">Base Fee ($)</Label>
                  <Input
                    id="dc-base"
                    type="number"
                    step="0.05"
                    min={0}
                    value={ruleForm.baseFee}
                    onChange={(e) => setRuleForm((f) => ({ ...f, baseFee: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dc-km">Per km Rate ($)</Label>
                  <Input
                    id="dc-km"
                    type="number"
                    step="0.05"
                    min={0}
                    value={ruleForm.perKmRate}
                    onChange={(e) => setRuleForm((f) => ({ ...f, perKmRate: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dc-free">Free Delivery Threshold ($)</Label>
                  <Input
                    id="dc-free"
                    type="number"
                    min={0}
                    value={ruleForm.freeDeliveryThreshold}
                    onChange={(e) =>
                      setRuleForm((f) => ({ ...f, freeDeliveryThreshold: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dc-peak">Peak Multiplier (×)</Label>
                  <Input
                    id="dc-peak"
                    type="number"
                    step="0.05"
                    min={1}
                    max={3}
                    value={ruleForm.peakHourMultiplier}
                    onChange={(e) =>
                      setRuleForm((f) => ({ ...f, peakHourMultiplier: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dc-share">Driver Share of Delivery Fee (%)</Label>
                <Input
                  id="dc-share"
                  type="number"
                  min={50}
                  max={100}
                  value={ruleForm.driverSharePercent}
                  onChange={(e) =>
                    setRuleForm((f) => ({ ...f, driverSharePercent: e.target.value }))
                  }
                  required
                />
              </div>
              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setEditingRule(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save Pricing</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Service Areas
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Service Areas & Coverage Zones
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Define active city polygons, postal coverage, minimum baskets, and dispatch hours
          </p>
        </div>
        {can('manage_logistics') && (
          <Button onClick={() => setAreaOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Add Service Area</span>
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Zone Name</TableHead>
              <TableHead>Postal Codes</TableHead>
              <TableHead className="text-right">Radius</TableHead>
              <TableHead className="text-right">Vendors / Drivers</TableHead>
              <TableHead className="text-right">Min Order</TableHead>
              <TableHead>Operating Hours</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {serviceAreas.map((area) => (
              <TableRow key={area.id}>
                <TableCell>
                  <div className="text-xs font-semibold text-[#202035]">{area.name}</div>
                  <div className="text-[11px] text-neutral-500">{area.city}</div>
                </TableCell>
                <TableCell className="font-mono text-xs text-neutral-600">
                  {area.postalCodes.join(', ')}
                </TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  {area.radiusKm.toFixed(1)} km
                </TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  {area.activeVendors} / {area.activeDrivers}
                </TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  {formatCurrency(area.minOrderValue)}
                </TableCell>
                <TableCell className="font-mono text-xs text-neutral-600 tabular-nums">
                  {area.operatingHours}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={area.isActive}
                      disabled={!can('manage_logistics')}
                      onCheckedChange={() => void toggleServiceAreaActive(area.id)}
                      aria-label={`Toggle ${area.name}`}
                    />
                    <StatusIndicator status={area.isActive ? 'active' : 'inactive'} showIcon={false} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={areaOpen} onOpenChange={setAreaOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Service Area</DialogTitle>
            <DialogDescription>Expand VEYRA ride service availability to a new zone.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleSaveArea(e)} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sa-name">Zone Name</Label>
                <Input
                  id="sa-name"
                  value={areaForm.name}
                  onChange={(e) => setAreaForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Sunset & Parkside"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sa-city">City</Label>
                <Input
                  id="sa-city"
                  value={areaForm.city}
                  onChange={(e) => setAreaForm((f) => ({ ...f, city: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sa-zip">Postal Codes (comma-separated)</Label>
              <Input
                id="sa-zip"
                value={areaForm.postalCodes}
                onChange={(e) => setAreaForm((f) => ({ ...f, postalCodes: e.target.value }))}
                placeholder="94122, 94116"
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sa-rad">Radius (km)</Label>
                <Input
                  id="sa-rad"
                  type="number"
                  step="0.5"
                  value={areaForm.radiusKm}
                  onChange={(e) => setAreaForm((f) => ({ ...f, radiusKm: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sa-min">Min Order ($)</Label>
                <Input
                  id="sa-min"
                  type="number"
                  value={areaForm.minOrderValue}
                  onChange={(e) => setAreaForm((f) => ({ ...f, minOrderValue: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sa-hrs">Hours</Label>
                <Input
                  id="sa-hrs"
                  value={areaForm.operatingHours}
                  onChange={(e) => setAreaForm((f) => ({ ...f, operatingHours: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setAreaOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Zone</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
