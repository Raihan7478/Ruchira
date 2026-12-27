import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Globe,
  Heart,
  LogOut,
  MapPin,
  Pause,
  Play,
  Plus,
  Trash2,
  XCircle,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { LANGUAGE_OPTIONS, formatMoney } from '../i18n/translations.ts';
import type { LanguageCode, MenuItem, OrderStatus } from '../types/index.ts';
import { buildDefaultCartItem } from '../utils/cartItem.ts';
import { extractIndianDigits, formatIndianPhone, isValidIndianMobile, toIndianE164 } from '../utils/phone.ts';
import { DishVisual } from './DishVisual.tsx';

const STATUS_STEPS: OrderStatus[] = ['received', 'preparing', 'ready', 'out_for_delivery', 'completed'];

interface CustomerAccountViewProps {
  onSelectDish: (item: MenuItem) => void;
  onQuickOrder?: (item: MenuItem) => void;
  defaultTab?: 'orders' | 'addresses' | 'favourites' | 'subscriptions' | 'profile';
  onSignedOut?: () => void;
}

export const CustomerAccountView: React.FC<CustomerAccountViewProps> = ({
  onSelectDish,
  onQuickOrder,
  defaultTab = 'orders',
  onSignedOut,
}) => {
  const {
    settings,
    language,
    setLanguage,
    t,
    customerProfile,
    updateCustomerProfile,
    signOutCustomer,
    addresses,
    saveAddress,
    deleteAddress,
    favourites,
    toggleFavourite,
    addToCart,
    menuItems,
    customerOrders,
    cancelCustomerOrder,
    customerSubscriptions,
    updateSubscriptionStatus,
  } = useStore();

  const [tab, setTab] = useState(defaultTab);
  const [dispName, setDispName] = useState(customerProfile?.displayName || '');
  const [phoneDigits, setPhoneDigits] = useState(extractIndianDigits(customerProfile?.phone || ''));
  const [dietary, setDietary] = useState(customerProfile?.dietaryNote || '');
  const [prefLang, setPrefLang] = useState<LanguageCode>(customerProfile?.preferredLanguage || language);

  // Modern save confirmation state
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSavedAt, setProfileSavedAt] = useState<string | null>(null);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (customerProfile) {
      setDispName(customerProfile.displayName || '');
      setPhoneDigits(extractIndianDigits(customerProfile.phone || ''));
      setDietary(customerProfile.dietaryNote || '');
      setPrefLang(customerProfile.preferredLanguage || language);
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
  const initials = (customerProfile?.displayName || 'R')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'R';

  const handleSignOut = async () => {
    await signOutCustomer();
    onSignedOut?.();
  };

  const handleQuickLanguage = (nextLang: LanguageCode) => {
    setPrefLang(nextLang);
    setLanguage(nextLang);
    if (customerProfile) {
      void updateCustomerProfile({ preferredLanguage: nextLang });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    const cleanName = dispName.trim();
    if (!cleanName) {
      setProfileError('Please enter your display name.');
      return;
    }
    if (phoneDigits && !isValidIndianMobile(phoneDigits)) {
      setProfileError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateCustomerProfile({
        displayName: cleanName,
        phone: phoneDigits ? toIndianE164(phoneDigits) : '',
        dietaryNote: dietary.trim(),
        preferredLanguage: prefLang,
      });
      setProfileSavedAt(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to save profile. Please try again.');
    } finally {
      setSavingProfile(false);
    }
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
    <div className="space-y-7">
      {/* Modern Account Header Card */}
      <section className="bg-white border border-[#E7E5E0] rounded-3xl p-6 md:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-[#1C1917] text-white font-display text-xl font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-[#1C1917] truncate">
                {customerProfile?.displayName || 'Your Account'}
              </h1>
              {profileSavedAt && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" />
                  Saved
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-[#57534E] truncate">
              {customerProfile?.phone && (
                <span className="font-mono">{formatIndianPhone(customerProfile.phone)}</span>
              )}
              {customerProfile?.phone && customerProfile?.email && (
                <span className="mx-2 text-[#A8A29E]">·</span>
              )}
              {customerProfile?.email && <span>{customerProfile.email}</span>}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Account Language Selector */}
          <div className="inline-flex items-center gap-2 px-3 h-10 rounded-xl border border-[#D6D3CD] bg-[#FAF9F6]">
            <Globe className="w-4 h-4 text-[#C2410C] shrink-0" />
            <select
              aria-label={t('languageLabel')}
              value={prefLang}
              onChange={(e) => handleQuickLanguage(e.target.value as LanguageCode)}
              className="bg-transparent text-xs font-semibold text-[#1C1917] focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-xl border border-[#D6D3CD] bg-white hover:bg-[#F2F0EC] text-xs font-semibold text-[#1C1917] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t('signOut')}
          </button>
        </div>
      </section>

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
                        {new Date(order.createdAt).toLocaleString('en-IN')} · {order.paymentMode === 'demo_unpaid' ? 'Demo Checkout' : order.paymentMode}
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
                <input value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} required placeholder="Flat, house, road, landmark…" className="w-full h-10 px-3 rounded-lg border border-[#D6D3CD] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#44403C] mb-1">Area & PIN Code</label>
                <input value={addrArea} onChange={(e) => setAddrArea(e.target.value)} required placeholder="Locality, City, 6-digit PIN" className="w-full h-10 px-3 rounded-lg border border-[#D6D3CD] text-sm" />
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

          {addresses.length === 0 ? (
            <div className="bg-white border border-[#E7E5E0] rounded-2xl p-10 text-center">
              <MapPin className="w-8 h-8 mx-auto text-[#A8A29E]" />
              <p className="mt-3 font-display text-lg font-semibold">No saved addresses yet</p>
              <p className="mt-1 text-sm text-[#57534E]">Add your home or office address for faster checkout.</p>
            </div>
          ) : (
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
          )}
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
                  <div className="relative cursor-pointer" onClick={() => onSelectDish(item)}>
                    <DishVisual
                      name={item.name}
                      imageUrl={item.imageUrl}
                      visualTone={item.visualTone}
                      protein={item.nutrition?.protein}
                      calories={item.nutrition?.calories}
                      className="aspect-[4/3] w-full"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void toggleFavourite(item.id);
                      }}
                      aria-label="Remove favourite"
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-[#E7E5E0] shadow-sm text-[#C2410C] flex items-center justify-center hover:bg-red-50 cursor-pointer"
                    >
                      <Heart className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div className="cursor-pointer" onClick={() => onSelectDish(item)}>
                      <h3 className="font-semibold text-base text-[#1C1917]">{item.name}</h3>
                      <p className="mt-1 font-mono tabular-nums text-sm font-bold text-[#1C1917]">
                        {formatMoney(item.basePrice, settings.currencySymbol)}
                      </p>
                    </div>
                    {item.available ? (
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => addToCart(buildDefaultCartItem(item, language, 1))}
                          className="h-9 rounded-xl border-[1.5px] border-[#C2410C] bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#C2410C] text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{t('addShort')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onQuickOrder ? onQuickOrder(item) : onSelectDish(item)
                          }
                          className="h-9 rounded-xl bg-[#1C1917] hover:bg-[#C2410C] text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>{t('orderNow')}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="mt-4 h-9 rounded-xl bg-[#F2F0EC] text-[#78716C] text-xs font-semibold flex items-center justify-center">
                        {t('unavailable')}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modern Profile & Language Settings */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            className="lg:col-span-8 bg-white border border-[#E7E5E0] rounded-3xl p-6 md:p-8 space-y-6"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#F2F0EC]">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1C1917]">Personal Details</h2>
                <p className="mt-0.5 text-xs text-[#78716C]">
                  Keep your Indian mobile number and dietary preferences up to date for faster delivery.
                </p>
              </div>
              {profileSavedAt && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Successful
                </span>
              )}
            </div>

            {profileSavedAt && (
              <div
                role="status"
                className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-emerald-900"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold">{t('profileSavedTitle')}</p>
                  <p className="text-xs text-emerald-800/80 mt-0.5">
                    {t('profileSavedSub')} · Updated at {profileSavedAt}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-semibold text-[#44403C] mb-1.5">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={dispName}
                  onChange={(e) => {
                    setDispName(e.target.value);
                    setProfileSavedAt(null);
                  }}
                  placeholder="Enter your name"
                  className="w-full h-11 px-4 rounded-xl border border-[#D6D3CD] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#44403C] mb-1.5">
                  Indian Mobile Number (+91)
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3.5 rounded-l-xl border border-r-0 border-[#D6D3CD] bg-[#F2F0EC] font-mono text-sm font-semibold text-[#44403C]">
                    +91
                  </span>
                  <input
                    id="prof-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phoneDigits}
                    onChange={(e) => {
                      setPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 10));
                      setProfileSavedAt(null);
                    }}
                    placeholder="98XXXXXXXX"
                    className="flex-1 h-11 px-3.5 rounded-r-xl border border-[#D6D3CD] bg-[#FAF9F6] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#78716C]">10-digit Indian mobile number starting with 6, 7, 8, or 9.</p>
              </div>
            </div>

            <div>
              <label htmlFor="prof-diet" className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Dietary Preferences / Allergies
              </label>
              <textarea
                id="prof-diet"
                rows={3}
                value={dietary}
                onChange={(e) => {
                  setDietary(e.target.value);
                  setProfileSavedAt(null);
                }}
                placeholder="e.g., Vegetarian, Jain, no peanuts, extra protein preference…"
                className="w-full px-4 py-3 rounded-xl border border-[#D6D3CD] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
              />
            </div>

            {profileError && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                {profileError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs text-[#78716C]">
                {customerProfile?.email || 'Phone account'}
              </span>
              <button
                type="submit"
                disabled={savingProfile}
                className={`inline-flex items-center gap-2 px-6 h-11 rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer ${
                  profileSavedAt
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-[#C2410C] hover:bg-[#9A3412] text-white'
                }`}
              >
                {profileSavedAt && <Check className="w-4 h-4" />}
                <span>
                  {savingProfile
                    ? 'Saving…'
                    : profileSavedAt
                      ? 'Saved Successfully'
                      : t('saveProfile')}
                </span>
              </button>
            </div>
          </form>

          {/* Language Preference Card */}
          <aside className="lg:col-span-4 bg-white border border-[#E7E5E0] rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#C2410C]/10 text-[#C2410C] flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#1C1917]">{t('languageLabel')}</h3>
                <p className="text-[11px] text-[#78716C]">Applies immediately across Ruchira</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = prefLang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      handleQuickLanguage(opt.code);
                      setProfileSavedAt(null);
                    }}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C2410C] bg-[#C2410C]/8 text-[#1C1917]'
                        : 'border-[#E7E5E0] bg-[#FAF9F6] text-[#57534E] hover:border-[#D6D3CD]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-semibold">{opt.nativeLabel}</span>
                      {active && <Check className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />}
                    </div>
                    <span className="text-[11px] text-[#78716C] block">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
