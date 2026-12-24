import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Boxes,
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Tag,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../i18n/translations.ts';
import type { OrderStatus } from '../types/index.ts';
import {
  AdminCouponsPanel,
  AdminCustomersPanel,
  AdminInventoryPanel,
  AdminMenuPanel,
  AdminRevenuePanel,
  AdminSettingsPanel,
  AdminStaffPanel,
  AdminSubscriptionsPanel,
} from './AdminSubPanels.tsx';

type AdminSection =
  | 'overview'
  | 'orders'
  | 'menu'
  | 'inventory'
  | 'customers'
  | 'revenue'
  | 'subscriptions'
  | 'coupons'
  | 'settings'
  | 'staff';

const NAV_ITEMS: Array<{ id: AdminSection; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', Icon: ClipboardList },
  { id: 'menu', label: 'Menu & Pages', Icon: UtensilsCrossed },
  { id: 'inventory', label: 'Inventory', Icon: Boxes },
  { id: 'customers', label: 'Customers', Icon: Users },
  { id: 'revenue', label: 'Revenue', Icon: BarChart3 },
  { id: 'subscriptions', label: 'Subscriptions', Icon: CalendarClock },
  { id: 'coupons', label: 'Offers & Coupons', Icon: Tag },
  { id: 'settings', label: 'Website Settings', Icon: Settings },
  { id: 'staff', label: 'Staff & Access', Icon: ShieldCheck },
];

const ORDER_STATUSES: OrderStatus[] = [
  'received',
  'preparing',
  'ready',
  'out_for_delivery',
  'completed',
  'cancelled',
  'refunded',
];

interface ManagementDashboardProps {
  onBackToStorefront: () => void;
}

