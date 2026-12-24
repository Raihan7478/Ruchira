import React, { useState } from 'react';
import { Calendar, Check, Pause, Play, RefreshCw, XCircle } from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '../data/seedData.ts';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../i18n/translations.ts';
import type { SubscriptionFrequency, SubscriptionPlan } from '../types/index.ts';

export const MealPlansView: React.FC = () => {
  const {
    settings,
    language,
    t,
    addresses,
    customerSubscriptions,
    createSubscription,
    updateSubscriptionStatus,
    menuItems,
    firebaseUser,
    openAuthModal,
  } = useStore();

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [frequency, setFrequency] = useState<SubscriptionFrequency>('weekly');
  const [address, setAddress] = useState(
    addresses[0] ? `${addresses[0].street}, ${addresses[0].area}` : '[Placeholder Delivery Address]',
  );
  const [selectedMeals, setSelectedMeals] = useState<string[]>([
    'item-herb-chicken-bowl',
    'item-miso-salmon-bowl',
  ]);
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const bowlOptions = menuItems.filter(
    (m) => !m.archived && m.available && ['cat-protein-bowls', 'cat-healthy-meals'].includes(m.categoryId),
  );

  const openPlan = (plan: SubscriptionPlan) => {
    if (!firebaseUser) {
      openAuthModal('Create a profile or sign in to start a meal subscription.');
      return;
    }
    setSelectedPlan(plan);
    setFrequency(plan.defaultFrequency);
    setConsent(false);
    setErrMsg(null);
  };

  const toggleMeal = (id: string) => {
    setSelectedMeals((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    if (!consent) {
      setErrMsg('Please confirm the recurring billing notice before starting your subscription.');
      return;
    }
    setErrMsg(null);
    setSubmitting(true);
    try {
      await createSubscription({
        plan: selectedPlan,
        frequency,
        deliveryAddress: address,
        selectedMealIds: selectedMeals,
        consentConfirmed: true,
      });
      setSelectedPlan(null);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to start subscription.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#C2410C]">Protein & Meal Subscriptions</p>
        <h1 className="mt-1 font-display text-3xl md:text-4xl font-bold tracking-tight text-[#1C1917]">
          {t('subscriptionsHeading')}
        </h1>
        <p className="mt-2 text-sm md:text-base text-[#57534E] leading-relaxed">
          {t('subscriptionsSub')}
        </p>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const cycleRaw = plan.mealsPerCycle * plan.basePricePerMeal;
          const cyclePrice = cycleRaw * (1 - plan.discountPercent / 100);
          return (
            <div
              key={plan.id}
              className="bg-white border border-[#E7E5E0] rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#57534E]">
                  <span>{plan.mealsPerCycle} meals / cycle</span>
                  <span className="font-semibold text-[#15803D]">Save {plan.discountPercent}%</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-semibold text-[#1C1917]">
                  {language === 'bn' ? plan.nameBn : plan.name}
                </h2>
                <p className="mt-2 text-sm text-[#57534E] leading-relaxed">{plan.description}</p>

                <div className="mt-5 pb-5 border-b border-[#E7E5E0]">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono tabular-nums text-3xl font-semibold text-[#1C1917]">
                      {formatMoney(cyclePrice, settings.currencySymbol)}
                    </span>
                    <span className="text-xs text-[#78716C]">/ {plan.defaultFrequency}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#78716C] font-mono tabular-nums">
                    {formatMoney(cyclePrice / plan.mealsPerCycle, settings.currencySymbol)} per bowl
                  </p>
                </div>

                <ul className="mt-5 space-y-2.5 text-sm text-[#44403C]">
                  {plan.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => openPlan(plan)}
                className="mt-6 w-full h-11 rounded-xl bg-[#1C1917] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Choose Plan
              </button>
            </div>
          );
        })}
      </div>

      {/* Active Customer Subscriptions */}
      <section className="pt-6 border-t border-[#E7E5E0]">
        <h2 className="font-display text-xl font-semibold text-[#1C1917]">Your Subscriptions</h2>
        {customerSubscriptions.length === 0 ? (
          <p className="mt-2 text-sm text-[#57534E]">
            You have no active meal plans yet. Select a plan above to schedule recurring protein bowls.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#E7E5E0] bg-white border border-[#E7E5E0] rounded-2xl">
            {customerSubscriptions.map((sub) => (
              <div
                key={sub.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h3 className="font-semibold text-base text-[#1C1917]">{sub.planName}</h3>
                    <span className="text-[#A8A29E]" aria-hidden="true">·</span>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        sub.status === 'active'
                          ? 'text-[#15803D]'
                          : sub.status === 'paused'
                            ? 'text-amber-700'
                            : 'text-[#78716C]'
                      }`}
                    >
                      {sub.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#57534E] font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>{formatMoney(sub.pricePerCycle, settings.currencySymbol)} / {sub.frequency}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Next: {sub.nextDeliveryDate}
                    </span>
                  </p>
                </div>

                {sub.status !== 'cancelled' && (
                  <div className="flex items-center gap-2 shrink-0">
                    {sub.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => void updateSubscriptionStatus(sub.id, 'paused')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D6D3CD] text-xs font-medium text-[#1C1917] hover:bg-[#F2F0EC] cursor-pointer"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        {t('pausePlan')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void updateSubscriptionStatus(sub.id, 'active')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803D] text-white text-xs font-medium hover:bg-[#166534] cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        {t('resumePlan')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void updateSubscriptionStatus(sub.id, 'cancelled')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      {t('cancelPlan')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Subscription Confirmation Modal */}
      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedPlan(null)}
        >
          <form
            onSubmit={(e) => void handleConfirm(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-6 space-y-5 text-[#1C1917]"
          >
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs text-[#C2410C] font-medium">
                <RefreshCw className="w-3.5 h-3.5" />
                Recurring Meal Schedule
              </div>
              <h3 className="mt-1 font-display text-2xl font-semibold">{selectedPlan.name}</h3>
              <p className="mt-1 text-sm text-[#57534E]">
                Recurring charge:{' '}
                <strong className="font-mono tabular-nums text-[#1C1917]">
                  {formatMoney(
                    selectedPlan.mealsPerCycle *
                      selectedPlan.basePricePerMeal *
                      (1 - selectedPlan.discountPercent / 100),
                    settings.currencySymbol,
                  )}
                </strong>{' '}
                billed {frequency} (demo schedule only).
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-2">Delivery Frequency</label>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F2F0EC]">
                {(['weekly', 'biweekly', 'monthly'] as SubscriptionFrequency[]).map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setFrequency(freq)}
                    className={`py-2 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                      frequency === freq ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#57534E]'
                    }`}
                  >
                    {freq}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-2">Preferred Bowls</label>
              <div className="space-y-1.5">
                {bowlOptions.map((item) => {
                  const checked = selectedMeals.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleMeal(item.id)}
                      className={`w-full px-3.5 py-2.5 rounded-lg border text-left flex items-center justify-between text-xs cursor-pointer ${
                        checked ? 'border-[#C2410C] bg-[#C2410C]/5 font-medium' : 'border-[#E7E5E0]'
                      }`}
                    >
                      <span>{item.name}</span>
                      <span className="text-[#57534E] font-mono tabular-nums">
                        {item.nutrition?.protein}g protein
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="sub-address" className="block text-xs font-semibold text-[#1C1917] mb-1">
                Delivery Address
              </label>
              <input
                id="sub-address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#D6D3CD] bg-[#FAF9F6] text-sm"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#44403C] bg-[#FAF9F6] border border-[#E7E5E0] rounded-xl p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 accent-[#C2410C]"
              />
              <span className="leading-relaxed">{t('recurringConsent')}</span>
            </label>

            {errMsg && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {errMsg}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="px-4 h-11 rounded-xl border border-[#D6D3CD] text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !consent}
                className="flex-1 h-11 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:bg-[#D6D3CD] disabled:text-[#78716C] text-white text-sm font-semibold cursor-pointer"
              >
                {submitting ? 'Starting…' : t('startPlan')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
