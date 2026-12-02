import React, { useMemo, useState } from 'react';
import { Plus, Search, Star, Trash2 } from 'lucide-react';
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
  const [deleteTarget, setDeleteTarget] = useState<FoodCategory | null>(null);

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
    await createCategory({ name: catName.trim(), description: catDesc.trim() });
    setCatName('');
    setCatDesc('');
    setAddCatOpen(false);
  };

  if (mode === 'categories') {
    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
              Food Categories
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Organize marketplace cuisine groups and visibility across customer and vendor menus
            </p>
          </div>
          {can('manage_catalog') && (
            <Button onClick={() => setAddCatOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Add Category</span>
            </Button>
          )}
        </div>

        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories..."
            className="pl-9"
          />
        </div>

        {filteredCategories.length === 0 ? (
          <EmptyState
            title="No food categories found"
            description="Create a cuisine category to classify vendor menus."
          />
        ) : (
          <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Vendors</TableHead>
                  <TableHead className="text-right">Menu Items</TableHead>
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
              <DialogTitle>Create Food Category</DialogTitle>
              <DialogDescription>
                Add a new category available for partner kitchens to tag menu items.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => void handleCreateCategory(e)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Category Name</Label>
                <Input
                  id="cat-name"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Mediterranean & Mezze"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-desc">Description</Label>
                <Textarea
                  id="cat-desc"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Short editorial description shown in discovery surfaces"
                  required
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