export const ManagementDashboard: React.FC<ManagementDashboardProps> = ({ onBackToStorefront }) => {
  const {
    settings,
    adminToken,
    adminUser,
    adminAuthStatus,
    setupFirstAdmin,
    loginAdmin,
    logoutAdmin,
    orders,
    updateOrderStatus,
    inventory,
    auditLogs,
  } = useStore();

  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Order filter state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');

  // Inline Login Gate if opened without valid bearer token
  const [idInput, setIdInput] = useState('');
  const [nameInput, setNameInput] = useState('Kitchen Owner');
  const [passInput, setPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const overviewStats = useMemo(() => {
    const todayOrders = orders.length;
    const validSales = orders
      .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
      .reduce((s, o) => s + o.total, 0);
    const pending = orders.filter((o) => ['received', 'preparing', 'ready', 'out_for_delivery'].includes(o.status)).length;
    const lowStock = inventory.filter((i) => i.quantity <= i.lowStockThreshold);

    const itemCounts = new Map<string, number>();
    for (const o of orders) {
      for (const it of o.items) {
        itemCounts.set(it.name, (itemCounts.get(it.name) || 0) + it.quantity);
      }
    }
    const popularData = Array.from(itemCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, qty]) => ({
        name: name.length > 18 ? `${name.slice(0, 17)}…` : name,
        qty,
      }));

    return { todayOrders, validSales, pending, lowStock, popularData };
  }, [orders, inventory]);

  // Protected gate: require server-issued management session token
  if (!adminToken || !adminUser) {
    const needsSetup = adminAuthStatus?.needsSetup ?? false;
    const handleGateSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setAuthError(null);
      if (needsSetup) {
        if (passInput.length < 8 || passInput !== confirmPassInput) {
          setAuthError('Choose matching passwords of at least 8 characters.');
          return;
        }
      }
      setAuthLoading(true);
      try {
        if (needsSetup) {
          await setupFirstAdmin(idInput.trim(), nameInput.trim() || 'Kitchen Owner', passInput);
        } else {
          await loginAdmin(idInput.trim(), passInput);
        }
        setPassInput('');
        setConfirmPassInput('');
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
      } finally {
        setAuthLoading(false);
      }
    };

    return (
      <div className="min-h-screen bg-[#0F172A] text-white flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-white text-[#0F172A] rounded-2xl overflow-hidden shadow-2xl">
          <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">{settings.brandName}</p>
              <h1 className="font-display text-xl font-semibold">
                {needsSetup ? 'Claim Initial Owner Access' : 'Management Sign In'}
              </h1>
            </div>
            <Lock className="w-5 h-5 text-slate-400" />
          </div>
          <form onSubmit={(e) => void handleGateSubmit(e)} className="p-6 space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              {needsSetup
                ? 'First-run setup: set the primary owner password (hashed server-side via scrypt). Once claimed, public setup closes automatically.'
                : 'Management routes require verified credentials on the server. Customer accounts cannot access this dashboard.'}
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Identifier</label>
              <input
                required
                value={idInput}
                onChange={(e) => setIdInput(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 font-mono text-sm"
              />
            </div>
            {needsSetup && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Display Name</label>
                <input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            {needsSetup && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Confirm Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassInput}
                  onChange={(e) => setConfirmPassInput(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            )}
            {authError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {authError}
              </p>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-11 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
            >
              {authLoading ? 'Verifying…' : needsSetup ? 'Claim Owner Access' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="w-full py-2 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              ← Return to Customer Storefront
            </button>
          </form>
        </div>
      </div>
    );
  }

  const activeTitle = NAV_ITEMS.find((n) => n.id === section)?.label || 'Overview';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200">
      <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
        <div>
          <span className="font-display text-base font-bold text-white block leading-tight">
            {settings.brandName}
          </span>
          <span className="text-[11px] text-slate-400">Management Console</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSection(id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                active ? 'bg-white/12 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2">
        <div className="px-2 pb-1 text-xs">
          <p className="font-medium text-white truncate">{adminUser.displayName}</p>
          <p className="text-slate-400 capitalize font-mono text-[11px]">
            {adminUser.role} · {adminUser.identifier}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToStorefront}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Customer View
        </button>
        <button
          type="button"
          onClick={logoutAdmin}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-red-300 hover:bg-red-500/10 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">{SidebarContent}</aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">Management /</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">{activeTitle}</h1>
            </div>
          </div>

          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            Demo Mode Active
          </span>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {section === 'overview' && (
            <div className="space-y-6">
              {/* KPI Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Orders (Demo Dataset)</p>
                  <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-slate-900">
                    {overviewStats.todayOrders}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Calculated Sales</p>
                  <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-emerald-700">
                    {formatMoney(overviewStats.validSales, settings.currencySymbol)}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Active / Pending</p>
                  <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#C2410C]">
                    {overviewStats.pending}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Low-Stock Alerts</p>
                  <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-amber-700">
                    {overviewStats.lowStock.length}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Popular Items Chart */}
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
                  <h2 className="font-display text-sm font-semibold text-slate-900 mb-4">Popular Menu Items</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overviewStats.popularData} layout="vertical" margin={{ left: 10, right: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11, fill: '#334155' }} />
                        <Tooltip />
                        <Bar dataKey="qty" fill="#0F172A" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Low Stock Alerts & Recent Activity */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Low-Stock Alerts
                    </h2>
                    {overviewStats.lowStock.length === 0 ? (
                      <p className="text-xs text-slate-500">All tracked ingredients are above thresholds.</p>
                    ) : (
                      <ul className="divide-y divide-slate-100 text-xs">
                        {overviewStats.lowStock.map((inv) => (
                          <li key={inv.id} className="py-2 flex justify-between">
                            <span className="font-medium text-slate-900">{inv.name}</span>
                            <span className="font-mono tabular-nums text-amber-700 font-semibold">
                              {inv.quantity} / {inv.lowStockThreshold} {inv.unit}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <h2 className="font-display text-sm font-semibold text-slate-900 mb-3">Recent Activity</h2>
                    <ul className="divide-y divide-slate-100 text-xs">
                      {auditLogs.slice(0, 5).map((log) => (
                        <li key={log.id} className="py-2">
                          <span className="font-medium text-slate-900">{log.target}</span>
                          <p className="text-slate-500 mt-0.5">{log.summary}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {section === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order #, customer, or dish…"
                  className="h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-sm w-full sm:w-72"
                />
                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto no-scrollbar">
                  {(['all', 'received', 'preparing', 'ready', 'out_for_delivery', 'completed', 'refunded'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                        orderStatusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {filteredOrders.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                    No orders match the current filters.
                  </div>
                ) : (
                  filteredOrders.map((order) => (
                    <article key={order.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-mono font-semibold text-slate-900">{order.orderNumber}</span>
                            <span className="text-slate-300">·</span>
                            <span className="font-medium text-slate-800">{order.customerName}</span>
                            <span className="text-slate-300">·</span>
                            <span className="text-xs capitalize text-slate-500">{order.fulfillmentType}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {new Date(order.createdAt).toLocaleString()}
                            {order.deliveryAddress ? ` · ${order.deliveryAddress}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {formatMoney(order.total, settings.currencySymbol)}
                          </span>
                          <select
                            aria-label={`Update status for ${order.orderNumber}`}
                            value={order.status}
                            onChange={(e) => void updateOrderStatus(order.id, e.target.value as OrderStatus)}
                            className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-medium bg-slate-50"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st.replace(/_/g, ' ')}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 text-xs text-slate-700 space-y-1">
                        {order.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between gap-2">
                            <span>
                              {it.quantity}× <strong>{it.name}</strong>
                              {it.customizations.length > 0 && (
                                <span className="text-slate-500">
                                  {' '}— {it.customizations.map((c) => c.optionLabel).join(', ')}
                                </span>
                              )}
                            </span>
                            <span className="font-mono tabular-nums">
                              {formatMoney(it.lineTotal, settings.currencySymbol)}
                            </span>
                          </div>
                        ))}
                        {order.orderNotes && (
                          <p className="text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mt-2">
                            Customer note: {order.orderNotes}
                          </p>
                        )}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {section === 'menu' && <AdminMenuPanel />}
          {section === 'inventory' && <AdminInventoryPanel />}
          {section === 'customers' && <AdminCustomersPanel />}
          {section === 'revenue' && <AdminRevenuePanel />}
          {section === 'subscriptions' && <AdminSubscriptionsPanel />}
          {section === 'coupons' && <AdminCouponsPanel />}
          {section === 'settings' && <AdminSettingsPanel />}
          {section === 'staff' && <AdminStaffPanel />}
        </main>
      </div>
    </div>
  );
};
