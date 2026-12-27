import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import {
  DEFAULT_SETTINGS,
  DEMO_AUDIT_LOGS,
  DEMO_CATEGORIES,
  DEMO_COUPONS,
  DEMO_CUSTOMERS,
  DEMO_INVENTORY,
  DEMO_MENU_ITEMS,
  DEMO_ORDERS,
  DEMO_SUBSCRIPTIONS,
} from '../data/seedData.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type {
  AdminAuthStatus,
  AuditLog,
  CartItem,
  Category,
  Coupon,
  CustomerProfile,
  FulfillmentType,
  InventoryItem,
  LanguageCode,
  MenuItem,
  Order,
  OrderStatus,
  PriceQuote,
  SavedAddress,
  StaffRole,
  StoreSettings,
  Subscription,
  SubscriptionFrequency,
  SubscriptionPlan,
} from '../types/index.ts';

export interface ManagementUser {
  id: string;
  identifier: string;
  displayName: string;
  role: StaffRole;
}

export class AdminAuthError extends Error {
  code?: string;
  status?: number;
  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = 'AdminAuthError';
    this.status = status;
    this.code = code;
  }
}

interface StoreContextValue {
  // Auth
  authReady: boolean;
  firebaseUser: User | null;
  customerProfile: CustomerProfile | null;
  authModalOpen: boolean;
  authModalReason: string | null;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  sendPhoneOtp: (phoneE164: string, containerId: string) => Promise<ConfirmationResult>;
  confirmPhoneOtp: (confirmation: ConfirmationResult, code: string, displayName?: string) => Promise<void>;
  signOutCustomer: () => Promise<void>;
  updateCustomerProfile: (patch: { displayName?: string; phone?: string; dietaryNote?: string; preferredLanguage?: LanguageCode }) => Promise<void>;

  // Management Auth (server-issued bearer token kept strictly in React memory)
  adminToken: string | null;
  adminUser: ManagementUser | null;
  adminAuthStatus: AdminAuthStatus | null;
  refreshAdminAuthStatus: () => Promise<AdminAuthStatus | null>;
  setupFirstAdmin: (identifier: string, displayName: string, password: string) => Promise<void>;
  loginAdmin: (identifier: string, password: string) => Promise<void>;
  logoutAdmin: () => void;

  // Settings & i18n
  settings: StoreSettings;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
  updateSettings: (patch: Partial<StoreSettings>) => Promise<void>;

  // Catalog
  categories: Category[];
  menuItems: MenuItem[];
  coupons: Coupon[];
  saveCategory: (cat: Category) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  saveMenuItem: (item: MenuItem) => Promise<void>;
  deleteMenuItem: (id: string) => Promise<void>;
  saveCoupon: (coupon: Coupon) => Promise<void>;
  deleteCoupon: (id: string) => Promise<void>;

  // Cart & Ordering
  cart: CartItem[];
  fulfillmentType: FulfillmentType;
  setFulfillmentType: (type: FulfillmentType) => void;
  couponCode: string;
  setCouponCode: (code: string) => void;
  orderNotes: string;
  setOrderNotes: (notes: string) => void;
  quote: PriceQuote;
  addToCart: (item: CartItem) => void;
  updateCartQty: (cartItemId: string, delta: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  refreshServerQuote: (codeOverride?: string) => Promise<PriceQuote>;
  placeOrder: (params: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    deliveryAddress?: string;
  }) => Promise<Order>;

  // Addresses & Favourites
  addresses: SavedAddress[];
  saveAddress: (addr: Omit<SavedAddress, 'id' | 'createdAt'> & { id?: string }) => Promise<void>;
  deleteAddress: (id: string) => Promise<void>;
  favourites: string[];
  toggleFavourite: (menuItemId: string) => Promise<void>;

  // Orders
  orders: Order[];
  customerOrders: Order[];
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus, note?: string) => Promise<void>;
  cancelCustomerOrder: (orderId: string) => Promise<void>;

  // Subscriptions
  subscriptions: Subscription[];
  customerSubscriptions: Subscription[];
  createSubscription: (params: {
    plan: SubscriptionPlan;
    frequency: SubscriptionFrequency;
    deliveryAddress: string;
    selectedMealIds: string[];
    consentConfirmed: boolean;
  }) => Promise<Subscription>;
  updateSubscriptionStatus: (subId: string, status: Subscription['status']) => Promise<void>;

  // Inventory, Customers, Audit
  inventory: InventoryItem[];
  adjustInventory: (item: InventoryItem, newQty: number, reason: string) => Promise<void>;
  saveInventoryItem: (item: InventoryItem) => Promise<void>;
  customers: CustomerProfile[];
  auditLogs: AuditLog[];
  appendAuditLog: (action: string, target: string, summary: string) => Promise<void>;

  // Toast feedback
  toast: string | null;
  showToast: (msg: string) => void;
  isLiveBackend: boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

async function safeReadJson<T = Record<string, unknown>>(res: Response): Promise<T | null> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

