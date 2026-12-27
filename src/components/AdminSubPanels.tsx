import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../context/StoreContext.tsx';
import { LANGUAGE_OPTIONS, formatMoney } from '../i18n/translations.ts';
import type {
  Category,
  Coupon,
  InventoryItem,
  LanguageCode,
  MenuItem,
  StaffMember,
  StaffRole,
} from '../types/index.ts';

// ---- 1. MENU & CATEGORIES PANEL ----
export const AdminMenuPanel: React.FC = () => {
  const { categories, menuItems, saveCategory, saveMenuItem, deleteMenuItem, settings } = useStore();
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatNameBn, setNewCatNameBn] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const displayedItems = menuItems.filter((m) => (showArchived ? true : !m.archived));

  const startNewItem = () => {
    setEditingItem({
      id: `item-${Date.now()}`,
      categoryId: categories[0]?.id || 'cat-protein-bowls',
      name: '',
      description: '',
      basePrice: 249,
      prepTimeMinutes: 15,
      available: true,
      featured: false,
      popular: false,
      archived: false,
      visualTone: 'herb',
      ingredients: [],
      allergens: [],
      nutrition: { calories: 520, protein: 35, carbs: 45, fat: 18 },
      customizationGroups: [],
      sortOrder: menuItems.length + 1,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.name.trim()) return;
    await saveMenuItem(editingItem);
    setEditingItem(null);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const cat: Category = {
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      nameBn: newCatNameBn.trim() || undefined,
      sortOrder: categories.length + 1,
      active: true,
    };
    await saveCategory(cat);
    setNewCatName('');
    setNewCatNameBn('');
  };

  return (
    <div className="space-y-8">
      {/* Categories bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">Categories</h2>
        <div className="divide-y divide-slate-100">
          {categories.map((cat) => (
            <div key={cat.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
              <div>
                <span className="font-medium text-slate-900">{cat.name}</span>
                {cat.nameBn && <span className="ml-2 text-xs text-slate-500">({cat.nameBn})</span>}
              </div>
              <button
                type="button"
                onClick={() => void saveCategory({ ...cat, active: !cat.active })}
                className={`text-xs font-semibold cursor-pointer ${
                  cat.active ? 'text-emerald-700' : 'text-slate-400'
                }`}
              >
                {cat.active ? 'Active' : 'Hidden'}
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={(e) => void handleAddCategory(e)} className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
          <input
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name (EN)"
            className="h-9 px-3 rounded-lg border border-slate-300 text-xs flex-1 min-w-[160px]"
          />
          <input
            value={newCatNameBn}
            onChange={(e) => setNewCatNameBn(e.target.value)}
            placeholder="Bengali label (optional)"
            className="h-9 px-3 rounded-lg border border-slate-300 text-xs flex-1 min-w-[140px]"
          />
          <button type="submit" className="px-4 h-9 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
            Add Category
          </button>
        </form>
      </section>

      {/* Products table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">Menu Items</h2>
            <p className="text-xs text-slate-500">Manage pricing, nutrition, allergens, availability, and featured status.</p>
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="accent-slate-900"
              />
              Show archived
            </label>
            <button
              type="button"
              onClick={startNewItem}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Dish
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="text-left font-medium px-5 py-3">Dish</th>
                <th className="text-left font-medium px-4 py-3">Category</th>
                <th className="text-right font-medium px-4 py-3">Price</th>
                <th className="text-right font-medium px-4 py-3">Prep</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
                <th className="text-right font-medium px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{item.name}</div>
                    <div className="text-xs text-slate-500">
                      {item.featured ? 'Featured · ' : ''}
                      {item.allergens.length > 0 ? `Allergens: ${item.allergens.join(', ')}` : 'No allergens'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {categories.find((c) => c.id === item.categoryId)?.name || '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                    {formatMoney(item.basePrice, settings.currencySymbol)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600 text-xs">
                    {item.prepTimeMinutes}m
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void saveMenuItem({ ...item, available: !item.available })}
                      className={`text-xs font-semibold cursor-pointer ${
                        item.archived ? 'text-slate-400' : item.available ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {item.archived ? 'Archived' : item.available ? 'Available' : 'Sold Out'}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setEditingItem({ ...item })}
                      className="p-1.5 rounded-md text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                      aria-label={`Edit ${item.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {!item.archived && (
                      <button
                        type="button"
                        onClick={() => void deleteMenuItem(item.id)}
                        className="p-1.5 rounded-md text-slate-500 hover:text-red-700 hover:bg-red-50 cursor-pointer ml-1"
                        aria-label={`Archive ${item.name}`}
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Edit Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setEditingItem(null)}>
          <form
            onSubmit={(e) => void handleSaveItem(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-6 space-y-4 text-slate-900"
          >
            <h3 className="font-display text-lg font-semibold">
              {menuItems.some((m) => m.id === editingItem.id) ? 'Edit Menu Item' : 'Create Menu Item'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Dish Name</label>
                <input
                  required
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={editingItem.categoryId}
                  onChange={(e) => setEditingItem({ ...editingItem, categoryId: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Base Price ({settings.currencySymbol})</label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  required
                  value={editingItem.basePrice}
                  onChange={(e) => setEditingItem({ ...editingItem, basePrice: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  required
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Prep Time (min)</label>
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={editingItem.prepTimeMinutes}
                  onChange={(e) => setEditingItem({ ...editingItem, prepTimeMinutes: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Protein (g)</label>
                <input
                  type="number"
                  min="0"
                  value={editingItem.nutrition?.protein ?? 0}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      nutrition: {
                        calories: editingItem.nutrition?.calories ?? 0,
                        protein: Number(e.target.value),
                        carbs: editingItem.nutrition?.carbs ?? 0,
                        fat: editingItem.nutrition?.fat ?? 0,
                      },
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Allergens (comma-separated)</label>
                <input
                  value={editingItem.allergens.join(', ')}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      allergens: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Gluten, Dairy, Sesame"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingItem.available}
                    onChange={(e) => setEditingItem({ ...editingItem, available: e.target.checked })}
                  />
                  Available for order
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingItem.featured}
                    onChange={(e) => setEditingItem({ ...editingItem, featured: e.target.checked })}
                  />
                  Featured on Home
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingItem(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                Save Dish
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ---- 2. INVENTORY PANEL ----
export const AdminInventoryPanel: React.FC = () => {
  const { inventory, menuItems, adjustInventory, saveInventoryItem } = useStore();
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('kg');
  const [qty, setQty] = useState('10');
  const [threshold, setThreshold] = useState('3');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: InventoryItem = {
      id: `inv-${Date.now()}`,
      name: name.trim(),
      unit: unit.trim() || 'pcs',
      quantity: Number(qty) || 0,
      lowStockThreshold: Number(threshold) || 0,
      affectedMenuItemIds: [],
      updatedAt: new Date().toISOString(),
    };
    await saveInventoryItem(item);
    setName('');
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">Ingredient Stock & Low-Stock Impact</h2>
          <p className="text-xs text-slate-500">All stock adjustments are recorded in the management audit log.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="text-left font-medium px-5 py-3">Ingredient</th>
                <th className="text-right font-medium px-4 py-3">On Hand</th>
                <th className="text-right font-medium px-4 py-3">Threshold</th>
                <th className="text-left font-medium px-4 py-3">Affected Menu Items</th>
                <th className="text-right font-medium px-5 py-3">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventory.map((inv) => {
                const isLow = inv.quantity <= inv.lowStockThreshold;
                const affected = menuItems
                  .filter((m) => inv.affectedMenuItemIds.includes(m.id))
                  .map((m) => m.name);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900 flex items-center gap-2">
                        {isLow && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
                        <span>{inv.name}</span>
                      </div>
                      <span className={`text-xs ${isLow ? 'text-amber-700 font-medium' : 'text-emerald-700'}`}>
                        {isLow ? 'Low stock' : 'In stock'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {inv.quantity} {inv.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500 text-xs">
                      {inv.lowStockThreshold} {inv.unit}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {affected.length > 0 ? affected.join(', ') : '—'}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void adjustInventory(inv, Math.max(0, inv.quantity - 1), 'Kitchen usage')}
                        className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-mono hover:bg-slate-100 cursor-pointer"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => void adjustInventory(inv, inv.quantity + 5, 'Restock delivery')}
                        className="ml-1.5 px-2.5 py-1 rounded-md bg-slate-900 text-white text-xs font-mono hover:bg-slate-700 cursor-pointer"
                      >
                        +5
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <form onSubmit={(e) => void handleAdd(e)} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-medium text-slate-700 mb-1">Ingredient Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm" />
        </div>
        <div className="w-24">
          <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
          <input value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm" />
        </div>
        <div className="w-24">
          <label className="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
          <input type="number" step="0.1" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono text-sm" />
        </div>
        <div className="w-28">
          <label className="block text-xs font-medium text-slate-700 mb-1">Low Threshold</label>
          <input type="number" step="0.1" value={threshold} onChange={(e) => setThreshold(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono text-sm" />
        </div>
        <button type="submit" className="px-4 h-9 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
          Add Ingredient
        </button>
      </form>
    </div>
  );
};

// ---- 3. CUSTOMERS PANEL ----
export const AdminCustomersPanel: React.FC = () => {
  const { customers, orders, subscriptions, settings } = useStore();
  const [query, setQuery] = useState('');

  const filtered = customers.filter(
    (c) =>
      c.displayName.toLowerCase().includes(query.toLowerCase()) ||
      c.email.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search customers by name or email…"
          className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 bg-white text-sm"
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="text-left font-medium px-5 py-3">Customer</th>
                <th className="text-left font-medium px-4 py-3">Language</th>
                <th className="text-right font-medium px-4 py-3">Orders</th>
                <th className="text-right font-medium px-4 py-3">Total Spend</th>
                <th className="text-left font-medium px-5 py-3">Subscription</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((cust) => {
                const custOrders = orders.filter((o) => o.customerId === cust.uid && o.status !== 'refunded' && o.status !== 'cancelled');
                const spend = custOrders.reduce((s, o) => s + o.total, 0);
                const sub = subscriptions.find((s) => s.customerId === cust.uid);
                return (
                  <tr key={cust.uid} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{cust.displayName}</div>
                      <div className="text-xs text-slate-500">{cust.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 uppercase">{cust.preferredLanguage || 'en'}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">{custOrders.length}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatMoney(spend, settings.currencySymbol)}
                    </td>
                    <td className="px-5 py-3 text-xs">
                      {sub ? (
                        <span className="capitalize text-slate-700">
                          {sub.planName} · <strong className={sub.status === 'active' ? 'text-emerald-700' : 'text-amber-700'}>{sub.status}</strong>
                        </span>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ---- 4. REVENUE PANEL ----
export const AdminRevenuePanel: React.FC = () => {
  const { orders, settings } = useStore();
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'all'>('all');

  const filtered = useMemo(() => {
    const now = Date.now();
    return orders.filter((o) => {
      const ts = new Date(o.createdAt).getTime();
      if (range === 'today') return now - ts <= 86_400_000;
      if (range === '7d') return now - ts <= 7 * 86_400_000;
      if (range === '30d') return now - ts <= 30 * 86_400_000;
      return true;
    });
  }, [orders, range]);

  const metrics = useMemo(() => {
    const valid = filtered.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded');
    const refunds = filtered.filter((o) => o.status === 'refunded');
    return {
      gross: valid.reduce((s, o) => s + o.subtotal, 0),
      discounts: valid.reduce((s, o) => s + o.discount, 0),
      deliveryFees: valid.reduce((s, o) => s + o.deliveryFee, 0),
      taxes: valid.reduce((s, o) => s + o.tax, 0),
      refundTotal: refunds.reduce((s, o) => s + o.total, 0),
      net: valid.reduce((s, o) => s + o.total, 0),
    };
  }, [filtered]);

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of filtered) {
      if (o.status === 'cancelled' || o.status === 'refunded') continue;
      const day = o.createdAt.slice(5, 10);
      map.set(day, (map.get(day) || 0) + o.total);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, total]) => ({ date, total: Number(total.toFixed(2)) }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(['today', '7d', '30d', 'all'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold uppercase cursor-pointer ${
                range === r ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {r === 'all' ? 'All time' : r}
            </button>
          ))}
        </div>
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
          Calculated order totals only — not live payment-provider settlement data.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Gross Sales', val: metrics.gross },
          { label: 'Discounts', val: -metrics.discounts },
          { label: 'Delivery Fees', val: metrics.deliveryFees },
          { label: 'Tax Collected', val: metrics.taxes },
          { label: 'Refunds', val: -metrics.refundTotal },
          { label: 'Calculated Net', val: metrics.net, strong: true },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className={`mt-1 font-mono tabular-nums text-lg font-semibold ${card.strong ? 'text-emerald-700' : 'text-slate-900'}`}>
              {formatMoney(Math.abs(card.val), card.val < 0 ? `-${settings.currencySymbol}` : settings.currencySymbol)}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="font-display text-sm font-semibold text-slate-900 mb-4">Calculated Daily Order Totals</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Area type="monotone" dataKey="total" stroke="#C2410C" fill="#C2410C" fillOpacity={0.14} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

// ---- 5. SUBSCRIPTIONS PANEL ----
export const AdminSubscriptionsPanel: React.FC = () => {
  const { subscriptions, updateSubscriptionStatus, settings } = useStore();

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200">
        <h2 className="font-display text-base font-semibold text-slate-900">Recurring Meal Subscriptions</h2>
        <p className="text-xs text-slate-500">Monitor active, paused, and cancelled plans and upcoming cycles.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs">
            <tr>
              <th className="text-left font-medium px-5 py-3">Customer</th>
              <th className="text-left font-medium px-4 py-3">Plan</th>
              <th className="text-left font-medium px-4 py-3">Next Delivery</th>
              <th className="text-right font-medium px-4 py-3">Cycle Value</th>
              <th className="text-left font-medium px-4 py-3">Status</th>
              <th className="text-right font-medium px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subscriptions.map((sub) => (
              <tr key={sub.id}>
                <td className="px-5 py-3 font-medium text-slate-900">{sub.customerName || sub.customerId}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{sub.planName} ({sub.frequency})</td>
                <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-600">{sub.nextDeliveryDate}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                  {formatMoney(sub.pricePerCycle, settings.currencySymbol)}
                </td>
                <td className="px-4 py-3 text-xs font-semibold capitalize">
                  <span className={sub.status === 'active' ? 'text-emerald-700' : sub.status === 'paused' ? 'text-amber-700' : 'text-slate-400'}>
                    {sub.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-right whitespace-nowrap text-xs space-x-2">
                  {sub.status !== 'active' && sub.status !== 'cancelled' && (
                    <button type="button" onClick={() => void updateSubscriptionStatus(sub.id, 'active')} className="text-emerald-700 font-semibold cursor-pointer">
                      Resume
                    </button>
                  )}
                  {sub.status === 'active' && (
                    <button type="button" onClick={() => void updateSubscriptionStatus(sub.id, 'paused')} className="text-amber-700 font-semibold cursor-pointer">
                      Pause
                    </button>
                  )}
                  {sub.status !== 'cancelled' && (
                    <button type="button" onClick={() => void updateSubscriptionStatus(sub.id, 'cancelled')} className="text-red-700 font-semibold cursor-pointer">
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---- 6. COUPONS & OFFERS PANEL (Full Create, Edit, Toggle, Delete) ----
export const AdminCouponsPanel: React.FC = () => {
  const { coupons, saveCoupon, deleteCoupon, settings } = useStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'percent' | 'fixed'>('percent');
  const [value, setValue] = useState('15');
  const [minOrder, setMinOrder] = useState('299');
  const [maxUses, setMaxUses] = useState('');
  const [validUntil, setValidUntil] = useState('2027-12-31');
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setDescription('');
    setType('percent');
    setValue('15');
    setMinOrder('299');
    setMaxUses('');
    setValidUntil('2027-12-31');
    setActive(true);
    setFormError(null);
  };

  const startEdit = (cpn: Coupon) => {
    setEditingId(cpn.id);
    setCode(cpn.code);
    setDescription(cpn.description || '');
    setType(cpn.discountType);
    setValue(String(cpn.value));
    setMinOrder(String(cpn.minOrder));
    setMaxUses(cpn.maxUses !== undefined ? String(cpn.maxUses) : '');
    setValidUntil(cpn.validUntil || '');
    setActive(cpn.active);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 3) {
      setFormError('Coupon code must be at least 3 letters or numbers.');
      return;
    }
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setFormError('Enter a discount value greater than 0.');
      return;
    }
    if (type === 'percent' && numericValue > 90) {
      setFormError('Percentage discount cannot exceed 90%.');
      return;
    }
    const duplicate = coupons.some((c) => c.code.toUpperCase() === cleanCode && c.id !== editingId);
    if (duplicate) {
      setFormError(`Coupon code "${cleanCode}" already exists.`);
      return;
    }

    const existing = editingId ? coupons.find((c) => c.id === editingId) : null;
    const cpn: Coupon = {
      id: editingId || `cpn-${Date.now()}`,
      code: cleanCode,
      description: description.trim(),
      discountType: type,
      value: numericValue,
      minOrder: Math.max(0, Number(minOrder) || 0),
      maxUses: maxUses.trim() ? Math.max(1, Math.floor(Number(maxUses))) : undefined,
      usedCount: existing?.usedCount ?? 0,
      validUntil: validUntil || undefined,
      active,
    };
    await saveCoupon(cpn);
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">Active & Scheduled Coupons</h2>
          <p className="text-xs text-slate-500">
            Create percentage or flat {settings.currencySymbol} discount codes, set minimum order thresholds, edit terms, pause, or delete codes. Changes sync to checkout quotes immediately.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="text-left font-medium px-5 py-3">Code</th>
                <th className="text-left font-medium px-4 py-3">Discount</th>
                <th className="text-right font-medium px-4 py-3">Min Order</th>
                <th className="text-right font-medium px-4 py-3">Uses</th>
                <th className="text-left font-medium px-4 py-3">Valid Until</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
                <th className="text-right font-medium px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-500">
                    No coupons created yet. Use the form below to add your first discount offer.
                  </td>
                </tr>
              ) : (
                coupons.map((cpn) => (
                  <tr key={cpn.id} className={editingId === cpn.id ? 'bg-amber-50/50' : 'hover:bg-slate-50/70'}>
                    <td className="px-5 py-3">
                      <div className="font-mono font-semibold text-slate-900">{cpn.code}</div>
                      {cpn.description && <div className="text-xs text-slate-500">{cpn.description}</div>}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-xs font-medium text-slate-900">
                      {cpn.discountType === 'percent' ? `${cpn.value}% off` : `${formatMoney(cpn.value, settings.currencySymbol)} off`}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-slate-700">
                      {formatMoney(cpn.minOrder, settings.currencySymbol)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-slate-600">
                      {cpn.usedCount}{cpn.maxUses ? ` / ${cpn.maxUses}` : ''}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-600">{cpn.validUntil || 'No expiry'}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void saveCoupon({ ...cpn, active: !cpn.active })}
                        className={`text-xs font-semibold cursor-pointer ${cpn.active ? 'text-emerald-700' : 'text-slate-400'}`}
                      >
                        {cpn.active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      {confirmDeleteId === cpn.id ? (
                        <span className="inline-flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              void deleteCoupon(cpn.id);
                              if (editingId === cpn.id) resetForm();
                              setConfirmDeleteId(null);
                            }}
                            className="font-semibold text-red-700 hover:underline cursor-pointer"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(cpn)}
                            aria-label={`Edit ${cpn.code}`}
                            className="p-1.5 rounded-md text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(cpn.id)}
                            aria-label={`Delete ${cpn.code}`}
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-700 hover:bg-red-50 cursor-pointer ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Coupon Form */}
      <form onSubmit={(e) => void handleSubmit(e)} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            {editingId ? `Edit Coupon (${code})` : 'Create New Coupon'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-500 hover:text-slate-900 underline cursor-pointer"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Coupon Code</label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="RUCHIRA100"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs uppercase"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Offer Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={`Flat ${settings.currencySymbol}100 off on orders above ${settings.currencySymbol}599`}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Discount Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'percent' | 'fixed')}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
            >
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Flat Amount ({settings.currencySymbol})</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Discount Value ({type === 'percent' ? '%' : settings.currencySymbol})
            </label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Min Order ({settings.currencySymbol})</label>
            <input
              type="number"
              min="0"
              step="1"
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Usage Limit (optional)</label>
            <input
              type="number"
              min="1"
              step="1"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="Unlimited"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Valid Until</label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="accent-slate-900"
            />
            Active on storefront immediately
          </label>
          <button
            type="submit"
            className="h-9 px-5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            {editingId ? 'Save Changes' : 'Create Coupon'}
          </button>
        </div>

        {formError && (
          <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {formError}
          </p>
        )}
      </form>
    </div>
  );
};

