import React, { useMemo, useRef, useState } from 'react';
import { ImagePlus, Plus, Search, Star, Trash2, Upload, X } from 'lucide-react';
import { useData } from '@/src/contexts/DataContext';
import { usePermissions } from '@/src/hooks/usePermissions';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Switch } from '@/src/components/ui/switch';
import { Textarea } from '@/src/components/ui/textarea';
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
import { EmptyState } from '@/src/components/shared/EmptyState';
import { formatCurrency, formatNumber } from '@/src/utils/format';
import type { FoodCategory } from '@/src/types';

interface CatalogPageProps {
  mode: 'categories' | 'food-items';
}

export function CatalogPage({ mode }: CatalogPageProps) {
  const {
    categories,
    foodItems,
    createCategory,
    toggleCategoryActive,
    deleteCategory,
    toggleFoodItemAvailability,
  } = useData();
  const { can } = usePermissions();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catLogoUrl, setCatLogoUrl] = useState('');
  const [catBaseFare, setCatBaseFare] = useState('40');
  const [catPerKm, setCatPerKm] = useState('12');
  const [catSeats, setCatSeats] = useState('4');
  const [catScheduleType, setCatScheduleType] = useState<'both' | 'instant'>('both');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FoodCategory | null>(null);

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCatLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter(
      (c) => !q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
  }, [categories, search]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foodItems.filter((item) => {
      if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.vendorName.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q)
      );
    });
  }, [foodItems, categoryFilter, search]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const scheduleLabel = catScheduleType === 'both' ? 'Instant & Scheduled' : 'Instant Only';
    const summary = [
      `Base ₹${catBaseFare || '0'}`,
      `₹${catPerKm || '0'}/km`,
      `${catSeats || '4'} seats`,
      scheduleLabel,
      catLogoUrl.trim() ? `Logo: ${catLogoUrl.trim()}` : null,
      catDesc.trim() || null,
    ]
      .filter(Boolean)
      .join(' · ');

    await createCategory({ name: catName.trim(), description: summary });
    setCatName('');
    setCatDesc('');
    setCatLogoUrl('');
    setCatBaseFare('40');
    setCatPerKm('12');
    setCatSeats('4');
    setCatScheduleType('both');
    setAddCatOpen(false);
  };

  if (mode === 'categories') {
    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
              Vehicle Categories
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Manage ride vehicle types, logos, base &amp; per-km pricing, capacity, and scheduling availability
            </p>
          </div>
          {can('manage_catalog') && (
            <Button onClick={() => setAddCatOpen((v) => !v)} variant={addCatOpen ? 'outline' : 'default'}>
              {addCatOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>{addCatOpen ? 'Close Form' : 'Add Vehicle Category'}</span>
            </Button>
          )}
        </div>

        {addCatOpen && can('manage_catalog') && (
          <form
            onSubmit={(e) => void handleCreateCategory(e)}
            className="rounded-xl border border-[#E4DEFF] bg-white p-5 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#E4DEFF] pb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#202035]">New Vehicle Category</h3>
                <p className="text-xs text-[#8989A5]">
                  Configure vehicle type, fare rates, scheduling, and upload a logo from your PC or URL.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Details & Pricing */}
              <div className="lg:col-span-8 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cat-name">Vehicle Category Name</Label>
                    <Input
                      id="cat-name"
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="e.g. Veyra Go, Veyra Auto, Veyra XL"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Scheduling Support</Label>
                    <Select
                      value={catScheduleType}
                      onValueChange={(v) => setCatScheduleType(v as 'both' | 'instant')}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="both">Instant &amp; Scheduled Rides</SelectItem>
                        <SelectItem value="instant">Instant Rides Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="cat-base-fare">Base Fare (₹)</Label>
                    <Input
                      id="cat-base-fare"
                      type="number"
                      min="0"
                      value={catBaseFare}
                      onChange={(e) => setCatBaseFare(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cat-per-km">Per km (₹)</Label>
                    <Input
                      id="cat-per-km"
                      type="number"
                      min="0"
                      value={catPerKm}
                      onChange={(e) => setCatPerKm(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cat-seats">Seats</Label>
                    <Input
                      id="cat-seats"
                      type="number"
                      min="1"
                      max="12"
                      value={catSeats}
                      onChange={(e) => setCatSeats(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-desc">Notes / Description</Label>
                  <Textarea
                    id="cat-desc"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="e.g. AC hatchback for everyday city rides"
                    rows={2}
                  />
                </div>
              </div>

              {/* Right: Vehicle Logo Upload + Web URL */}
              <div className="lg:col-span-4 space-y-3">
                <Label>Vehicle Logo</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFileChange}
                  className="hidden"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E4DEFF] bg-[#F8F8FF] p-4 text-center cursor-pointer hover:border-[#584CF4] transition-colors min-h-[140px]"
                >
                  {catLogoUrl ? (
                    <div className="relative flex flex-col items-center gap-2">
                      <img
                        src={catLogoUrl}
                        alt="Vehicle logo preview"
                        className="h-16 w-16 rounded-lg object-contain bg-white p-1 border border-[#E4DEFF]"
                      />
                      <span className="text-[11px] text-[#584CF4] font-medium">
                        Click to replace image
                      </span>
                    </div>
                  ) : (
                    <>
                      <ImagePlus className="h-7 w-7 text-[#8989A5] mb-1.5" />
                      <span className="text-xs font-medium text-[#202035]">
                        Upload from PC
                      </span>
                      <span className="text-[11px] text-[#8989A5] mt-0.5">
                        PNG, JPG, SVG or WebP
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Choose File</span>
                  </Button>
                  {catLogoUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setCatLogoUrl('')}
                    >
                      Clear
                    </Button>
                  )}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="cat-logo-url" className="text-[11px] text-[#8989A5]">
                    Or paste Web Image URL
                  </Label>
                  <Input
                    id="cat-logo-url"
                    value={catLogoUrl.startsWith('data:') ? '' : catLogoUrl}
                    onChange={(e) => setCatLogoUrl(e.target.value)}
                    placeholder="https://.../vehicle-icon.png"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E4DEFF] pt-4">
              <Button type="button" variant="outline" onClick={() => setAddCatOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Vehicle Category</Button>
            </div>
          </form>
        )}

        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vehicle categories..."
            className="pl-9"
          />
        </div>

        {filteredCategories.length === 0 ? (
          <EmptyState
            title="No vehicle categories found"
            description="Create a vehicle category to configure ride types, logos, and pricing."
          />
        ) : (
          <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle Category</TableHead>
                  <TableHead>Pricing &amp; Schedule</TableHead>
                  <TableHead className="text-right">Drivers</TableHead>
                  <TableHead className="text-right">Active Rides</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.map((cat) => (
                  <TableRow key={cat.id}>
                    <TableCell>
                      <div className="text-xs font-semibold text-[#202035]">{cat.name}</div>
                      <div className="font-mono text-[11px] text-neutral-400">/{cat.slug}</div>
                    </TableCell>
                    <TableCell className="text-xs text-neutral-600 max-w-md">{cat.description}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {cat.vendorCount}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {cat.itemCount}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Switch
                          checked={cat.isActive}
                          disabled={!can('manage_catalog')}
                          onCheckedChange={() => void toggleCategoryActive(cat.id)}
                          aria-label={`Toggle ${cat.name}`}
                        />
                        <StatusIndicator status={cat.isActive ? 'active' : 'inactive'} showIcon={false} />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {can('manage_catalog') && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-neutral-400 hover:text-[#DC2626]"
                          aria-label={`Delete ${cat.name}`}
                          onClick={() => setDeleteTarget(cat)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <Dialog open={addCatOpen} onOpenChange={setAddCatOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Vehicle Category</DialogTitle>
              <DialogDescription>
                Configure a ride vehicle category, logo, fare pricing, and scheduling support.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => void handleCreateCategory(e)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Vehicle Category Name</Label>
                <Input
                  id="cat-name"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Veyra Go, Veyra Auto, Veyra XL"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-logo">Vehicle Logo URL (optional)</Label>
                <Input
                  id="cat-logo"
                  value={catLogoUrl}
                  onChange={(e) => setCatLogoUrl(e.target.value)}
                  placeholder="https://.../vehicle-icon.png"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cat-base-fare">Base Fare (₹)</Label>
                  <Input
                    id="cat-base-fare"
                    type="number"
                    min="0"
                    value={catBaseFare}
                    onChange={(e) => setCatBaseFare(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cat-per-km">Per km (₹)</Label>
                  <Input
                    id="cat-per-km"
                    type="number"
                    min="0"
                    value={catPerKm}
                    onChange={(e) => setCatPerKm(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cat-seats">Seats</Label>
                  <Input
                    id="cat-seats"
                    type="number"
                    min="1"
                    max="12"
                    value={catSeats}
                    onChange={(e) => setCatSeats(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Scheduling Support</Label>
                <Select
                  value={catScheduleType}
                  onValueChange={(v) => setCatScheduleType(v as 'both' | 'instant')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="both">Instant &amp; Scheduled Rides</SelectItem>
                    <SelectItem value="instant">Instant Rides Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-desc">Notes / Description</Label>
                <Textarea
                  id="cat-desc"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="e.g. AC hatchback for everyday city rides"
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setAddCatOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Category</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
          title={`Delete category "${deleteTarget?.name}"?`}
          description="Items assigned to this category will remain on vendor menus but will no longer appear under this filter."
          confirmLabel="Delete Category"
          onConfirm={async () => {
            if (deleteTarget) await deleteCategory(deleteTarget.id);
          }}
        />
      </div>
    );
  }

  // Food Items Overview
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
          Food Items Overview
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Audit menu catalog pricing, 30-day demand, ratings, and availability across partner kitchens
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dish name, vendor, or category..."
            className="pl-9"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dish Name</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">30d Orders</TableHead>
              <TableHead className="text-right">Rating</TableHead>
              <TableHead>Availability</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredItems.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <div className="text-xs font-semibold text-[#202035]">{item.name}</div>
                  <div className="text-[11px] text-neutral-500">
                    {item.prepTimeMinutes} min prep
                    {item.dietaryTags.length > 0 ? ` · ${item.dietaryTags.join(', ')}` : ''}
                  </div>
                </TableCell>
                <TableCell className="text-xs text-neutral-700">{item.vendorName}</TableCell>
                <TableCell className="text-xs text-neutral-600">{item.categoryName}</TableCell>
                <TableCell className="text-right font-mono text-xs font-medium tabular-nums">
                  {formatCurrency(item.price)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  {formatNumber(item.ordersLast30d)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1 justify-end">
                    <Star className="h-3 w-3 text-[#B45309] fill-[#B45309]" />
                    {item.rating.toFixed(1)}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Switch
                      checked={item.isAvailable}
                      disabled={!can('manage_catalog')}
                      onCheckedChange={() => void toggleFoodItemAvailability(item.id)}
                      aria-label={`Toggle availability for ${item.name}`}
                    />
                    <span className="text-xs text-neutral-600">
                      {item.isAvailable ? 'In Stock' : 'Paused'}
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
