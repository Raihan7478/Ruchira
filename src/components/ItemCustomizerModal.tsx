import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Clock, Heart, Minus, Plus, X } from 'lucide-react';
import type { MenuItem, SelectedCustomization } from '../types/index.ts';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../i18n/translations.ts';
import { DishVisual } from './DishVisual.tsx';

interface ItemCustomizerModalProps {
  item: MenuItem;
  onClose: () => void;
  onOrderNow?: () => void;
}

export const ItemCustomizerModal: React.FC<ItemCustomizerModalProps> = ({ item, onClose, onOrderNow }) => {
  const { settings, language, t, addToCart, favourites, toggleFavourite } = useStore();
  const isFav = favourites.includes(item.id);

  // Initialize required single-select defaults
  const [selected, setSelected] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    for (const grp of item.customizationGroups) {
      if (grp.type === 'single' && grp.required) {
        const firstAvailable = grp.options.find((o) => o.available);
        if (firstAvailable) init[grp.id] = [firstAvailable.id];
      }
    }
    return init;
  });

  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  const handleToggleOption = (groupId: string, optionId: string, type: 'single' | 'multi' | 'remove', maxSelect?: number) => {
    setSelected((prev) => {
      const current = prev[groupId] || [];
      if (type === 'single') {
        return { ...prev, [groupId]: [optionId] };
      }
      if (current.includes(optionId)) {
        return { ...prev, [groupId]: current.filter((id) => id !== optionId) };
      }
      if (maxSelect && current.length >= maxSelect) {
        return prev;
      }
      return { ...prev, [groupId]: [...current, optionId] };
    });
  };

  const { customizations, unitPrice, extraCalories, combinedAllergens } = useMemo(() => {
    const list: SelectedCustomization[] = [];
    let delta = 0;
    let calDelta = 0;
    const allergenSet = new Set<string>(item.allergens);

    for (const grp of item.customizationGroups) {
      const chosenIds = selected[grp.id] || [];
      for (const opt of grp.options) {
        if (chosenIds.includes(opt.id)) {
          list.push({
            groupId: grp.id,
            groupTitle: grp.title,
            optionId: opt.id,
            optionLabel: opt.label,
            priceDelta: opt.priceDelta,
            type: grp.type,
          });
          delta += opt.priceDelta;
          calDelta += opt.caloriesDelta || 0;
          if (opt.allergens) {
            for (const a of opt.allergens) allergenSet.add(a);
          }
        }
      }
    }

    return {
      customizations: list,
      unitPrice: Math.max(0, item.basePrice + delta),
      extraCalories: calDelta,
      combinedAllergens: Array.from(allergenSet),
    };
  }, [item, selected]);

  const commitItem = () => {
    addToCart({
      cartItemId: `${item.id}-${Date.now()}`,
      menuItemId: item.id,
      name: language === 'bn' && item.nameBn ? item.nameBn : item.name,
      imageUrl: item.imageUrl,
      visualTone: item.visualTone,
      basePrice: item.basePrice,
      unitPrice,
      quantity,
      customizations,
      specialInstructions: notes.trim() || undefined,
      allergens: combinedAllergens,
    });
  };

  const handleAdd = () => {
    if (!item.available) return;
    commitItem();
    onClose();
  };

  const handleOrderNow = () => {
    if (!item.available) return;
    commitItem();
    onClose();
    onOrderNow?.();
  };

  const displayTitle = language === 'bn' && item.nameBn ? item.nameBn : item.name;
  const lineTotal = unitPrice * quantity;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={displayTitle}
        className="w-full max-w-2xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col text-[#1C1917]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hero Image / Visual */}
        <div className="relative h-52 sm:h-60 shrink-0 bg-[#F2F0EC]">
          <DishVisual
            name={displayTitle}
            imageUrl={item.imageUrl}
            visualTone={item.visualTone}
            protein={item.nutrition?.protein}
            calories={item.nutrition?.calories}
            className="w-full h-full"
          />
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void toggleFavourite(item.id)}
              aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
              className={`w-10 h-10 rounded-full flex items-center justify-center bg-white/95 border border-[#E7E5E0] transition-colors cursor-pointer ${
                isFav ? 'text-[#C2410C]' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close customization dialog"
              className="w-10 h-10 rounded-full bg-white/95 border border-[#E7E5E0] text-[#1C1917] flex items-center justify-center hover:bg-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          <div>
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1C1917]">
                {displayTitle}
              </h2>
              <span className="font-mono tabular-nums text-lg font-semibold text-[#1C1917] shrink-0">
                {formatMoney(unitPrice, settings.currencySymbol)}
              </span>
            </div>
            <p className="mt-2 text-sm text-[#57534E] leading-relaxed">{item.description}</p>

            {/* Unboxed Metadata Line */}
            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#57534E]">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {item.prepTimeMinutes} {t('prepMin')}
              </span>
              {item.nutrition && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {Math.max(0, item.nutrition.calories + extraCalories)} {t('kcal')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.nutrition.protein}g {t('protein')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.nutrition.carbs}g carbs</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.nutrition.fat}g fat</span>
                </>
              )}
            </div>
          </div>

          {/* Ingredients & Allergens */}
          <div className="pt-4 border-t border-[#E7E5E0] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <h3 className="font-semibold text-[#1C1917] mb-1">{t('ingredients')}</h3>
              <p className="text-[#57534E] leading-relaxed">{item.ingredients.join(', ')}</p>
            </div>
            <div>
              <h3 className="font-semibold text-[#1C1917] mb-1 flex items-center gap-1.5">
                {combinedAllergens.length > 0 && <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />}
                {t('allergens')}
              </h3>
              <p className={combinedAllergens.length > 0 ? 'text-amber-900 font-medium leading-relaxed' : 'text-[#57534E]'}>
                {combinedAllergens.length > 0 ? combinedAllergens.join(' · ') : 'No major allergens listed'}
              </p>
            </div>
          </div>

          {/* Customization Groups */}
          {item.customizationGroups.map((grp) => {
            const chosen = selected[grp.id] || [];
            const title = language === 'bn' && grp.titleBn ? grp.titleBn : grp.title;
            return (
              <div key={grp.id} className="pt-4 border-t border-[#E7E5E0]">
                <div className="flex items-baseline justify-between gap-2 mb-3">
                  <h3 className="font-semibold text-sm text-[#1C1917]">{title}</h3>
                  <span className="text-xs text-[#78716C]">
                    {grp.required ? 'Required' : grp.maxSelect ? `Choose up to ${grp.maxSelect}` : 'Optional'}
                  </span>
                </div>

                <div className="divide-y divide-[#F2F0EC] border border-[#E7E5E0] rounded-xl overflow-hidden">
                  {grp.options.map((opt) => {
                    const isChecked = chosen.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!opt.available}
                        onClick={() => handleToggleOption(grp.id, opt.id, grp.type, grp.maxSelect)}
                        className={`w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                          !opt.available
                            ? 'bg-[#FAF9F6] text-[#A8A29E] cursor-not-allowed'
                            : isChecked
                              ? 'bg-[#C2410C]/5 text-[#1C1917] cursor-pointer'
                              : 'bg-white hover:bg-[#FAF9F6] text-[#1C1917] cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-5 h-5 shrink-0 flex items-center justify-center border transition-colors ${
                              grp.type === 'single' ? 'rounded-full' : 'rounded-md'
                            } ${
                              !opt.available
                                ? 'border-[#D6D3CD] bg-[#F2F0EC]'
                                : isChecked
                                  ? 'border-[#C2410C] bg-[#C2410C] text-white'
                                  : 'border-[#A8A29E] bg-white'
                            }`}
                          >
                            {isChecked && <Check className="w-3 h-3" />}
                          </span>
                          <div className="min-w-0">
                            <span className={`text-sm font-medium block truncate ${!opt.available ? 'line-through' : ''}`}>
                              {opt.label}
                            </span>
                            {(opt.allergens && opt.allergens.length > 0) || !opt.available ? (
                              <span className="text-[11px] text-[#78716C] block">
                                {!opt.available
                                  ? 'Currently unavailable'
                                  : `Contains ${opt.allergens?.join(', ')}`}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <span className="font-mono tabular-nums text-xs font-medium text-[#57534E] shrink-0">
                          {opt.priceDelta === 0
                            ? 'Included'
                            : opt.priceDelta > 0
                              ? `+${formatMoney(opt.priceDelta, settings.currencySymbol)}`
                              : `-${formatMoney(Math.abs(opt.priceDelta), settings.currencySymbol)}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Special instructions */}
          <div className="pt-4 border-t border-[#E7E5E0]">
            <label htmlFor="item-notes" className="block font-semibold text-sm text-[#1C1917] mb-2">
              Kitchen Notes
            </label>
            <textarea
              id="item-notes"
              rows={2}
              maxLength={200}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Allergy note, sauce on the side, utensils request…"
              className="w-full rounded-xl border border-[#D6D3CD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30 focus:border-[#C2410C]"
            />
          </div>
        </div>

        {/* Sticky Bottom CTA */}
        <div className="shrink-0 border-t border-[#E7E5E0] bg-white px-4 sm:px-5 py-3.5 pb-safe flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="inline-flex items-center border border-[#D6D3CD] rounded-xl overflow-hidden h-11 shrink-0">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-10 h-11 flex items-center justify-center hover:bg-[#F2F0EC] text-[#1C1917] cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center font-mono tabular-nums text-sm font-semibold">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              aria-label="Increase quantity"
              className="w-10 h-11 flex items-center justify-center hover:bg-[#F2F0EC] text-[#1C1917] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {item.available ? (
            <div className="flex-1 flex items-center gap-2 min-w-[200px]">
              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 h-11 rounded-xl border-2 border-[#C2410C] text-[#C2410C] hover:bg-[#C2410C]/5 text-xs sm:text-sm font-semibold px-3 transition-colors whitespace-nowrap cursor-pointer"
              >
                {t('addToCart')}
              </button>
              <button
                type="button"
                onClick={handleOrderNow}
                className="flex-1 h-11 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 px-3 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{t('orderNow')}</span>
                <span className="font-mono tabular-nums text-xs opacity-95">
                  {formatMoney(lineTotal, settings.currencySymbol)}
                </span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled
              className="flex-1 h-11 rounded-xl bg-[#F2F0EC] text-[#78716C] text-sm font-semibold cursor-not-allowed"
            >
              {t('unavailable')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
