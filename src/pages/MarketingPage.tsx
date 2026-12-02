import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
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
import { formatCurrency, formatNumber } from '@/src/utils/format';
import type { PromotionCoupon, PromotionalBanner } from '@/src/types';

interface MarketingPageProps {
  mode: 'promotions' | 'banners';
}

const BANNER_SURFACE: Record<PromotionalBanner['accentTone'], string> = {
  emerald: 'bg-gradient-to-br from-[#0F2F1D] via-[#6957F5] to-[#6957F5] text-white',
  charcoal: 'bg-gradient-to-br from-[#202035] via-[#1C2430] to-[#273242] text-white',
  slate: 'bg-gradient-to-br from-[#1E293B] via-[#334155] to-[#475569] text-white',
  amber: 'bg-gradient-to-br from-[#451A03] via-[#78350F] to-[#92400E] text-white',
};

export function MarketingPage({ mode }: MarketingPageProps) {
  const {
    promotions,
    banners,
    createPromotion,
    togglePromotionActive,
    deletePromotion,
    createBanner,
    toggleBannerActive,
    deleteBanner,
  } = useData();
  const { can } = usePermissions();

  const [promoOpen, setPromoOpen] = useState(false);
  const [promoForm, setPromoForm] = useState({
    code: '',
    title: '',
    discountType: 'percentage' as PromotionCoupon['discountType'],
    discountValue: '15',
    minOrderAmount: '25',
    usageLimit: '1000',
    validFrom: '2026-11-25',
    validUntil: '2027-01-31',
    applicableScope: 'all_orders' as PromotionCoupon['applicableScope'],
  });
  const [deletePromo, setDeletePromo] = useState<PromotionCoupon | null>(null);

  const [bannerOpen, setBannerOpen] = useState(false);
  const [bannerForm, setBannerForm] = useState({
    title: '',
    subtitle: '',
    placement: 'home_hero' as PromotionalBanner['placement'],
    targetAudience: 'all_customers' as PromotionalBanner['targetAudience'],
    accentTone: 'emerald' as PromotionalBanner['accentTone'],
    ctaLabel: 'Order Now',
    startDate: '2026-11-25',
    endDate: '2027-01-31',
  });
  const [deleteBannerTarget, setDeleteBannerTarget] = useState<PromotionalBanner | null>(null);

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoForm.code.trim() || !promoForm.title.trim()) return;
    await createPromotion({
      code: promoForm.code.trim().toUpperCase(),
      title: promoForm.title.trim(),
      discountType: promoForm.discountType,
      discountValue: Number(promoForm.discountValue) || 0,
      minOrderAmount: Number(promoForm.minOrderAmount) || 0,
      maxDiscountAmount: promoForm.discountType === 'percentage' ? 20 : null,
      usageLimit: Number(promoForm.usageLimit) || 500,
      validFrom: promoForm.validFrom,
      validUntil: promoForm.validUntil,
      isActive: true,
      applicableScope: promoForm.applicableScope,
    });
    setPromoOpen(false);
    setPromoForm((f) => ({ ...f, code: '', title: '' }));
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerForm.title.trim()) return;
    await createBanner({
      ...bannerForm,
      title: bannerForm.title.trim(),
      subtitle: bannerForm.subtitle.trim(),
      isActive: true,
    });
    setBannerOpen(false);
    setBannerForm((f) => ({ ...f, title: '', subtitle: '' }));
  };

  if (mode === 'promotions') {
    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
              Promotions & Discount Coupons
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Create and monitor checkout coupon codes, minimum basket thresholds, and redemption limits
            </p>
          </div>
          {can('manage_marketing') && (
            <Button onClick={() => setPromoOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Create Coupon</span>
            </Button>
          )}
        </div>

        <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Coupon Code</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead className="text-right">Min Order</TableHead>
                <TableHead>Redemptions</TableHead>
                <TableHead>Validity Window</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {promotions.map((p) => {
                const pct = Math.min(100, Math.round((p.usageCount / Math.max(1, p.usageLimit)) * 100));
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="font-mono text-xs font-bold text-[#202035]">{p.code}</div>
                      <div className="text-[11px] text-neutral-500">{p.title}</div>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-[#6957F5]">
                      {p.discountType === 'percentage'
                        ? `${p.discountValue}% off`
                        : p.discountType === 'fixed_amount'
                        ? `${formatCurrency(p.discountValue)} off`
                        : 'Free Delivery'}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {formatCurrency(p.minOrderAmount)}
                    </TableCell>
                    <TableCell className="w-44">
                      <div className="flex justify-between text-[11px] font-mono tabular-nums text-neutral-600 mb-1">
                        <span>{formatNumber(p.usageCount)}</span>
                        <span className="text-neutral-400">/ {formatNumber(p.usageLimit)}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                        <div className="h-full bg-[#6957F5]" style={{ width: `${pct}%` }} />
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                      {p.validFrom} → {p.validUntil}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={p.isActive}
                          disabled={!can('manage_marketing')}
                          onCheckedChange={() => void togglePromotionActive(p.id)}
                          aria-label={`Toggle coupon ${p.code}`}
                        />
                        <StatusIndicator status={p.isActive ? 'active' : 'inactive'} showIcon={false} />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {can('manage_marketing') && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-neutral-400 hover:text-[#DC2626]"
                          onClick={() => setDeletePromo(p)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <Dialog open={promoOpen} onOpenChange={setPromoOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Promotional Coupon</DialogTitle>
              <DialogDescription>Configure code parameters and redemption caps.</DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => void handleSavePromo(e)} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="p-code">Coupon Code</Label>
                  <Input
                    id="p-code"
                    value={promoForm.code}
                    onChange={(e) => setPromoForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                    placeholder="SAVE20"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Discount Type</Label>
                  <Select
                    value={promoForm.discountType}
                    onValueChange={(v) =>
                      setPromoForm((f) => ({ ...f, discountType: v as PromotionCoupon['discountType'] }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Percentage (%)</SelectItem>
                      <SelectItem value="fixed_amount">Fixed Amount ($)</SelectItem>
                      <SelectItem value="free_delivery">Free Delivery</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-title">Campaign Title</Label>
                <Input
                  id="p-title"
                  value={promoForm.title}
                  onChange={(e) => setPromoForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Holiday Dinner Credit"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="p-val">Value</Label>
                  <Input
                    id="p-val"
                    type="number"
                    min={0}
                    value={promoForm.discountValue}
                    onChange={(e) => setPromoForm((f) => ({ ...f, discountValue: e.target.value }))}
                    disabled={promoForm.discountType === 'free_delivery'}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-min">Min Order ($)</Label>
                  <Input
                    id="p-min"
                    type="number"
                    min={0}
                    value={promoForm.minOrderAmount}
                    onChange={(e) => setPromoForm((f) => ({ ...f, minOrderAmount: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-cap">Usage Cap</Label>
                  <Input
                    id="p-cap"
                    type="number"
                    min={1}
                    value={promoForm.usageLimit}
                    onChange={(e) => setPromoForm((f) => ({ ...f, usageLimit: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="p-from">Valid From</Label>
                  <Input
                    id="p-from"
                    type="date"
                    value={promoForm.validFrom}
                    onChange={(e) => setPromoForm((f) => ({ ...f, validFrom: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-until">Valid Until</Label>
                  <Input
                    id="p-until"
                    type="date"
                    value={promoForm.validUntil}
                    onChange={(e) => setPromoForm((f) => ({ ...f, validUntil: e.target.value }))}
                  />
                </div>
              </div>
              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setPromoOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Coupon</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={Boolean(deletePromo)}
          onOpenChange={(open) => !open && setDeletePromo(null)}
          title={`Delete coupon ${deletePromo?.code}?`}
          description="Customers will no longer be able to redeem this code at checkout."
          confirmLabel="Delete Coupon"
          onConfirm={async () => {
            if (deletePromo) await deletePromotion(deletePromo.id);
          }}
        />
      </div>
    );
  }

  // Banners & Advertisements
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Banners & Advertisements
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Schedule promotional hero placements across the VEYRA User App and track CTR
          </p>
        </div>
        {can('manage_marketing') && (
          <Button onClick={() => setBannerOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>New Banner</span>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {banners.map((banner) => {
          const ctr =
            banner.impressions > 0 ? ((banner.clicks / banner.impressions) * 100).toFixed(1) : '0.0';
          return (
            <div
              key={banner.id}
              className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden flex flex-col"
            >
              {/* Crisp Editorial Vector Banner Preview */}
              <div className={`relative p-5 min-h-[152px] flex flex-col justify-between ${BANNER_SURFACE[banner.accentTone]}`}>
                <svg
                  className="pointer-events-none absolute right-0 top-0 h-full w-40 opacity-15"
                  viewBox="0 0 160 160"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="130" cy="30" r="68" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="130" cy="30" r="44" stroke="currentColor" strokeWidth="1" />
                  <circle cx="130" cy="30" r="20" stroke="currentColor" strokeWidth="1" />
                </svg>
                <div className="relative z-10 space-y-1.5">
                  <div className="text-[11px] font-medium text-white/75 capitalize">
                    {banner.placement.replace(/_/g, ' ')} · {banner.targetAudience.replace(/_/g, ' ')}
                  </div>
                  <h3 className="font-display text-base font-bold leading-snug">{banner.title}</h3>
                  <p className="text-xs text-white/80 line-clamp-2">{banner.subtitle}</p>
                </div>
                <div className="relative z-10 pt-3">
                  <span className="inline-flex items-center rounded-md bg-white/15 px-2.5 py-1 text-xs font-medium text-white">
                    {banner.ctaLabel}
                  </span>
                </div>
              </div>

              {/* Metrics & Controls */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-neutral-400 block">Impressions</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatNumber(banner.impressions)}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block">Clicks</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatNumber(banner.clicks)}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block">CTR</span>
                    <span className="font-mono font-semibold tabular-nums text-[#6957F5]">
                      {ctr}%
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-neutral-100 pt-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={banner.isActive}
                      disabled={!can('manage_marketing')}
                      onCheckedChange={() => void toggleBannerActive(banner.id)}
                      aria-label={`Toggle banner ${banner.title}`}
                    />
                    <span className="text-neutral-500 font-mono text-[11px]">
                      {banner.startDate} → {banner.endDate}
                    </span>
                  </div>
                  {can('manage_marketing') && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-neutral-400 hover:text-[#DC2626]"
                      onClick={() => setDeleteBannerTarget(banner)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={bannerOpen} onOpenChange={setBannerOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Promotional Banner</DialogTitle>
            <DialogDescription>Publish a scheduled placement in the Customer App.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleSaveBanner(e)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="b-title">Headline</Label>
              <Input
                id="b-title"
                value={bannerForm.title}
                onChange={(e) => setBannerForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Weekend Artisan Deals"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="b-sub">Subtitle</Label>
              <Input
                id="b-sub"
                value={bannerForm.subtitle}
                onChange={(e) => setBannerForm((f) => ({ ...f, subtitle: e.target.value }))}
                placeholder="Save up to 20% from selected neighborhood kitchens."
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Placement</Label>
                <Select
                  value={bannerForm.placement}
                  onValueChange={(v) =>
                    setBannerForm((f) => ({ ...f, placement: v as PromotionalBanner['placement'] }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="home_hero">Home Hero</SelectItem>
                    <SelectItem value="category_spotlight">Category Spotlight</SelectItem>
                    <SelectItem value="checkout_upsell">Checkout Upsell</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Theme Surface</Label>
                <Select
                  value={bannerForm.accentTone}
                  onValueChange={(v) =>
                    setBannerForm((f) => ({ ...f, accentTone: v as PromotionalBanner['accentTone'] }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="emerald">Emerald Forest</SelectItem>
                    <SelectItem value="charcoal">Obsidian Charcoal</SelectItem>
                    <SelectItem value="slate">Slate Neutral</SelectItem>
                    <SelectItem value="amber">Warm Espresso</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="b-start">Start Date</Label>
                <Input
                  id="b-start"
                  type="date"
                  value={bannerForm.startDate}
                  onChange={(e) => setBannerForm((f) => ({ ...f, startDate: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="b-end">End Date</Label>
                <Input
                  id="b-end"
                  type="date"
                  value={bannerForm.endDate}
                  onChange={(e) => setBannerForm((f) => ({ ...f, endDate: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setBannerOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Publish Banner</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteBannerTarget)}
        onOpenChange={(open) => !open && setDeleteBannerTarget(null)}
        title={`Remove banner "${deleteBannerTarget?.title}"?`}
        description="This immediately withdraws the advertisement from customer app slots."
        confirmLabel="Remove Banner"
        onConfirm={async () => {
          if (deleteBannerTarget) await deleteBanner(deleteBannerTarget.id);
        }}
      />
    </div>
  );
}