const LOCAL_CART_KEY = 'ruchira_cart_v1';
const LOCAL_LANG_KEY = 'ruchira_lang_v1';
const VALID_LANGS: LanguageCode[] = ['en', 'bn', 'hi', 'ta', 'te', 'mr'];

function parseLanguage(value: unknown): LanguageCode {
  return VALID_LANGS.includes(value as LanguageCode) ? (value as LanguageCode) : 'en';
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);

  // Unified Auth Modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  const openAuthModal = useCallback((reason?: string) => {
    setAuthModalReason(reason || null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  // Management bearer token strictly in memory (never localStorage / sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<ManagementUser | null>(null);
  const [adminAuthStatus, setAdminAuthStatus] = useState<AdminAuthStatus | null>(null);

  // Store state (hydrated with initial Ruchira catalog + Firestore sync when authenticated)
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_LANG_KEY);
      if (saved) return parseLanguage(saved);
    } catch {
      // ignore storage errors
    }
    return 'en';
  });
  const [categories, setCategories] = useState<Category[]>(DEMO_CATEGORIES);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(DEMO_MENU_ITEMS);
  const [coupons, setCoupons] = useState<Coupon[]>(DEMO_COUPONS);
  const [inventory, setInventory] = useState<InventoryItem[]>(DEMO_INVENTORY);
  const [orders, setOrders] = useState<Order[]>(DEMO_ORDERS);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(DEMO_SUBSCRIPTIONS);
  const [customers, setCustomers] = useState<CustomerProfile[]>(DEMO_CUSTOMERS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(DEMO_AUDIT_LOGS);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [favourites, setFavourites] = useState<string[]>([]);

  // Cart & checkout state
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_CART_KEY);
      if (saved) return JSON.parse(saved) as CartItem[];
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [couponCode, setCouponCode] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  // Translation helper
  const t = useCallback(
    (key: string) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key,
    [language],
  );

  const setLanguage = useCallback((lang: LanguageCode) => {
    const valid = parseLanguage(lang);
    setLanguageState(valid);
    setSettings((prev) => ({ ...prev, language: valid }));
    try {
      localStorage.setItem(LOCAL_LANG_KEY, valid);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Fetch server config status
  const refreshAdminAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/config/status');
      if (!res.ok) return null;
      const data = await safeReadJson<AdminAuthStatus>(res);
      if (!data) return null;
      setAdminAuthStatus(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    void refreshAdminAuthStatus();
  }, [refreshAdminAuthStatus]);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const profileRef = doc(db, 'users', user.uid);
        const fallbackEmail = user.email || `${user.uid}@phone.ruchira.local`;
        const fallbackName = user.displayName || user.phoneNumber || user.email?.split('@')[0] || 'Customer';
        try {
          const snap = await getDoc(profileRef);
          if (snap.exists()) {
            const data = snap.data();
            const profLang = parseLanguage(data.preferredLanguage);
            setCustomerProfile({
              uid: user.uid,
              displayName: String(data.displayName || fallbackName),
              email: String(data.email || (user.email ?? '')),
              phone: data.phone ? String(data.phone) : user.phoneNumber || undefined,
              role: data.role === 'admin' ? 'admin' : 'customer',
              preferredLanguage: profLang,
              dietaryNote: data.dietaryNote ? String(data.dietaryNote) : undefined,
              createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            });
            if (data.preferredLanguage) {
              setLanguage(profLang);
            }
          } else {
            const newProfile = {
              uid: user.uid,
              displayName: fallbackName.slice(0, 120),
              email: fallbackEmail.slice(0, 180),
              ...(user.phoneNumber ? { phone: user.phoneNumber.slice(0, 40) } : {}),
              role: 'customer',
              preferredLanguage: 'en',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(profileRef, newProfile);
            setCustomerProfile({
              uid: user.uid,
              displayName: newProfile.displayName,
              email: user.email || '',
              phone: user.phoneNumber || undefined,
              role: 'customer',
              preferredLanguage: 'en',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }
        } catch (err) {
          console.warn('Could not sync user profile from Firestore (using local session view):', err);
          setCustomerProfile({
            uid: user.uid,
            displayName: fallbackName,
            email: user.email || '',
            phone: user.phoneNumber || undefined,
            role: 'customer',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      } else {
        setCustomerProfile(null);
        setAddresses([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load authenticated user's Firestore data (addresses, favourites, orders, subscriptions)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;
    let active = true;

    async function loadUserScopedData() {
      try {
        const [addrSnap, favSnap, ordSnap, subSnap] = await Promise.all([
          getDocs(query(collection(db, 'users', uid, 'addresses'), limit(20))),
          getDocs(query(collection(db, 'users', uid, 'favourites'), limit(50))),
          getDocs(query(collection(db, 'orders'), where('customerId', '==', uid), limit(50))),
          getDocs(query(collection(db, 'subscriptions'), where('customerId', '==', uid), limit(25))),
        ]);
        if (!active) return;

        setAddresses(
          addrSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              label: String(data.label || 'Home'),
              recipientName: String(data.recipientName || ''),
              phone: data.phone ? String(data.phone) : undefined,
              street: String(data.street || ''),
              area: String(data.area || ''),
              instructions: data.instructions ? String(data.instructions) : undefined,
              isDefault: Boolean(data.isDefault),
              createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
          }),
        );

        if (!favSnap.empty) {
          setFavourites(favSnap.docs.map((d) => String(d.data().menuItemId || d.id)));
        }

        if (!ordSnap.empty) {
          const loadedOrders = ordSnap.docs.map((d) => {
            const data = d.data();
            return {
              ...data,
              id: d.id,
              createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            } as Order;
          });
          setOrders((prev) => {
            const ids = new Set(loadedOrders.map((o) => o.id));
            return [...loadedOrders, ...prev.filter((o) => !ids.has(o.id))];
          });
        }

        if (!subSnap.empty) {
          const loadedSubs = subSnap.docs.map((d) => {
            const data = d.data();
            return {
              ...data,
              id: d.id,
              createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            } as Subscription;
          });
          setSubscriptions((prev) => {
            const ids = new Set(loadedSubs.map((s) => s.id));
            return [...loadedSubs, ...prev.filter((s) => !ids.has(s.id))];
          });
        }
      } catch (err) {
        console.warn('Firestore scoped read warning:', err);
      }
    }

    void loadUserScopedData();
    return () => {
      active = false;
    };
  }, [authReady, firebaseUser]);

  // Helper to sync updated catalog/coupons/settings to Express server when authenticated as management
  const syncCatalogToServer = useCallback(
    async (next: { menuItems?: MenuItem[]; coupons?: Coupon[]; settings?: StoreSettings }) => {
      if (!adminToken) return;
      try {
        await fetch('/api/admin/catalog/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(next),
        });
      } catch {
        // non-blocking
      }
    },
    [adminToken],
  );

  // Sync catalog once admin authenticates
  useEffect(() => {
    if (adminToken) {
      void syncCatalogToServer({ menuItems, coupons, settings });
    }
  }, [adminToken, syncCatalogToServer]);

  // Customer auth actions
  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
    closeAuthModal();
    showToast('Signed in with Google');
  }, [closeAuthModal, showToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      closeAuthModal();
      showToast('Welcome back!');
    },
    [closeAuthModal, showToast],
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      closeAuthModal();
      showToast('Account created');
    },
    [closeAuthModal, showToast],
  );

  const sendPhoneOtp = useCallback(async (phoneE164: string, containerId: string): Promise<ConfirmationResult> => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // ignore clear error
      }
      recaptchaRef.current = null;
    }
    const verifier = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
    recaptchaRef.current = verifier;
    return await signInWithPhoneNumber(auth, phoneE164, verifier);
  }, []);

  const confirmPhoneOtp = useCallback(
    async (confirmation: ConfirmationResult, code: string, displayName?: string) => {
      const cred = await confirmation.confirm(code.trim());
      if (displayName?.trim() && !cred.user.displayName) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore
        }
        recaptchaRef.current = null;
      }
      closeAuthModal();
      showToast('Phone verified! Welcome to Ruchira');
    },
    [closeAuthModal, showToast],
  );

  const signOutCustomer = useCallback(async () => {
    if (firebaseUser) {
      await firebaseSignOut(auth);
    }
    setCustomerProfile(null);
    setAddresses([]);
    showToast('Signed out');
  }, [firebaseUser, showToast]);

  const updateCustomerProfile = useCallback(
    async (patch: { displayName?: string; phone?: string; dietaryNote?: string; preferredLanguage?: LanguageCode }) => {
      setCustomerProfile((prev) =>
        prev ? { ...prev, ...patch, updatedAt: new Date().toISOString() } : prev,
      );
      if (patch.preferredLanguage) {
        setLanguage(patch.preferredLanguage);
      }
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      }
      showToast('Profile saved');
    },
    [firebaseUser, setLanguage, showToast],
  );

  // Management Auth actions (server-verified)
  const setupFirstAdmin = useCallback(
    async (identifier: string, displayName: string, password: string) => {
      const res = await fetch('/api/auth/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, displayName, password }),
      });
      const data = await safeReadJson<{
        token?: string;
        user?: ManagementUser;
        status?: AdminAuthStatus;
        error?: string;
        code?: string;
      }>(res);
      if (!data) {
        throw new AdminAuthError(
          `Admin setup API returned an unexpected response (HTTP ${res.status}).`,
          res.status,
        );
      }
      if (!res.ok || !data.token || !data.user) {
        throw new AdminAuthError(data.error || 'Could not complete owner setup.', res.status, data.code);
      }
      setAdminToken(data.token);
      setAdminUser(data.user);
      if (data.status) setAdminAuthStatus(data.status);
      closeAuthModal();
      showToast(`Signed in as ${data.user.displayName}`);
    },
    [closeAuthModal, showToast],
  );

  const loginAdmin = useCallback(
    async (identifier: string, password: string) => {
      const res = await fetch('/api/auth/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await safeReadJson<{
        token?: string;
        user?: ManagementUser;
        error?: string;
        code?: string;
      }>(res);
      if (!data) {
        throw new AdminAuthError(
          `Admin login API returned an unexpected response (HTTP ${res.status}).`,
          res.status,
        );
      }
      if (!res.ok || !data.token || !data.user) {
        throw new AdminAuthError(data.error || 'Invalid sign-in credentials.', res.status, data.code);
      }
      setAdminToken(data.token);
      setAdminUser(data.user);
      closeAuthModal();
      showToast(`Signed in as ${data.user.displayName}`);
    },
    [closeAuthModal, showToast],
  );

  const logoutAdmin = useCallback(() => {
    setAdminToken(null);
    setAdminUser(null);
    showToast('Signed out');
  }, [showToast]);

  // Audit log helper
  const appendAuditLog = useCallback(
    async (action: string, target: string, summary: string) => {
      const entry: AuditLog = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actorId: adminUser?.id || firebaseUser?.uid || 'system',
        actorLabel: adminUser?.displayName || customerProfile?.displayName || 'System',
        action,
        target,
        summary,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev].slice(0, 150));

      if (adminToken) {
        try {
          await fetch('/api/admin/audit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminToken}`,
            },
            body: JSON.stringify({ action, target, summary }),
          });
        } catch {
          // non-blocking
        }
      }
    },
    [adminToken, adminUser, customerProfile, firebaseUser],
  );

  // Settings & Catalog management
  const updateSettings = useCallback(
    async (patch: Partial<StoreSettings>) => {
      const updated: StoreSettings = {
        ...settings,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setSettings(updated);
      if (patch.language) setLanguageState(patch.language);
      await syncCatalogToServer({ settings: updated });
      await appendAuditLog('SETTINGS_UPDATE', updated.brandName, 'Updated storefront settings and configuration.');
      showToast('Settings saved');
    },
    [appendAuditLog, settings, showToast, syncCatalogToServer],
  );

  const saveCategory = useCallback(
    async (cat: Category) => {
      setCategories((prev) => {
        const exists = prev.some((c) => c.id === cat.id);
        const next = exists ? prev.map((c) => (c.id === cat.id ? cat : c)) : [...prev, cat];
        return [...next].sort((a, b) => a.sortOrder - b.sortOrder);
      });
      await appendAuditLog('CATEGORY_SAVE', cat.name, `Saved category "${cat.name}" (active=${cat.active}).`);
      showToast('Category saved');
    },
    [appendAuditLog, showToast],
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      await appendAuditLog('CATEGORY_ARCHIVE', id, 'Removed category from storefront.');
      showToast('Category removed');
    },
    [appendAuditLog, showToast],
  );

  const saveMenuItem = useCallback(
    async (item: MenuItem) => {
      const stamped = { ...item, updatedAt: new Date().toISOString() };
      const exists = menuItems.some((m) => m.id === stamped.id);
      const nextItems = (
        exists ? menuItems.map((m) => (m.id === stamped.id ? stamped : m)) : [...menuItems, stamped]
      ).sort((a, b) => a.sortOrder - b.sortOrder);
      setMenuItems(nextItems);
      await syncCatalogToServer({ menuItems: nextItems });
      await appendAuditLog(
        'MENU_ITEM_SAVE',
        stamped.name,
        `Updated item (${settings.currencySymbol}${stamped.basePrice.toFixed(0)}, available=${stamped.available}).`,
      );
      showToast('Menu item saved');
    },
    [appendAuditLog, menuItems, settings.currencySymbol, showToast, syncCatalogToServer],
  );

  const deleteMenuItem = useCallback(
    async (id: string) => {
      const target = menuItems.find((m) => m.id === id);
      const nextItems = menuItems.map((m) => (m.id === id ? { ...m, archived: true, available: false } : m));
      setMenuItems(nextItems);
      await syncCatalogToServer({ menuItems: nextItems });
      await appendAuditLog('MENU_ITEM_ARCHIVE', target?.name || id, 'Archived menu item from active catalog.');
      showToast('Item archived');
    },
    [appendAuditLog, menuItems, showToast, syncCatalogToServer],
  );

  const saveCoupon = useCallback(
    async (coupon: Coupon) => {
      const clean = { ...coupon, code: coupon.code.trim().toUpperCase() };
      const exists = coupons.some((c) => c.id === clean.id);
      const nextCoupons = exists ? coupons.map((c) => (c.id === clean.id ? clean : c)) : [clean, ...coupons];
      setCoupons(nextCoupons);
      await syncCatalogToServer({ coupons: nextCoupons });
      await appendAuditLog(
        exists ? 'COUPON_UPDATE' : 'COUPON_CREATE',
        clean.code,
        `Saved coupon ${clean.code} (${clean.discountType === 'percent' ? `${clean.value}%` : `${settings.currencySymbol}${clean.value}`} off, active=${clean.active}).`,
      );
      showToast(`Coupon ${clean.code} saved`);
    },
    [appendAuditLog, coupons, settings.currencySymbol, showToast, syncCatalogToServer],
  );

  const deleteCoupon = useCallback(
    async (id: string) => {
      const target = coupons.find((c) => c.id === id);
      const nextCoupons = coupons.filter((c) => c.id !== id);
      setCoupons(nextCoupons);
      await syncCatalogToServer({ coupons: nextCoupons });
      await appendAuditLog('COUPON_DELETE', target?.code || id, `Deleted coupon ${target?.code || id}.`);
      showToast(`Deleted coupon ${target?.code || ''}`.trim());
    },
    [appendAuditLog, coupons, showToast, syncCatalogToServer],
  );

  // Local fallback quote calculation matching server logic
  const computeLocalQuote = useCallback(
    (codeOverride?: string): PriceQuote => {
      const subtotal = round2(cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0));
      let discount = 0;
      let appliedCoupon: string | null = null;
      let couponError: string | null = null;
      const code = (codeOverride !== undefined ? codeOverride : couponCode).trim().toUpperCase();
      if (code && subtotal > 0) {
        const found = coupons.find((c) => c.code.toUpperCase() === code);
        if (!found || !found.active) {
          couponError = `Coupon "${code}" is not valid or inactive.`;
        } else if (found.validUntil && new Date(found.validUntil).getTime() < Date.now()) {
          couponError = `Coupon "${code}" has expired.`;
        } else if (found.maxUses !== undefined && found.usedCount >= found.maxUses) {
          couponError = `Coupon "${code}" has reached its usage limit.`;
        } else if (subtotal < found.minOrder) {
          couponError = `Minimum order ${settings.currencySymbol}${found.minOrder.toFixed(0)} required.`;
        } else {
          discount =
            found.discountType === 'percent'
              ? round2(subtotal * (found.value / 100))
              : round2(Math.min(subtotal, found.value));
          appliedCoupon = found.code;
        }
      }
      const taxable = Math.max(0, round2(subtotal - discount));
      const tax = subtotal > 0 ? round2(taxable * (settings.taxRate / 100)) : 0;
      const deliveryFee =
        subtotal > 0 && fulfillmentType === 'delivery' && settings.deliveryEnabled && taxable < settings.freeDeliveryThreshold
          ? round2(settings.deliveryFee)
          : 0;
      return {
        subtotal,
        discount,
        appliedCoupon,
        couponError,
        tax,
        deliveryFee,
        total: round2(taxable + tax + deliveryFee),
        freeDeliveryThreshold: settings.freeDeliveryThreshold,
        currencySymbol: settings.currencySymbol,
        taxRate: settings.taxRate,
        isServerVerified: false,
      };
    },
    [cart, couponCode, coupons, fulfillmentType, settings],
  );

  const [serverQuote, setServerQuote] = useState<PriceQuote | null>(null);

  const refreshServerQuote = useCallback(
    async (codeOverride?: string): Promise<PriceQuote> => {
      if (cart.length === 0) {
        const empty = computeLocalQuote(codeOverride);
        setServerQuote(null);
        return empty;
      }
      const code = codeOverride !== undefined ? codeOverride : couponCode;
      try {
        const res = await fetch('/api/orders/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart.map((c) => ({
              menuItemId: c.menuItemId,
              quantity: c.quantity,
              selectedOptionIds: c.customizations.map((x) => x.optionId),
            })),
            fulfillmentType,
            couponCode: code,
          }),
        });
        if (!res.ok) {
          const fallback = computeLocalQuote(code);
          setServerQuote(null);
          return fallback;
        }
        const data = (await res.json()) as PriceQuote;
        setServerQuote(data);
        return data;
      } catch {
        const fallback = computeLocalQuote(code);
        setServerQuote(null);
        return fallback;
      }
    },
    [cart, computeLocalQuote, couponCode, fulfillmentType],
  );

  useEffect(() => {
    if (cart.length === 0) {
      setServerQuote(null);
      return;
    }
    const timer = window.setTimeout(() => {
      void refreshServerQuote();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [cart, fulfillmentType, couponCode, refreshServerQuote]);

  const quote = useMemo(() => {
    if (cart.length === 0) return computeLocalQuote();
    return serverQuote || computeLocalQuote();
  }, [cart.length, computeLocalQuote, serverQuote]);

  // Cart mutations
  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => {
        const sig = `${item.menuItemId}:${item.customizations
          .map((c) => c.optionId)
          .sort()
          .join(',')}:${item.specialInstructions || ''}`;
        const existingIdx = prev.findIndex(
          (p) =>
            `${p.menuItemId}:${p.customizations
              .map((c) => c.optionId)
              .sort()
              .join(',')}:${p.specialInstructions || ''}` === sig,
        );
        if (existingIdx >= 0) {
          const copy = [...prev];
          copy[existingIdx] = {
            ...copy[existingIdx],
            quantity: copy[existingIdx].quantity + item.quantity,
          };
          return copy;
        }
        return [...prev, item];
      });
      showToast(`Added ${item.name} to cart`);
    },
    [showToast],
  );

  const updateCartQty = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartItemId === cartItemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    );
  }, []);

  const removeFromCart = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((c) => c.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setCouponCode('');
    setOrderNotes('');
    setServerQuote(null);
  }, []);

  // Place Order (requires authenticated user)
  const placeOrder = useCallback(
    async (params: {
      customerName: string;
      customerPhone: string;
      customerEmail?: string;
      deliveryAddress?: string;
    }): Promise<Order> => {
      if (!firebaseUser) {
        openAuthModal('Please sign in or create an account to place your order.');
        throw new Error('Please sign in or create an account to place your order.');
      }
      if (cart.length === 0) throw new Error('Your order bag is empty.');
      const verified = await refreshServerQuote(couponCode);
      const now = new Date().toISOString();
      const orderNumber = `RC-${Math.floor(1050 + Math.random() * 8900)}`;
      const customerId = firebaseUser.uid;
      const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const orderItems = cart.map((c) => ({
        menuItemId: c.menuItemId,
        name: c.name,
        quantity: c.quantity,
        unitPrice: c.unitPrice,
        lineTotal: round2(c.unitPrice * c.quantity),
        customizations: c.customizations,
        ...(c.specialInstructions ? { specialInstructions: c.specialInstructions } : {}),
      }));

      const newOrder: Order = {
        id: orderId,
        customerId,
        orderNumber,
        customerName: params.customerName.trim() || 'Customer',
        customerPhone: params.customerPhone.trim(),
        customerEmail: params.customerEmail?.trim() || customerProfile?.email || undefined,
        fulfillmentType,
        deliveryAddress: fulfillmentType === 'delivery' ? params.deliveryAddress?.trim() : undefined,
        orderNotes: orderNotes.trim() || undefined,
        status: 'received',
        paymentMode: 'demo_unpaid',
        subtotal: verified.subtotal,
        discount: verified.discount,
        tax: verified.tax,
        deliveryFee: verified.deliveryFee,
        total: verified.total,
        couponCode: verified.appliedCoupon || undefined,
        items: orderItems,
        statusHistory: [{ status: 'received', at: now }],
        isDemo: true,
        createdAt: now,
        updatedAt: now,
      };

      try {
        await setDoc(doc(db, 'orders', orderId), {
          customerId: newOrder.customerId,
          orderNumber: newOrder.orderNumber,
          customerName: newOrder.customerName.slice(0, 120),
          ...(newOrder.customerPhone ? { customerPhone: newOrder.customerPhone.slice(0, 40) } : {}),
          ...(newOrder.customerEmail ? { customerEmail: newOrder.customerEmail.slice(0, 180) } : {}),
          fulfillmentType: newOrder.fulfillmentType,
          ...(newOrder.deliveryAddress ? { deliveryAddress: newOrder.deliveryAddress.slice(0, 360) } : {}),
          ...(newOrder.orderNotes ? { orderNotes: newOrder.orderNotes.slice(0, 500) } : {}),
          status: 'received',
          paymentMode: 'demo_unpaid',
          subtotal: newOrder.subtotal,
          discount: newOrder.discount,
          tax: newOrder.tax,
          deliveryFee: newOrder.deliveryFee,
          total: newOrder.total,
          ...(newOrder.couponCode ? { couponCode: newOrder.couponCode.slice(0, 40) } : {}),
          items: newOrder.items,
          statusHistory: newOrder.statusHistory,
          isDemo: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Firestore order save failed (keeping local session record):', err);
      }

      if (verified.appliedCoupon) {
        const nextCoupons = coupons.map((c) =>
          c.code.toUpperCase() === verified.appliedCoupon!.toUpperCase()
            ? { ...c, usedCount: c.usedCount + 1 }
            : c,
        );
        setCoupons(nextCoupons);
      }

      setOrders((prev) => [newOrder, ...prev]);
      clearCart();
      showToast(`Order ${orderNumber} received!`);
      return newOrder;
    },
    [
      cart,
      clearCart,
      couponCode,
      coupons,
      customerProfile,
      firebaseUser,
      fulfillmentType,
      openAuthModal,
      orderNotes,
      refreshServerQuote,
      showToast,
    ],
  );

  // Order status updates
  const updateOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus, note?: string) => {
      const now = new Date().toISOString();
      const target = orders.find((o) => o.id === orderId);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                updatedAt: now,
                statusHistory: [...o.statusHistory, { status: nextStatus, at: now, ...(note ? { note } : {}) }],
              }
            : o,
        ),
      );
      await appendAuditLog(
        'ORDER_STATUS',
        target?.orderNumber || orderId,
        `Status changed to ${nextStatus}${note ? ` — ${note}` : ''}.`,
      );
      showToast(`Order updated to ${nextStatus.replace(/_/g, ' ')}`);
    },
    [appendAuditLog, orders, showToast],
  );

  const cancelCustomerOrder = useCallback(
    async (orderId: string) => {
      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId && o.status === 'received'
            ? {
                ...o,
                status: 'cancelled',
                updatedAt: now,
                statusHistory: [...o.statusHistory, { status: 'cancelled', at: now, note: 'Cancelled by customer' }],
              }
            : o,
        ),
      );
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'orders', orderId), {
            status: 'cancelled',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Order cancel sync warning:', err);
        }
      }
      showToast('Order cancelled');
    },
    [firebaseUser, showToast],
  );

  // Addresses & Favourites
  const saveAddress = useCallback(
    async (addr: Omit<SavedAddress, 'id' | 'createdAt'> & { id?: string }) => {
      const id = addr.id || `addr-${Date.now()}`;
      const record: SavedAddress = {
        ...addr,
        id,
        createdAt: new Date().toISOString(),
      };
      setAddresses((prev) => {
        const cleaned = addr.isDefault ? prev.map((p) => ({ ...p, isDefault: false })) : prev;
        const exists = cleaned.some((p) => p.id === id);
        return exists ? cleaned.map((p) => (p.id === id ? record : p)) : [record, ...cleaned];
      });
      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'addresses', id), {
            label: record.label.slice(0, 40),
            recipientName: record.recipientName.slice(0, 100),
            ...(record.phone ? { phone: record.phone.slice(0, 40) } : {}),
            street: record.street.slice(0, 200),
            area: record.area.slice(0, 120),
            ...(record.instructions ? { instructions: record.instructions.slice(0, 240) } : {}),
            isDefault: record.isDefault,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Address save warning:', err);
        }
      }
      showToast('Address saved');
    },
    [firebaseUser, showToast],
  );

  const deleteAddress = useCallback(
    async (id: string) => {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      if (firebaseUser) {
        try {
          await deleteDoc(doc(db, 'users', firebaseUser.uid, 'addresses', id));
        } catch (err) {
          console.warn('Address delete warning:', err);
        }
      }
      showToast('Address removed');
    },
    [firebaseUser, showToast],
  );

  const toggleFavourite = useCallback(
    async (menuItemId: string) => {
      const exists = favourites.includes(menuItemId);
      setFavourites((prev) => (exists ? prev.filter((f) => f !== menuItemId) : [...prev, menuItemId]));
      if (firebaseUser) {
        try {
          const ref = doc(db, 'users', firebaseUser.uid, 'favourites', menuItemId);
          if (exists) {
            await deleteDoc(ref);
          } else {
            await setDoc(ref, { menuItemId, createdAt: serverTimestamp() });
          }
        } catch (err) {
          console.warn('Favourite sync warning:', err);
        }
      }
      showToast(exists ? 'Removed from favourites' : 'Saved to favourites');
    },
    [favourites, firebaseUser, showToast],
  );

  // Subscriptions (requires authenticated user)
  const createSubscription = useCallback(
    async (params: {
      plan: SubscriptionPlan;
      frequency: SubscriptionFrequency;
      deliveryAddress: string;
      selectedMealIds: string[];
      consentConfirmed: boolean;
    }): Promise<Subscription> => {
      if (!firebaseUser) {
        openAuthModal('Please sign in or create an account to start a meal subscription.');
        throw new Error('Please sign in or create an account to start a meal subscription.');
      }
      if (!params.consentConfirmed) {
        throw new Error('Please confirm the recurring subscription terms before continuing.');
      }
      const now = new Date();
      const nextDate = new Date(now);
      nextDate.setDate(now.getDate() + (params.frequency === 'weekly' ? 7 : params.frequency === 'biweekly' ? 14 : 30));

      const raw = params.plan.mealsPerCycle * params.plan.basePricePerMeal;
      const pricePerCycle = round2(raw * (1 - params.plan.discountPercent / 100));
      const subId = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const customerId = firebaseUser.uid;

      const sub: Subscription = {
        id: subId,
        customerId,
        customerName: customerProfile?.displayName || 'Customer',
        customerEmail: customerProfile?.email || undefined,
        planId: params.plan.id,
        planName: params.plan.name,
        frequency: params.frequency,
        mealsPerCycle: params.plan.mealsPerCycle,
        pricePerCycle,
        status: 'active',
        nextDeliveryDate: nextDate.toISOString().slice(0, 10),
        recurringConsentConfirmed: true,
        deliveryAddress: params.deliveryAddress.trim() || '[Placeholder Address]',
        selectedMealIds: params.selectedMealIds,
        isDemo: true,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };

      try {
        await setDoc(doc(db, 'subscriptions', subId), {
          customerId: sub.customerId,
          ...(sub.customerName ? { customerName: sub.customerName.slice(0, 120) } : {}),
          ...(sub.customerEmail ? { customerEmail: sub.customerEmail.slice(0, 180) } : {}),
          planId: sub.planId,
          planName: sub.planName,
          frequency: sub.frequency,
          mealsPerCycle: sub.mealsPerCycle,
          pricePerCycle: sub.pricePerCycle,
          status: 'active',
          nextDeliveryDate: sub.nextDeliveryDate,
          recurringConsentConfirmed: true,
          deliveryAddress: sub.deliveryAddress?.slice(0, 360),
          selectedMealIds: sub.selectedMealIds || [],
          isDemo: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Subscription save warning:', err);
      }

      setSubscriptions((prev) => [sub, ...prev]);
      showToast(`Subscribed to ${params.plan.name}`);
      return sub;
    },
    [customerProfile, firebaseUser, openAuthModal, showToast],
  );

  const updateSubscriptionStatus = useCallback(
    async (subId: string, status: Subscription['status']) => {
      const now = new Date().toISOString();
      const target = subscriptions.find((s) => s.id === subId);
      setSubscriptions((prev) => prev.map((s) => (s.id === subId ? { ...s, status, updatedAt: now } : s)));
      if (firebaseUser && target?.customerId === firebaseUser.uid) {
        try {
          await updateDoc(doc(db, 'subscriptions', subId), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Subscription update warning:', err);
        }
      }
      if (adminToken) {
        await appendAuditLog('SUBSCRIPTION_STATUS', target?.planName || subId, `Subscription set to ${status}.`);
      }
      showToast(`Subscription ${status}`);
    },
    [adminToken, appendAuditLog, firebaseUser, showToast, subscriptions],
  );

  // Inventory
  const adjustInventory = useCallback(
    async (item: InventoryItem, newQty: number, reason: string) => {
      const safeQty = Math.max(0, round2(newQty));
      setInventory((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, quantity: safeQty, updatedAt: new Date().toISOString() } : i,
        ),
      );
      await appendAuditLog(
        'STOCK_ADJUST',
        item.name,
        `${item.quantity} ${item.unit} → ${safeQty} ${item.unit}${reason ? ` (${reason})` : ''}.`,
      );
      showToast(`Updated ${item.name} stock`);
    },
    [appendAuditLog, showToast],
  );

  const saveInventoryItem = useCallback(
    async (item: InventoryItem) => {
      const stamped = { ...item, updatedAt: new Date().toISOString() };
      setInventory((prev) => {
        const exists = prev.some((i) => i.id === stamped.id);
        return exists ? prev.map((i) => (i.id === stamped.id ? stamped : i)) : [...prev, stamped];
      });
      await appendAuditLog('INVENTORY_SAVE', stamped.name, `Saved stock item (${stamped.quantity} ${stamped.unit}).`);
      showToast('Inventory item saved');
    },
    [appendAuditLog, showToast],
  );

  // Keep customer records list synced with active user if signed in
  useEffect(() => {
    if (!customerProfile || customerProfile.isDemo) return;
    setCustomers((prev) => {
      const exists = prev.some((c) => c.uid === customerProfile.uid);
      return exists
        ? prev.map((c) => (c.uid === customerProfile.uid ? customerProfile : c))
        : [customerProfile, ...prev];
    });
  }, [customerProfile]);

  const activeCustomerId = firebaseUser?.uid || customerProfile?.uid || null;
  const customerOrders = useMemo(
    () => (activeCustomerId ? orders.filter((o) => o.customerId === activeCustomerId) : []),
    [activeCustomerId, orders],
  );
  const customerSubscriptions = useMemo(
    () => (activeCustomerId ? subscriptions.filter((s) => s.customerId === activeCustomerId) : []),
    [activeCustomerId, subscriptions],
  );

  const value: StoreContextValue = {
    authReady,
    firebaseUser,
    customerProfile,
    authModalOpen,
    authModalReason,
    openAuthModal,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPhoneOtp,
    confirmPhoneOtp,
    signOutCustomer,
    updateCustomerProfile,
    adminToken,
    adminUser,
    adminAuthStatus,
    refreshAdminAuthStatus,
    setupFirstAdmin,
    loginAdmin,
    logoutAdmin,
    settings,
    language,
    setLanguage,
    t,
    updateSettings,
    categories,
    menuItems,
    coupons,
    saveCategory,
    deleteCategory,
    saveMenuItem,
    deleteMenuItem,
    saveCoupon,
    deleteCoupon,
    cart,
    fulfillmentType,
    setFulfillmentType,
    couponCode,
    setCouponCode,
    orderNotes,
    setOrderNotes,
    quote,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    refreshServerQuote,
    placeOrder,
    addresses,
    saveAddress,
    deleteAddress,
    favourites,
    toggleFavourite,
    orders,
    customerOrders,
    updateOrderStatus,
    cancelCustomerOrder,
    subscriptions,
    customerSubscriptions,
    createSubscription,
    updateSubscriptionStatus,
    inventory,
    adjustInventory,
    saveInventoryItem,
    customers,
    auditLogs,
    appendAuditLog,
    toast,
    showToast,
    isLiveBackend: Boolean(firebaseUser),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