// ---- 7. WEBSITE SETTINGS PANEL ----
export const AdminSettingsPanel: React.FC = () => {
  const { settings, updateSettings } = useStore();
  const [draft, setDraft] = useState(settings);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(draft);
  };

  return (
    <form onSubmit={(e) => void handleSave(e)} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-3xl">
      <div>
        <h2 className="font-display text-lg font-semibold text-slate-900">Website, Currency & Tax Configuration</h2>
        <p className="text-xs text-slate-500">Replace all placeholder contact details before accepting real customer orders.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Brand Name</label>
          <input value={draft.brandName} onChange={(e) => setDraft({ ...draft, brandName: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Default Language</label>
          <select value={draft.language} onChange={(e) => setDraft({ ...draft, language: e.target.value as LanguageCode })} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm">
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label} — {opt.nativeLabel} ({opt.code.toUpperCase()})
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Hero Headline</label>
          <input value={draft.heroTitle} onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Hero Subtitle</label>
          <textarea rows={2} value={draft.heroSubtitle} onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Currency Code</label>
          <select
            value={draft.currencyCode}
            onChange={(e) => {
              const code = e.target.value;
              const symMap: Record<string, string> = { INR: '₹', USD: '$', BDT: '৳', GBP: '£', EUR: '€', CAD: 'CA$', AUD: 'A$' };
              setDraft({ ...draft, currencyCode: code, currencySymbol: symMap[code] || '₹' });
            }}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
          >
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="BDT">BDT (৳)</option>
            <option value="GBP">GBP (£)</option>
            <option value="EUR">EUR (€)</option>
            <option value="CAD">CAD (CA$)</option>
            <option value="AUD">AUD (A$)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">GST Rate (%)</label>
          <input type="number" step="0.1" value={draft.taxRate} onChange={(e) => setDraft({ ...draft, taxRate: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Delivery Fee ({draft.currencySymbol})</label>
          <input type="number" step="0.25" value={draft.deliveryFee} onChange={(e) => setDraft({ ...draft, deliveryFee: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Free Delivery Threshold ({draft.currencySymbol})</label>
          <input type="number" step="1" value={draft.freeDeliveryThreshold} onChange={(e) => setDraft({ ...draft, freeDeliveryThreshold: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-sm" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Service Area (Placeholder)</label>
          <input value={draft.serviceArea} onChange={(e) => setDraft({ ...draft, serviceArea: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Contact Email (Placeholder)</label>
          <input value={draft.contactEmail} onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Contact Phone (Placeholder)</label>
          <input value={draft.contactPhone} onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Kitchen Address (Placeholder)</label>
          <input value={draft.contactAddress} onChange={(e) => setDraft({ ...draft, contactAddress: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Opening Hours</label>
          <input value={draft.openingHours} onChange={(e) => setDraft({ ...draft, openingHours: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm" />
        </div>
        <div className="sm:col-span-2 flex flex-wrap gap-6 text-xs text-slate-700 pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={draft.deliveryEnabled} onChange={(e) => setDraft({ ...draft, deliveryEnabled: e.target.checked })} />
            Delivery Enabled
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={draft.pickupEnabled} onChange={(e) => setDraft({ ...draft, pickupEnabled: e.target.checked })} />
            Pickup Enabled
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={draft.showOffersSection} onChange={(e) => setDraft({ ...draft, showOffersSection: e.target.checked })} />
            Show Offers Panel
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={draft.showPopularSection} onChange={(e) => setDraft({ ...draft, showPopularSection: e.target.checked })} />
            Show Featured Dishes
          </label>
        </div>
      </div>

      <button type="submit" className="px-6 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer">
        Save Website Settings
      </button>
    </form>
  );
};

// ---- 8. STAFF, ACCESS, AUDIT & LAUNCH CHECKLIST PANEL ----
export const AdminStaffPanel: React.FC = () => {
  const { adminToken, adminUser, auditLogs, showToast } = useStore();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [ownerIdInput, setOwnerIdInput] = useState(adminUser?.identifier || '');
  const [newStaffId, setNewStaffId] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('manager');
  const [newStaffPass, setNewStaffPass] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const loadStaff = async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/staff', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      const loaded = (data.staff || []) as StaffMember[];
      setStaff(loaded);
      const owner = loaded.find((m) => m.role === 'owner');
      if (owner) setOwnerIdInput(owner.identifier);
    }
  };

  useEffect(() => {
    void loadStaff();
  }, [adminToken]);

  const handleUpdateIdentifier = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const res = await fetch('/api/admin/owner-identifier', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ identifier: ownerIdInput.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Could not update identifier.');
      return;
    }
    showToast(`Owner identifier updated to ${data.identifier}`);
    void loadStaff();
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const res = await fetch('/api/admin/staff', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        identifier: newStaffId.trim(),
        displayName: newStaffName.trim(),
        role: newStaffRole,
        password: newStaffPass,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Could not add staff member.');
      return;
    }
    setNewStaffId('');
    setNewStaffName('');
    setNewStaffPass('');
    showToast('Staff account created');
    void loadStaff();
  };

  const isOwner = adminUser?.role === 'owner';

  return (
    <div className="space-y-6">
      {/* Owner Identifier & Security Posture */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
              <Shield className="w-4 h-4 text-slate-700" />
              Admin Identifier & Role Access
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Password verification is enforced server-side using scrypt hashing and HMAC bearer tokens. Update your owner identifier below or configure ADMIN_ACCESS_PASSCODE in server Secrets.
            </p>
          </div>
        </div>

        {isOwner && (
          <form onSubmit={(e) => void handleUpdateIdentifier(e)} className="flex flex-wrap items-end gap-3 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Owner Login Identifier</label>
              <input
                value={ownerIdInput}
                onChange={(e) => setOwnerIdInput(e.target.value.toUpperCase())}
                className="h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs uppercase"
              />
            </div>
            <button type="submit" className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
              Update Identifier
            </button>
          </form>
        )}

        {err && <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{err}</p>}

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="text-left font-medium px-4 py-2.5">Identifier</th>
                <th className="text-left font-medium px-4 py-2.5">Name</th>
                <th className="text-left font-medium px-4 py-2.5">Role</th>
                <th className="text-left font-medium px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-900">{m.identifier}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-700">{m.displayName}</td>
                  <td className="px-4 py-2.5 text-xs capitalize text-slate-700">{m.role}</td>
                  <td className="px-4 py-2.5 text-xs font-semibold text-emerald-700">{m.active ? 'Active' : 'Disabled'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isOwner && (
          <form onSubmit={(e) => void handleAddStaff(e)} className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end">
            <input required value={newStaffId} onChange={(e) => setNewStaffId(e.target.value.toUpperCase())} placeholder="STAFF ID" className="h-9 px-3 rounded-lg border border-slate-300 font-mono text-xs uppercase" />
            <input required value={newStaffName} onChange={(e) => setNewStaffName(e.target.value)} placeholder="Full name" className="h-9 px-3 rounded-lg border border-slate-300 text-xs" />
            <select value={newStaffRole} onChange={(e) => setNewStaffRole(e.target.value as StaffRole)} className="h-9 px-2 rounded-lg border border-slate-300 text-xs">
              <option value="manager">Manager</option>
              <option value="kitchen">Kitchen</option>
              <option value="support">Support</option>
            </select>
            <input required type="password" value={newStaffPass} onChange={(e) => setNewStaffPass(e.target.value)} placeholder="Password (8+ chars)" className="h-9 px-3 rounded-lg border border-slate-300 text-xs" />
            <button type="submit" className="h-9 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <UserPlus className="w-3.5 h-3.5" />
              Add Staff
            </button>
          </form>
        )}
      </section>

      {/* Audit History */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="font-display text-base font-semibold text-slate-900">Management Audit History</h3>
        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <div>
                <span className="font-mono font-semibold text-slate-900">{log.action}</span>
                <span className="mx-1.5 text-slate-400">·</span>
                <span className="font-medium text-slate-700">{log.target}</span>
                <p className="text-slate-500 mt-0.5">{log.summary}</p>
              </div>
              <span className="font-mono tabular-nums text-slate-400">
                {log.actorLabel} · {new Date(log.createdAt).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Owner Launch Checklist + PWA & Google Play Guidance */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-slate-900">Before Accepting Real Orders — Launch Checklist</h3>
        <ul className="space-y-2 text-xs text-slate-700">
          {[
            'Set ADMIN_ACCESS_PASSCODE and SESSION_SECRET in server environment Secrets before sharing publicly.',
            'Enable Email/Password or Phone OTP providers in the Firebase Console if desired beyond Google Sign-In.',
            'Replace placeholder contact details, kitchen address, opening hours, service area, and tax rates in Website Settings.',
            'Connect a real server-side payment provider (PAYMENT_PROVIDER_KEY) before disabling Demo Checkout.',
            'Review and test firestore.rules in the Firebase Console before opening to real customer traffic.',
            'Replace demo catalog items, prices, allergen disclosures, and stock levels with your real menu.',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
          <strong>Installable PWA vs. Google Play:</strong> This website is ready as an installable Progressive Web App with web manifest, service worker, and icons. Publishing to Google Play requires wrapping the live HTTPS URL in a separate Android package (for example, a Trusted Web Activity / TWA via Bubblewrap), supplying Play Store listing assets, running device testing, and completing Google Play review. It is not automatically published on the Play Store.
        </p>
      </section>
    </div>
  );
};
