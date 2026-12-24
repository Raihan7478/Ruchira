import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Heart,
  LogOut,
  MapPin,
  Pause,
  Play,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../i18n/translations.ts';
import type { LanguageCode, MenuItem, OrderStatus } from '../types/index.ts';
import { DishVisual } from './DishVisual.tsx';

const STATUS_STEPS: OrderStatus[] = ['received', 'preparing', 'ready', 'out_for_delivery', 'completed'];

interface CustomerAccountViewProps {
  onSelectDish: (item: MenuItem) => void;
  defaultTab?: 'orders' | 'addresses' | 'favourites' | 'subscriptions' | 'profile';
}

export const CustomerAccountView: React.FC<CustomerAccountViewProps> = ({
  onSelectDish,
  defaultTab = 'orders',
}) => {
  const {
    settings,
    language,
    t,
    customerProfile,
    updateCustomerProfile,
    signOutCustomer,
    addresses,
    saveAddress,
    deleteAddress,
    favourites,
    toggleFavourite,
    menuItems,
    customerOrders,
    cancelCustomerOrder,
    customerSubscriptions,
    updateSubscriptionStatus,
  } = useStore();

  const [tab, setTab] = useState(defaultTab);
  const [dispName, setDispName] = useState(customerProfile?.displayName || '');
  const [phone, setPhone] = useState(customerProfile?.phone || '');
  const [dietary, setDietary] = useState(customerProfile?.dietaryNote || '');
  const [prefLang, setPrefLang] = useState<LanguageCode>(customerProfile?.preferredLanguage || language);

  useEffect(() => {
    if (customerProfile) {
      setDispName(customerProfile.displayName || '');
      setPhone(customerProfile.phone || '');
      setDietary(customerProfile.dietaryNote || '');
      if (customerProfile.preferredLanguage) setPrefLang(customerProfile.preferredLanguage);
    }
  }, [customerProfile]);

  // Add address state
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrRecipient, setAddrRecipient] = useState(customerProfile?.displayName || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrArea, setAddrArea] = useState('');
  const [addrNote, setAddrNote] = useState('');

  const favItems = menuItems.filter((m) => !m.archived && favourites.includes(m.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateCustomerProfile({
      displayName: dispName.trim() || 'Customer',
      phone: phone.trim(),
      dietaryNote: dietary.trim(),
      preferredLanguage: prefLang,
    });
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim() || !addrArea.trim()) return;
    await saveAddress({
      label: addrLabel.trim() || 'Home',
      recipientName: addrRecipient.trim() || customerProfile?.displayName || 'Customer',
      street: addrStreet.trim(),
      area: addrArea.trim(),
      instructions: addrNote.trim() || undefined,
      isDefault: addresses.length === 0,
    });
    setAddrStreet('');
    setAddrArea('');
    setAddrNote('');
    setShowAddrForm(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E7E5E0]">
        <div>
          <p className="text-xs font-medium text-[#78716C]">Customer Account</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#1C1917]">
            {customerProfile?.displayName || 'Your Account'}
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            {customerProfile?.phone && <span>{customerProfile.phone}</span>}
            {customerProfile?.phone && customerProfile?.email && <span className="mx-2 text-[#A8A29E]">·</span>}
            {customerProfile?.email && <span>{customerProfile.email}</span>}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void signOutCustomer()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D6D3CD] bg-white hover:bg-[#F2F0EC] text-xs font-semibold text-[#1C1917] self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          {t('signOut')}
        </button>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F2F0EC] rounded-xl overflow-x-auto no-scrollbar">
        {[
          { id: 'orders', label: t('orderHistory') },
          { id: 'subscriptions', label: t('mySubscriptions') },
          { id: 'addresses', label: t('savedAddresses') },
          { id: 'favourites', label: t('favourites') },
          { id: 'profile', label: t('profile') },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === item.id ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Orders & Live Status Tracking */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {customerOrders.length === 0 ? (
            <div className="bg-white border border-[#E7E5E0] rounded-2xl p-10 text-center">
              <Clock className="w-8 h-8 mx-auto text-[#A8A29E]" />
              <p className="mt-3 font-display text-lg font-semibold">No orders yet</p>
              <p className="mt-1 text-sm text-[#57534E]">Your placed orders and live status updates will appear here.</p>
            </div>
          ) : (
            customerOrders.map((order) => {
              const stepIdx = STATUS_STEPS.indexOf(order.status);
              const isTerminalBad = order.status === 'cancelled' || order.status === 'refunded';
              return (
                <article key={order.id} className="bg-white border border-[#E7E5E0] rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h3 className="font-mono font-semibold text-base text-[#1C1917]">{order.orderNumber}</h3>
                        <span className="text-[#A8A29E]" aria-hidden="true">·</span>
                        <span
                          className={`text-xs font-semibold ${
                            order.status === 'completed'
                              ? 'text-[#15803D]'
                              : isTerminalBad
                                ? 'text-red-700'
                                : 'text-[#C2410C]'
                          }`}
                        >
                          {t(`status_${order.status}`)}
                        </span>
                        <span className="text-[#A8A29E]" aria-hidden="true">·</span>
                        <span className="text-xs text-[#57534E] capitalize">{order.fulfillmentType}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#78716C]">
                        {new Date(order.createdAt).toLocaleString()} · {order.paymentMode === 'demo_unpaid' ? 'Demo Checkout' : order.paymentMode}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono tabular-nums text-base font-semibold text-[#1C1917]">
                        {formatMoney(order.total, settings.currencySymbol)}
                      </span>
                      {order.status === 'received' && (
                        <button
                          type="button"
                          onClick={() => void cancelCustomerOrder(order.id)}
                          className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Live Status Stepper */}
                  {!isTerminalBad && (
                    <div className="grid grid-cols-5 gap-1.5 pt-2">
                      {STATUS_STEPS.map((st, idx) => {
                        const active = stepIdx >= idx;
                        return (
                          <div key={st} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                active ? 'bg-[#C2410C]' : 'bg-[#E7E5E0]'
                              }`}
                            />
                            <span
                              className={`text-[10px] sm:text-[11px] block truncate ${
                                active ? 'text-[#1C1917] font-medium' : 'text-[#A8A29E]'
                              }`}
                            >
                              {t(`status_${st}`)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Line Items */}
                  <div className="pt-3 border-t border-[#F2F0EC] text-xs text-[#44403C] space-y-1">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between gap-2">
                        <span>
                          {it.quantity}× {it.name}
                          {it.customizations.length > 0 && (
                            <span className="text-[#78716C]">
                              {' '}({it.customizations.map((c) => c.optionLabel).join(', ')})
                            </span>
                          )}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          {formatMoney(it.lineTotal, settings.currencySymbol)}
                        </span>
                      </div>
                    ))}
                    {order.orderNotes && (
                      <p className="pt-1 text-[#78716C] italic">Note: {order.orderNotes}</p>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Subscriptions */}
      {tab === 'subscriptions' && (
        <div className="space-y-4">
          {customerSubscriptions.length === 0 ? (
            <div className="bg-white border border-[#E7E5E0] rounded-2xl p-10 text-center">
              <CheckCircle2 className="w-8 h-8 mx-auto text-[#A8A29E]" />
              <p className="mt-3 font-display text-lg font-semibold">No subscriptions yet</p>
              <p className="mt-1 text-sm text-[#57534E]">Visit Meal Plans to start a weekly or biweekly protein-bowl plan.</p>
            </div>
          ) : (
            customerSubscriptions.map((sub) => (
              <div
                key={sub.id}
                className="bg-white border border-[#E7E5E0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-[#1C1917]">{sub.planName}</h3>
                    <span className="text-[#A8A29E]" aria-hidden="true">·</span>
                    <span className="text-xs font-semibold capitalize text-[#15803D]">{sub.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#57534E] font-mono tabular-nums">
                    {formatMoney(sub.pricePerCycle, settings.currencySymbol)} / {sub.frequency} · Next delivery {sub.nextDeliveryDate}
                  </p>
                </div>
                {sub.status !== 'cancelled' && (
                  <div className="flex items-center gap-2">
                    {sub.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => void updateSubscriptionStatus(sub.id, 'paused')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D6D3CD] text-xs font-medium cursor-pointer"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        {t('pausePlan')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void updateSubscriptionStatus(sub.id, 'active')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#15803D] text-white text-xs font-medium cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        {t('resumePlan')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void updateSubscriptionStatus(sub.id, 'cancelled')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-red-700 text-xs font-medium cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      {t('cancelPlan')}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Saved Addresses */}
      {tab === 'addresses' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAddrForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Address
            </button>
          </div>

          {showAddrForm && (
            <form onSubmit={(e) => void handleAddAddress(e)} className="bg-white border border-[#E7E5E0] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#44403C] mb-1">Label</label>
                <input value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#D6D3CD] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#44403C] mb-1">Recipient Name</label>
                <input value={addrRecipient} onChange={(e) => setAddrRecipient(e.target.value)} required className="w-full h-10 px-3 rounded-lg border border-[#D6D3CD] text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#44403C] mb-1">Street Address</label>
                <input value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} required placeholder="House, road, apartment…" className="w-full h-10 px-3 rounded-lg border border-[#D6D3CD] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#44403C] mb-1">Area / Neighborhood</label>
                <input value={addrArea} onChange={(e) => setAddrArea(e.target.value)} required className="w-full h-10 px-3 rounded-lg border border-[#D6D3CD] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#44403C] mb-1">Delivery Instructions</label>
                <input value={addrNote} onChange={(e) => setAddrNote(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#D6D3CD] text-sm" />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddrForm(false)} className="px-4 py-2 rounded-lg border border-[#D6D3CD] text-xs font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#C2410C] text-white text-xs font-semibold cursor-pointer">
                  Save Address
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div key={addr.id} className="bg-white border border-[#E7E5E0] rounded-2xl p-5 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#1C1917]">{addr.label}</span>
                      {addr.isDefault && <span className="text-xs text-[#15803D] font-medium">· Default</span>}
                    </div>
                    <p className="mt-1 text-xs text-[#44403C]">{addr.recipientName}</p>
                    <p className="mt-0.5 text-xs text-[#57534E]">{addr.street}, {addr.area}</p>
                    {addr.instructions && <p className="mt-1 text-xs text-[#78716C] italic">{addr.instructions}</p>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteAddress(addr.id)}
                  aria-label="Delete address"
                  className="p-2 rounded-lg text-[#78716C] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Favourites */}
      {tab === 'favourites' && (
        <div>
          {favItems.length === 0 ? (
            <div className="bg-white border border-[#E7E5E0] rounded-2xl p-10 text-center">
              <Heart className="w-8 h-8 mx-auto text-[#A8A29E]" />
              <p className="mt-3 font-display text-lg font-semibold">No favourites saved</p>
              <p className="mt-1 text-sm text-[#57534E]">Tap the heart icon on any dish to reorder it quickly.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {favItems.map((item) => (
                <div key={item.id} className="group bg-white border border-[#E7E5E0] rounded-2xl overflow-hidden flex flex-col">
                  <DishVisual
                    name={item.name}
                    imageUrl={item.imageUrl}
                    visualTone={item.visualTone}
                    protein={item.nutrition?.protein}
                    calories={item.nutrition?.calories}
                    className="aspect-[4/3] w-full"
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-semibold text-base text-[#1C1917]">{item.name}</h3>
                      <p className="mt-1 font-mono tabular-nums text-sm text-[#57534E]">
                        {formatMoney(item.basePrice, settings.currencySymbol)}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectDish(item)}
                        className="flex-1 py-2 rounded-lg bg-[#1C1917] text-white text-xs font-semibold hover:bg-[#C2410C] transition-colors cursor-pointer"
                      >
                        {t('customize')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleFavourite(item.id)}
                        aria-label="Remove favourite"
                        className="w-9 h-9 rounded-lg border border-[#E7E5E0] text-[#C2410C] flex items-center justify-center hover:bg-red-50 cursor-pointer"
                      >
                        <Heart className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Profile Settings */}
      {tab === 'profile' && (
        <form onSubmit={(e) => void handleSaveProfile(e)} className="max-w-xl bg-white border border-[#E7E5E0] rounded-2xl p-6 space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-[#44403C] mb-1">Display Name</label>
            <input
              id="prof-name"
              type="text"
              required
              value={dispName}
              onChange={(e) => setDispName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg border border-[#D6D3CD] bg-[#FAF9F6] text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-medium text-[#44403C] mb-1">Phone Number</label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full h-11 px-3.5 rounded-lg border border-[#D6D3CD] bg-[#FAF9F6] text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-lang" className="block text-xs font-medium text-[#44403C] mb-1">{t('languageLabel')}</label>
            <select
              id="prof-lang"
              value={prefLang}
              onChange={(e) => setPrefLang(e.target.value as LanguageCode)}
              className="w-full h-11 px-3.5 rounded-lg border border-[#D6D3CD] bg-[#FAF9F6] text-sm"
            >
              <option value="en">English (EN)</option>
              <option value="bn">বাংলা — Bengali (BN)</option>
            </select>
          </div>
          <div>
            <label htmlFor="prof-diet" className="block text-xs font-medium text-[#44403C] mb-1">Dietary Preferences / Allergies</label>
            <textarea
              id="prof-diet"
              rows={2}
              value={dietary}
              onChange={(e) => setDietary(e.target.value)}
              placeholder="e.g., No peanuts, high protein preference…"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D6D3CD] bg-[#FAF9F6] text-sm"
            />
          </div>
          <button type="submit" className="px-6 py-2.5 rounded-lg bg-[#C2410C] text-white text-sm font-semibold hover:bg-[#9A3412] transition-colors cursor-pointer">
            Save Profile
          </button>
        </form>
      )}
    </div>
  );
};
