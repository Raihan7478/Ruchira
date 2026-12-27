export type LanguageCode = 'en' | 'bn' | 'hi' | 'ta' | 'te' | 'mr';

export type OrderStatus =
  | 'received'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled'
  | 'refunded';

export type FulfillmentType = 'delivery' | 'pickup';
export type PaymentMode = 'demo_unpaid' | 'cod' | 'online_paid';
export type SubscriptionStatus = 'active' | 'paused' | 'cancelled';
export type SubscriptionFrequency = 'weekly' | 'biweekly' | 'monthly';
export type StaffRole = 'owner' | 'manager' | 'kitchen' | 'support';

export interface NutritionInfo {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface CustomizationOption {
  id: string;
  label: string;
  labelBn?: string;
  priceDelta: number;
  available: boolean;
  allergens?: string[];
  caloriesDelta?: number;
}

export interface CustomizationGroup {
  id: string;
  title: string;
  titleBn?: string;
  type: 'single' | 'multi' | 'remove';
  required: boolean;
  maxSelect?: number;
  options: CustomizationOption[];
}

export interface Category {
  id: string;
  name: string;
  nameBn?: string;
  description?: string;
  sortOrder: number;
  active: boolean;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  nameBn?: string;
  description: string;
  basePrice: number;
  prepTimeMinutes: number;
  available: boolean;
  featured: boolean;
  popular: boolean;
  archived: boolean;
  imageUrl?: string;
  visualTone?: 'ember' | 'herb' | 'citrus' | 'berry' | 'espresso' | 'oat';
  ingredients: string[];
  allergens: string[];
  nutrition?: NutritionInfo;
  customizationGroups: CustomizationGroup[];
  isDemo?: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface SelectedCustomization {
  groupId: string;
  groupTitle: string;
  optionId: string;
  optionLabel: string;
  priceDelta: number;
  type: 'single' | 'multi' | 'remove';
}

export interface CartItem {
  cartItemId: string;
  menuItemId: string;
  name: string;
  imageUrl?: string;
  visualTone?: MenuItem['visualTone'];
  basePrice: number;
  unitPrice: number;
  quantity: number;
  customizations: SelectedCustomization[];
  specialInstructions?: string;
  allergens: string[];
}

export interface OrderItemSnapshot {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  customizations: SelectedCustomization[];
  specialInstructions?: string;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  customerId: string;
  orderNumber: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress?: string;
  orderNotes?: string;
  status: OrderStatus;
  paymentMode: PaymentMode;
  subtotal: number;
  discount: number;
  tax: number;
  deliveryFee: number;
  total: number;
  couponCode?: string;
  items: OrderItemSnapshot[];
  statusHistory: OrderStatusHistoryEntry[];
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  nameBn: string;
  description: string;
  mealsPerCycle: number;
  defaultFrequency: SubscriptionFrequency;
  basePricePerMeal: number;
  discountPercent: number;
  highlights: string[];
  eligibleCategoryIds: string[];
}

export interface Subscription {
  id: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  planId: string;
  planName: string;
  frequency: SubscriptionFrequency;
  mealsPerCycle: number;
  pricePerCycle: number;
  status: SubscriptionStatus;
  nextDeliveryDate: string;
  recurringConsentConfirmed: boolean;
  deliveryAddress?: string;
  selectedMealIds?: string[];
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  maxUses?: number;
  usedCount: number;
  validUntil?: string;
  active: boolean;
}

export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  lowStockThreshold: number;
  affectedMenuItemIds: string[];
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorLabel: string;
  action: string;
  target: string;
  summary: string;
  createdAt: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone?: string;
  street: string;
  area: string;
  instructions?: string;
  isDefault: boolean;
  createdAt: string;
}

export interface CustomerProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  preferredLanguage?: LanguageCode;
  dietaryNote?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  brandName: string;
  brandInitials: string;
  heroTitle: string;
  heroSubtitle: string;
  language: LanguageCode;
  currencyCode: string;
  currencySymbol: string;
  taxRate: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  serviceArea: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  openingHours: string;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  showOffersSection: boolean;
  showPopularSection: boolean;
  updatedAt: string;
}

export interface StaffMember {
  id: string;
  identifier: string;
  displayName: string;
  role: StaffRole;
  active: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface AdminAuthStatus {
  envConfigured: boolean;
  passwordClaimed: boolean;
  needsSetup: boolean;
  paymentConfigured: boolean;
  paymentProviderName: string;
}

export interface PriceQuote {
  subtotal: number;
  discount: number;
  appliedCoupon: string | null;
  couponError: string | null;
  tax: number;
  deliveryFee: number;
  total: number;
  freeDeliveryThreshold: number;
  currencySymbol: string;
  taxRate: number;
  isServerVerified: boolean;
}
