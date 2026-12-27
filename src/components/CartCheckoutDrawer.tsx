import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../i18n/translations.ts';
import type { Order } from '../types/index.ts';
import { extractIndianDigits, isValidIndianMobile, toIndianE164 } from '../utils/phone.ts';

interface CartCheckoutDrawerProps {
  open: boolean;
  initialStep?: 'cart' | 'checkout';
  onClose: () => void;
  onOrderConfirmed: (order: Order) => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  initialStep = 'cart',
  onClose,
  onOrderConfirmed,
}) => {
  const {
    settings,
    t,
    cart,
    fulfillmentType,
    setFulfillmentType,
    couponCode,
    setCouponCode,
    orderNotes,
    setOrderNotes,
    quote,
    updateCartQty,
    removeFromCart,
    refreshServerQuote,
    addresses,
    customerProfile,
    firebaseUser,
    openAuthModal,
    placeOrder,
    adminAuthStatus,
  } = useStore();

  const [step, setStep] = useState<'cart' | 'checkout' | 'done'>('cart');
  const [couponInput, setCouponInput] = useState(couponCode);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
  const [customerName, setCustomerName] = useState(customerProfile?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(extractIndianDigits(customerProfile?.phone || ''));
  const [deliveryAddress, setDeliveryAddress] = useState(
    defaultAddr ? `${defaultAddr.street}, ${defaultAddr.area}` : '',
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (customerProfile) {
      if (!customerName && customerProfile.displayName) setCustomerName(customerProfile.displayName);
      if (!customerPhone && customerProfile.phone) setCustomerPhone(extractIndianDigits(customerProfile.phone));
    }
  }, [customerProfile]);

  useEffect(() => {
    if (!deliveryAddress && defaultAddr) {
      setDeliveryAddress(`${defaultAddr.street}, ${defaultAddr.area}`);
    }
  }, [defaultAddr]);

  useEffect(() => {
    if (open) {
      setSubmitError(null);
      if (initialStep === 'checkout' && cart.length > 0 && firebaseUser) {
        setStep('checkout');
      } else {
        setStep('cart');
      }
    }
  }, [open, initialStep]);

  if (!open) return null;

  const handleClose = () => {
    setStep('cart');
    setSubmitError(null);
    onClose();
  };

  const handleApplyCoupon = async () => {
    setCouponFeedback(null);
    const cleaned = couponInput.trim().toUpperCase();
    setCouponCode(cleaned);
    const q = await refreshServerQuote(cleaned);
    if (cleaned && q.couponError) {
      setCouponFeedback(q.couponError);
    } else if (cleaned && q.appliedCoupon) {
      setCouponFeedback(`Applied ${q.appliedCoupon} (-${formatMoney(q.discount, settings.currencySymbol)})`);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!customerName.trim()) {
      setSubmitError('Please enter your name for the order.');
      return;
    }
    if (!isValidIndianMobile(customerPhone)) {
      setSubmitError('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress.trim()) {
      setSubmitError('Enter a delivery address or switch to Pickup.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeOrder({
        customerName: customerName.trim(),
        customerPhone: toIndianE164(customerPhone),
        deliveryAddress: deliveryAddress.trim(),
      });
      setConfirmedOrder(order);
      setStep('done');
      onOrderConfirmed(order);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end" onClick={handleClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t('yourBag')}
        className="w-full max-w-md bg-white h-full flex flex-col text-[#1C1917] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 h-16 border-b border-[#E7E5E0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#C2410C]" />
            <h2 className="font-display text-lg font-semibold">
              {step === 'cart' ? t('yourBag') : step === 'checkout' ? 'Checkout' : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cart drawer"
            className="w-9 h-9 rounded-lg hover:bg-[#F2F0EC] flex items-center justify-center text-[#57534E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {step === 'done' && confirmedOrder ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#15803D]/10 text-[#15803D] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-semibold">Order {confirmedOrder.orderNumber}</h3>
                <p className="mt-1 text-sm text-[#57534E]">
                  Received by {settings.brandName} · Status: <strong>{t(`status_${confirmedOrder.status}`)}</strong>
                </p>
              </div>
              <div className="text-left bg-[#FAF9F6] border border-[#E7E5E0] rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#57534E]">Fulfillment</span>
                  <span className="font-medium capitalize">{confirmedOrder.fulfillmentType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57534E]">Payment</span>
                  <span className="font-medium">Demo Order (No card charged)</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E7E5E0] font-semibold">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(confirmedOrder.total, settings.currencySymbol)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-full h-12 rounded-xl bg-[#1C1917] text-white text-sm font-semibold hover:bg-[#292524] transition-colors cursor-pointer"
              >
                Track Order
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="w-10 h-10 mx-auto text-[#A8A29E]" />
              <h3 className="mt-3 font-display text-lg font-semibold">{t('emptyBagTitle')}</h3>
              <p className="mt-1 text-sm text-[#57534E] max-w-xs mx-auto">{t('emptyBagSub')}</p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#1C1917] text-white text-sm font-medium cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : step === 'cart' ? (
            <>
              {/* Delivery / Pickup Toggle */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F2F0EC]">
                <button
                  type="button"
                  disabled={!settings.deliveryEnabled}
                  onClick={() => setFulfillmentType('delivery')}
                  className={`py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    fulfillmentType === 'delivery'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {t('delivery')}
                </button>
                <button
                  type="button"
                  disabled={!settings.pickupEnabled}
                  onClick={() => setFulfillmentType('pickup')}
                  className={`py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    fulfillmentType === 'pickup'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {t('pickup')}
                </button>
              </div>

              {/* Free Delivery Progress */}
              {fulfillmentType === 'delivery' && settings.freeDeliveryThreshold > 0 && (
                <div className="text-xs text-[#57534E]">
                  {quote.subtotal - quote.discount >= settings.freeDeliveryThreshold ? (
                    <span className="text-[#15803D] font-medium">Free delivery unlocked for this order.</span>
                  ) : (
                    <span>
                      Add{' '}
                      <strong className="font-mono tabular-nums text-[#1C1917]">
                        {formatMoney(
                          Math.max(0, settings.freeDeliveryThreshold - (quote.subtotal - quote.discount)),
                          settings.currencySymbol,
                        )}
                      </strong>{' '}
                      more for free delivery.
                    </span>
                  )}
                </div>
              )}

              {/* Cart Items */}
              <div className="divide-y divide-[#E7E5E0]">
                {cart.map((item) => (
                  <div key={item.cartItemId} className="py-4 first:pt-0 flex gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#1C1917] leading-snug">{item.name}</h3>
                        <span className="font-mono tabular-nums text-sm font-semibold shrink-0">
                          {formatMoney(item.unitPrice * item.quantity, settings.currencySymbol)}
                        </span>
                      </div>
                      {item.customizations.length > 0 && (
                        <p className="mt-1 text-xs text-[#57534E] leading-relaxed">
                          {item.customizations.map((c) => c.optionLabel).join(' · ')}
                        </p>
                      )}
                      {item.specialInstructions && (
                        <p className="mt-1 text-xs text-[#78716C] italic">Note: {item.specialInstructions}</p>
                      )}

                      <div className="mt-3 flex items-center gap-3">
                        <div className="inline-flex items-center border border-[#D6D3CD] rounded-lg overflow-hidden h-8">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.cartItemId, -1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 flex items-center justify-center hover:bg-[#F2F0EC] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center font-mono tabular-nums text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.cartItemId, 1)}
                            aria-label="Increase quantity"
                            className="w-8 h-8 flex items-center justify-center hover:bg-[#F2F0EC] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.cartItemId)}
                          className="text-xs text-[#78716C] hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Code */}
              <div className="pt-4 border-t border-[#E7E5E0]">
                <label htmlFor="cart-coupon" className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                  Promo Code
                </label>
                <div className="flex gap-2">
                  <input
                    id="cart-coupon"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder={t('couponPlaceholder')}
                    className="flex-1 h-10 px-3 rounded-lg border border-[#D6D3CD] bg-[#FAF9F6] font-mono text-xs uppercase focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
                  />
                  <button
                    type="button"
                    onClick={() => void handleApplyCoupon()}
                    className="px-4 h-10 rounded-lg bg-[#1C1917] text-white text-xs font-semibold hover:bg-[#292524] transition-colors shrink-0 cursor-pointer"
                  >
                    {t('apply')}
                  </button>
                </div>
                {(couponFeedback || quote.couponError) && (
                  <p
                    className={`mt-1.5 text-xs ${
                      quote.couponError ? 'text-red-700' : 'text-[#15803D]'
                    }`}
                  >
                    {quote.couponError || couponFeedback}
                  </p>
                )}
              </div>

              {/* Order Notes */}
              <div>
                <label htmlFor="cart-order-notes" className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                  {t('orderNotes')}
                </label>
                <textarea
                  id="cart-order-notes"
                  rows={2}
                  maxLength={400}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Delivery gate code, cutlery request, allergies…"
                  className="w-full px-3 py-2 rounded-lg border border-[#D6D3CD] bg-[#FAF9F6] text-xs focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
                />
              </div>

              {/* Totals Breakdown */}
              <div className="pt-4 border-t border-[#E7E5E0] space-y-2 text-sm">
                <div className="flex justify-between text-[#57534E]">
                  <span>{t('subtotal')}</span>
                  <span className="font-mono tabular-nums">{formatMoney(quote.subtotal, settings.currencySymbol)}</span>
                </div>
                {quote.discount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>{t('discount')} ({quote.appliedCoupon})</span>
                    <span className="font-mono tabular-nums">-{formatMoney(quote.discount, settings.currencySymbol)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#57534E]">
                  <span>{t('tax')} ({settings.taxRate}%)</span>
                  <span className="font-mono tabular-nums">{formatMoney(quote.tax, settings.currencySymbol)}</span>
                </div>
                {fulfillmentType === 'delivery' && (
                  <div className="flex justify-between text-[#57534E]">
                    <span>{t('deliveryFee')}</span>
                    <span className="font-mono tabular-nums">
                      {quote.deliveryFee === 0 ? t('free') : formatMoney(quote.deliveryFee, settings.currencySymbol)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#E7E5E0] text-base font-semibold text-[#1C1917]">
                  <span>{t('total')}</span>
                  <span className="font-mono tabular-nums">{formatMoney(quote.total, settings.currencySymbol)}</span>
                </div>
                {quote.isServerVerified && (
                  <p className="text-[11px] text-[#78716C]">Prices and taxes verified by server.</p>
                )}
              </div>
            </>
          ) : (
            /* Step 2: Checkout Details */
            <form id="checkout-form" onSubmit={(e) => void handlePlaceOrder(e)} className="space-y-4">
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5 text-xs text-amber-900">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {adminAuthStatus?.paymentConfigured
                    ? `Payment provider (${adminAuthStatus.paymentProviderName}) configured on server.`
                    : t('demoCheckoutBanner')}
                </p>
              </div>

              <div>
                <label htmlFor="chk-name" className="block text-xs font-medium text-[#44403C] mb-1">
                  Full Name
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#D6D3CD] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
                />
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs font-medium text-[#44403C] mb-1">
                  Indian Mobile Number (+91)
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-[#D6D3CD] bg-[#F2F0EC] font-mono text-sm text-[#44403C]">
                    +91
                  </span>
                  <input
                    id="chk-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="98XXXXXXXX"
                    className="flex-1 h-11 px-3.5 rounded-r-lg border border-[#D6D3CD] bg-[#FAF9F6] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
                  />
                </div>
              </div>

              {fulfillmentType === 'delivery' ? (
                <div className="space-y-2">
                  <label htmlFor="chk-addr" className="block text-xs font-medium text-[#44403C]">
                    Delivery Address
                  </label>
                  {addresses.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {addresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => setDeliveryAddress(`${addr.street}, ${addr.area}`)}
                          className="px-2.5 py-1 text-xs rounded-md border border-[#D6D3CD] hover:bg-[#F2F0EC] text-[#44403C] cursor-pointer"
                        >
                          Use {addr.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <textarea
                    id="chk-addr"
                    rows={2}
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Street, apartment, area…"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D6D3CD] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
                  />
                  <p className="text-[11px] text-[#78716C]">Service area: {settings.serviceArea}</p>
                </div>
              ) : (
                <div className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-3.5 text-xs text-[#57534E]">
                  <p className="font-semibold text-[#1C1917]">Pickup Location</p>
                  <p className="mt-1">{settings.contactAddress}</p>
                  <p className="mt-1">{settings.openingHours}</p>
                </div>
              )}

              <div className="rounded-xl border border-[#E7E5E0] p-3.5 text-xs">
                <p className="font-semibold text-[#1C1917]">Payment Method</p>
                <p className="mt-1 text-[#57534E]">
                  Demo order confirmation (no card input or live charge). Connect a payment provider key on the server before accepting live payments.
                </p>
              </div>

              {submitError && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {submitError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {cart.length > 0 && step !== 'done' && (
          <div className="shrink-0 p-5 pb-safe border-t border-[#E7E5E0] bg-white space-y-2.5">
            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => {
                  if (!firebaseUser) {
                    openAuthModal('Create a profile or sign in to place your order.');
                    return;
                  }
                  if (!customerName && customerProfile?.displayName) setCustomerName(customerProfile.displayName);
                  if (!customerPhone && customerProfile?.phone) setCustomerPhone(extractIndianDigits(customerProfile.phone));
                  setStep('checkout');
                }}
                className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold flex items-center justify-between px-5 transition-colors cursor-pointer"
              >
                <span>{firebaseUser ? t('proceedCheckout') : t('signInToCheckout')}</span>
                <span className="font-mono tabular-nums">{formatMoney(quote.total, settings.currencySymbol)}</span>
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 h-12 rounded-xl border border-[#D6D3CD] text-sm font-medium text-[#1C1917] hover:bg-[#F2F0EC] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold flex items-center justify-between px-5 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <span>{submitting ? 'Submitting…' : t('placeOrder')}</span>
                  <span className="font-mono tabular-nums">{formatMoney(quote.total, settings.currencySymbol)}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
