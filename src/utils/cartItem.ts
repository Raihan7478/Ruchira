import type { CartItem, LanguageCode, MenuItem, SelectedCustomization } from '../types/index.ts';

/**
 * Builds a valid CartItem using the first available option for each required
 * single-select customization group so direct "+ Add" and "Order Now" actions
 * match server-side price quote rules without forcing a modal detour.
 */
export function buildDefaultCartItem(
  item: MenuItem,
  language: LanguageCode,
  quantity = 1,
): CartItem {
  const customizations: SelectedCustomization[] = [];
  let delta = 0;
  const allergenSet = new Set<string>(item.allergens);

  for (const grp of item.customizationGroups) {
    if (grp.type === 'single' && grp.required) {
      const firstAvailable = grp.options.find((o) => o.available);
      if (firstAvailable) {
        customizations.push({
          groupId: grp.id,
          groupTitle: grp.title,
          optionId: firstAvailable.id,
          optionLabel: firstAvailable.label,
          priceDelta: firstAvailable.priceDelta,
          type: grp.type,
        });
        delta += firstAvailable.priceDelta;
        if (firstAvailable.allergens) {
          for (const a of firstAvailable.allergens) allergenSet.add(a);
        }
      }
    }
  }

  return {
    cartItemId: `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    menuItemId: item.id,
    name: language === 'bn' && item.nameBn ? item.nameBn : item.name,
    imageUrl: item.imageUrl,
    visualTone: item.visualTone,
    basePrice: item.basePrice,
    unitPrice: Math.max(0, item.basePrice + delta),
    quantity,
    customizations,
    allergens: Array.from(allergenSet),
  };
}
