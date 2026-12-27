import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  Clock,
  Heart,
  Home,
  Minus,
  Play,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  User,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../i18n/translations.ts';
import type { MenuItem } from '../types/index.ts';
import { buildDefaultCartItem } from '../utils/cartItem.ts';
import { CategoryFilterBar } from './CategoryFilterBar.tsx';
import { DishVisual } from './DishVisual.tsx';
import { HeroOffersCarousel } from './HeroOffersCarousel.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';
import { RuchiraLogo } from './RuchiraLogo.tsx';
import { RuchiraMascotStory } from './RuchiraMascotStory.tsx';
import { ItemCustomizerModal } from './ItemCustomizerModal.tsx';
import { CartCheckoutDrawer } from './CartCheckoutDrawer.tsx';
import { MealPlansView } from './MealPlansView.tsx';
import { CustomerAccountView } from './CustomerAccountView.tsx';

type CustomerRoute = 'home' | 'plans' | 'orders' | 'account';

interface CustomerHomeProps {
  onReplayIntro?: () => void;
}

export const CustomerHome: React.FC<CustomerHomeProps> = ({ onReplayIntro }) => {
  const {
    settings,
    language,
    t,
    categories,
    menuItems,
    coupons,
    cart,
    addToCart,
    updateCartQty,
    favourites,
    toggleFavourite,
    showToast,
    firebaseUser,
    openAuthModal,
  } = useStore();

  const [route, setRoute] = useState<CustomerRoute>('home');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDish, setActiveDish] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartInitialStep, setCartInitialStep] = useState<'cart' | 'checkout'>('cart');
  const searchRowRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchClearBtnRef = useRef<HTMLButtonElement | null>(null);
  const navShadowOverlayRef = useRef<HTMLDivElement | null>(null);
  const searchFocusedRef = useRef(false);
  const revealSearchFnRef = useRef<(() => void) | null>(null);

  const showSearchRow = route === 'home' || route === 'plans';

  // Smooth scroll-linked search bar (glides proportionally with scroll, zero React re-renders)
  useEffect(() => {
    const row = searchRowRef.current;
    if (!showSearchRow || !row) {
      revealSearchFnRef.current = null;
      return;
    }

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rowHeight = Math.max(1, row.offsetHeight || 61);
    let lastY = Math.max(0, window.scrollY);
    let targetOffset = Math.min(rowHeight, lastY);
    let currentOffset = targetOffset;
    let rafId = 0;
    let lastTime = 0;

    const applyVisuals = (offset: number) => {
      const progress = Math.min(1, Math.max(0, offset / rowHeight));
      const opacity = Math.max(0, 1 - Math.pow(progress, 1.35));
      const fullyHidden = progress >= 0.98;

      row.style.transform = `translate3d(0, ${(-offset).toFixed(2)}px, 0)`;
      row.style.opacity = opacity.toFixed(3);
      row.style.pointerEvents = fullyHidden ? 'none' : 'auto';
      row.setAttribute('aria-hidden', fullyHidden ? 'true' : 'false');

      const inputEl = searchInputRef.current;
      if (inputEl) {
        if (fullyHidden) {
          inputEl.setAttribute('tabindex', '-1');
        } else {
          inputEl.removeAttribute('tabindex');
        }
      }

      const clearEl = searchClearBtnRef.current;
      if (clearEl) {
        if (fullyHidden) {
          clearEl.setAttribute('tabindex', '-1');
        } else {
          clearEl.removeAttribute('tabindex');
        }
      }

      if (navShadowOverlayRef.current) {
        navShadowOverlayRef.current.style.opacity = progress.toFixed(3);
      }
    };

    const step = (now: number) => {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;

      if (reducedMotion) {
        currentOffset = targetOffset;
      } else {
        // Exponential smoothing keeps trackpad scrubbing crisp and softens stepped mouse wheels
        const factor = 1 - Math.exp(-dt * 12);
        currentOffset += (targetOffset - currentOffset) * factor;
      }

      if (Math.abs(targetOffset - currentOffset) < 0.2) {
        currentOffset = targetOffset;
        applyVisuals(currentOffset);
        rafId = 0;
        lastTime = 0;
        return;
      }

      applyVisuals(currentOffset);
      rafId = window.requestAnimationFrame(step);
    };

    const scheduleStep = () => {
      if (!rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(step);
      }
    };

    const handleScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastY;
      lastY = currentY;

      if (searchFocusedRef.current) {
        targetOffset = 0;
      } else if (currentY <= rowHeight) {
        // Lock 1:1 near the top so returning to top always docks seamlessly at y=0
        targetOffset = currentY;
      } else {
        targetOffset = Math.min(rowHeight, Math.max(0, targetOffset + delta));
      }

      scheduleStep();
    };

    const handleResize = () => {
      rowHeight = Math.max(1, row.offsetHeight || 61);
      targetOffset = Math.min(rowHeight, targetOffset);
      currentOffset = Math.min(rowHeight, currentOffset);
      applyVisuals(currentOffset);
    };

    revealSearchFnRef.current = () => {
      targetOffset = 0;
      scheduleStep();
    };

    applyVisuals(currentOffset);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      revealSearchFnRef.current = null;
    };
  }, [showSearchRow]);

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);

  const getCartLinesForItem = (menuItemId: string) =>
    cart.filter((line) => line.menuItemId === menuItemId);

  const getItemCartQty = (menuItemId: string) =>
    getCartLinesForItem(menuItemId).reduce((sum, line) => sum + line.quantity, 0);

  const handleQuickAdd = (item: MenuItem) => {
    if (!item.available) return;
    addToCart(buildDefaultCartItem(item, language, 1));
  };

  const handleQuickIncrement = (item: MenuItem) => {
    if (!item.available) return;
    const lines = getCartLinesForItem(item.id);
    if (lines.length > 0) {
      updateCartQty(lines[lines.length - 1].cartItemId, 1);
    } else {
      addToCart(buildDefaultCartItem(item, language, 1));
    }
  };

  const handleQuickDecrement = (item: MenuItem) => {
    const lines = getCartLinesForItem(item.id);
    if (lines.length > 0) {
      updateCartQty(lines[lines.length - 1].cartItemId, -1);
    }
  };

  const openCartDrawer = (step: 'cart' | 'checkout' = 'cart') => {
    setCartInitialStep(step);
    setCartOpen(true);
  };

  const handleDirectOrder = (item: MenuItem) => {
    if (!item.available) return;
    if (getItemCartQty(item.id) === 0) {
      addToCart(buildDefaultCartItem(item, language, 1));
    }
    openCartDrawer('checkout');
  };

  const renderDishActions = (item: MenuItem) => {
    const qtyInCart = getItemCartQty(item.id);
    const hasCustomizations = item.customizationGroups.length > 0;

    return (
      <div className="mt-4 pt-3.5 border-t border-[#F2F0EC] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono tabular-nums text-base sm:text-lg font-bold text-[#1C1917]">
            {formatMoney(item.basePrice, settings.currencySymbol)}
          </span>
          {hasCustomizations && item.available && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveDish(item);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#78716C] hover:text-[#C2410C] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>{t('customizable')}</span>
            </button>
          )}
        </div>

        {item.available ? (
          <div className="grid grid-cols-2 gap-2" onClick={(e) => e.stopPropagation()}>
            {qtyInCart > 0 ? (
              <div className="h-10 rounded-xl bg-[#C2410C] text-white flex items-center justify-between px-1 shadow-sm">
                <button
                  type="button"
                  onClick={() => handleQuickDecrement(item)}
                  aria-label={`Remove one ${item.name}`}
                  className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono tabular-nums text-sm font-bold">{qtyInCart}</span>
                <button
                  type="button"
                  onClick={() => handleQuickIncrement(item)}
                  aria-label={`Add one more ${item.name}`}
                  className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleQuickAdd(item)}
                className="h-10 rounded-xl border-[1.5px] border-[#C2410C] bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#C2410C] text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('addShort')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleDirectOrder(item)}
              className="h-10 rounded-xl bg-[#1C1917] hover:bg-[#C2410C] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{t('orderNow')}</span>
            </button>
          </div>
        ) : (
          <div className="h-10 rounded-xl bg-[#F2F0EC] text-[#78716C] text-xs font-semibold flex items-center justify-center">
            {t('unavailable')}
          </div>
        )}
      </div>
    );
  };

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories],
  );

  const activeItems = useMemo(
    () => menuItems.filter((m) => !m.archived).sort((a, b) => a.sortOrder - b.sortOrder),
    [menuItems],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeItems.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.ingredients.some((ing) => ing.toLowerCase().includes(q)) ||
        (item.nameBn || '').toLowerCase().includes(q)
      );
    });
  }, [activeItems, selectedCategory, searchQuery]);

  const featuredItems = useMemo(
    () => activeItems.filter((m) => m.featured && m.available).slice(0, 3),
    [activeItems],
  );

  const activeCoupons = useMemo(() => coupons.filter((c) => c.active).slice(0, 3), [coupons]);

  const getCategoryName = (categoryId: string) => {
    const cat = categories.find((c) => c.id === categoryId);
    if (!cat) return '';
    return language === 'bn' && cat.nameBn ? cat.nameBn : cat.name;
  };

  const navigateCustomer = (target: CustomerRoute) => {
    if ((target === 'orders' || target === 'account') && !firebaseUser) {
      openAuthModal('Sign in or create an account to view your orders and profile.');
      return;
    }
    setRoute(target);
  };

  // Never leave a signed-out user stranded on an empty Account/Orders screen after logout.
  useEffect(() => {
    if (!firebaseUser && (route === 'orders' || route === 'account')) {
      setRoute('home');
    }
  }, [firebaseUser, route]);

  const scrollToMenu = () => {
    document.getElementById('menu-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] flex flex-col">
      {/* Animated Header with Warm Spice Gradient Background & Floating Glow Orbs */}
      <header className="sticky top-0 z-30">
        {/* Sticky Main Navigation Bar (always visible) */}
        <div
          className={`relative z-20 ruchira-header-bg border-b overflow-hidden ${
            showSearchRow ? 'border-[#E5C9AC]/50' : 'border-[#E5C9AC]/80 shadow-sm'
          }`}
        >
          {/* Progressively fades in as the search bar glides away */}
          {showSearchRow && (
            <div
              ref={navShadowOverlayRef}
              aria-hidden="true"
              style={{ opacity: 0 }}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-[#E5C9AC]/90 shadow-[0_2px_8px_rgba(28,25,23,0.12)]"
            />
          )}

          {/* Soft drifting background glow orbs */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div className="ruchira-orb-a absolute -top-10 left-[8%] w-44 h-44 rounded-full bg-[#FB923C]/22 blur-2xl" />
            <div className="ruchira-orb-b absolute -bottom-12 right-[12%] w-48 h-48 rounded-full bg-[#22C55E]/18 blur-2xl" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 md:px-8 h-14 md:h-16 flex items-center justify-between gap-2.5 md:gap-6">
          {/* Zone 1: Ruchira Logo + Wordmark + Inline Mini-Cartoon Animation */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 md:flex-initial">
            <button
              type="button"
              onClick={() => setRoute('home')}
              className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RuchiraLogo className="w-8 h-8" />
              <span>{settings.brandName}</span>
            </button>
            <RuchiraMascotStory className="flex-1" />
          </div>

          {/* Zone 2: 4 concise single-line nav links (desktop) */}
          <nav className="hidden md:flex items-center md:gap-5 lg:gap-7 text-sm font-medium text-[#57534E]">
            <button
              type="button"
              onClick={() => setRoute('home')}
              className={`hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route === 'home' ? 'text-[#1C1917] underline underline-offset-8 decoration-[#C2410C]' : ''
              }`}
            >
              {t('navMenu')}
            </button>
            <button
              type="button"
              onClick={() => setRoute('plans')}
              className={`hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route === 'plans' ? 'text-[#1C1917] underline underline-offset-8 decoration-[#C2410C]' : ''
              }`}
            >
              {t('navPlans')}
            </button>
            <button
              type="button"
              onClick={() => navigateCustomer('orders')}
              className={`hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route === 'orders' ? 'text-[#1C1917] underline underline-offset-8 decoration-[#C2410C]' : ''
              }`}
            >
              {t('navOrders')}
            </button>
            <button
              type="button"
              onClick={() => navigateCustomer('account')}
              className={`hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route === 'account' ? 'text-[#1C1917] underline underline-offset-8 decoration-[#C2410C]' : ''
              }`}
            >
              {firebaseUser ? t('navAccount') : t('navSignIn')}
            </button>
          </nav>

          {/* Zone 3: Cart Popup Trigger Button */}
          <button
            key={cartCount}
            type="button"
            onClick={() => openCartDrawer('cart')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              cartCount > 0 ? 'ruchira-cart-pop' : ''
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{t('navCart')}</span>
            {cartCount > 0 && (
              <span className="font-mono tabular-nums pl-1.5 border-l border-white/30">
                {cartCount}
              </span>
            )}
          </button>
          </div>
        </div>

        {/* Smooth Scroll-Linked Search Bar blended seamlessly into the animated header */}
        {showSearchRow && (
          <div
            ref={searchRowRef}
            className="absolute inset-x-0 top-full z-10 ruchira-header-bg border-b border-[#E5C9AC]/80 shadow-sm will-change-[transform,opacity]"
          >
            <div className="max-w-7xl mx-auto px-4 md:px-8 py-2.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setRoute('home');
                  window.setTimeout(() => scrollToMenu(), 40);
                }}
                className="relative flex items-center"
              >
                <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onFocus={() => {
                    searchFocusedRef.current = true;
                    revealSearchFnRef.current?.();
                  }}
                  onBlur={() => {
                    searchFocusedRef.current = false;
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (route !== 'home') setRoute('home');
                  }}
                  placeholder={t('searchPlaceholder')}
                  aria-label="Search menu"
                  className="w-full h-10 pl-10 pr-10 rounded-xl border border-[#D6D3CD] bg-white text-sm text-[#1C1917] placeholder:text-[#78716C] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                />
                {searchQuery && (
                  <button
                    ref={searchClearBtnRef}
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="w-7 h-7 rounded-full hover:bg-[#F2F0EC] text-[#78716C] hover:text-[#1C1917] flex items-center justify-center absolute right-2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>
            </div>
          </div>
        )}
      </header>

      {/* Static flow spacer preserving initial search bar height & preventing layout jumps */}
      {showSearchRow && <div className="h-[61px] shrink-0" aria-hidden="true" />}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 pt-4 md:pt-6 pb-24 md:pb-16">
        {route === 'home' && (
          <div className="space-y-10">
            {/* Full-Width Hero & Offers Slider */}
            {!searchQuery.trim() && (
              <div className="space-y-4">
                <HeroOffersCarousel
                  settings={settings}
                  coupons={activeCoupons}
                  t={t}
                  onExploreMenu={scrollToMenu}
                  onOpenPlans={() => setRoute('plans')}
                  onCopyCoupon={(code) => showToast(`Copied ${code}`)}
                />

                {/* Quiet Utility Row (no language banner on Home) */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[#57534E]">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>{settings.openingHours}</span>
                    <span aria-hidden="true" className="text-[#D6D3CD]">·</span>
                    <button
                      type="button"
                      onClick={() => setRoute('plans')}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917] hover:text-[#C2410C] transition-colors cursor-pointer"
                    >
                      <CalendarCheck className="w-3.5 h-3.5" />
                      Save up to 16% with Meal Plans
                    </button>
                    {onReplayIntro && (
                      <>
                        <span aria-hidden="true" className="text-[#D6D3CD]">·</span>
                        <button
                          type="button"
                          onClick={onReplayIntro}
                          className="inline-flex items-center gap-1 font-medium text-[#78716C] hover:text-[#C2410C] transition-colors cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          Replay 3D Intro
                        </button>
                      </>
                    )}
                  </div>
                  <PWAInstallButton variant="compact" />
                </div>
              </div>
            )}

            {/* Category Filter Bar right after the Home Ad / Hero & Offers Slider */}
            <div id="menu-catalog" className="scroll-mt-32">
              <CategoryFilterBar
                selectedId={selectedCategory}
                onSelect={setSelectedCategory}
                options={[
                  { id: 'all', label: t('allCategories'), count: activeItems.length },
                  ...activeCategories.map((cat) => ({
                    id: cat.id,
                    label: language === 'bn' && cat.nameBn ? cat.nameBn : cat.name,
                    count: activeItems.filter((item) => item.categoryId === cat.id).length,
                  })),
                ]}
              />
            </div>

            {/* Featured Dishes Strip */}
            {settings.showPopularSection && featuredItems.length > 0 && !searchQuery && selectedCategory === 'all' && (
              <section className="space-y-5">
                <div className="flex items-end justify-between gap-4">
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1C1917]">
                    {t('featuredHeading')}
                  </h2>
                  <span className="text-xs text-[#78716C]">Fresh to order · Tap to customize</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {featuredItems.map((item) => {
                    const title = language === 'bn' && item.nameBn ? item.nameBn : item.name;
                    const isFav = favourites.includes(item.id);
                    return (
                      <article
                        key={item.id}
                        className="group bg-white border border-[#E7E5E0] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <div className="relative cursor-pointer" onClick={() => setActiveDish(item)}>
                          <DishVisual
                            name={title}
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
                            aria-label={isFav ? 'Remove favourite' : 'Save favourite'}
                            className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-[#E7E5E0] shadow-sm flex items-center justify-center transition-colors cursor-pointer ${
                              isFav ? 'text-[#C2410C]' : 'text-[#57534E] hover:text-[#1C1917]'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        <div
                          className="p-5 flex-1 flex flex-col justify-between cursor-pointer"
                          onClick={() => setActiveDish(item)}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs text-[#78716C]">
                              <span>{getCategoryName(item.categoryId)}</span>
                              <span className="font-mono tabular-nums">
                                {item.prepTimeMinutes} {t('prepMin')}
                              </span>
                            </div>
                            <h3 className="mt-1.5 font-display text-lg font-semibold text-[#1C1917] leading-snug">
                              {title}
                            </h3>
                            <p className="mt-1 text-xs text-[#57534E] line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                          {renderDishActions(item)}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Catalog Grid */}
            <section className="space-y-6">

              {/* Catalog Grid */}
              {filteredItems.length === 0 ? (
                <div className="bg-white border border-[#E7E5E0] rounded-2xl p-12 text-center">
                  <UtensilsCrossed className="w-8 h-8 mx-auto text-[#A8A29E]" />
                  <h3 className="mt-3 font-display text-lg font-semibold">No matching dishes found</h3>
                  <p className="mt-1 text-sm text-[#57534E]">Try clearing your search or choosing another category.</p>
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}
                    className="mt-4 px-4 py-2 rounded-lg bg-[#1C1917] text-white text-xs font-semibold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredItems.map((item) => {
                    const title = language === 'bn' && item.nameBn ? item.nameBn : item.name;
                    const isFav = favourites.includes(item.id);
                    return (
                      <article
                        key={item.id}
                        className={`group bg-white border border-[#E7E5E0] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 ${
                          item.available ? 'hover:-translate-y-0.5' : 'opacity-75'
                        }`}
                      >
                        <div className="relative cursor-pointer" onClick={() => setActiveDish(item)}>
                          <DishVisual
                            name={title}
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
                            aria-label={isFav ? 'Remove favourite' : 'Save favourite'}
                            className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-[#E7E5E0] flex items-center justify-center transition-colors cursor-pointer ${
                              isFav ? 'text-[#C2410C]' : 'text-[#57534E] hover:text-[#1C1917]'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        <div
                          className="p-5 flex-1 flex flex-col justify-between cursor-pointer"
                          onClick={() => setActiveDish(item)}
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#78716C]">
                              <span className="uppercase tracking-wide font-medium">{getCategoryName(item.categoryId)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Clock className="w-3 h-3" />
                                {item.prepTimeMinutes}m
                              </span>
                              {item.nutrition && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{item.nutrition.protein}g protein</span>
                                </>
                              )}
                            </div>

                            <h3 className="mt-1.5 font-display text-lg font-semibold text-[#1C1917] leading-snug">
                              {title}
                            </h3>
                            <p className="mt-1 text-xs text-[#57534E] line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>
                            {item.allergens.length > 0 && (
                              <p className="mt-2 text-[11px] text-[#78716C]">
                                Contains: {item.allergens.join(', ')}
                              </p>
                            )}
                          </div>

                          {renderDishActions(item)}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {route === 'plans' && <MealPlansView />}
        {route === 'orders' && firebaseUser && (
          <CustomerAccountView
            key="orders"
            onSelectDish={setActiveDish}
            onQuickOrder={handleDirectOrder}
            defaultTab="orders"
            onSignedOut={() => {
              setRoute('home');
              openAuthModal('You have been signed out. Sign in again anytime.');
            }}
          />
        )}
        {route === 'account' && firebaseUser && (
          <CustomerAccountView
            key="account"
            onSelectDish={setActiveDish}
            onQuickOrder={handleDirectOrder}
            defaultTab="profile"
            onSignedOut={() => {
              setRoute('home');
              openAuthModal('You have been signed out. Sign in again anytime.');
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Navigation (h-16, Thumb Zone Ergonomics) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E7E5E0] pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {[
            { id: 'home', label: t('navMenu'), Icon: Home },
            { id: 'plans', label: t('navPlans'), Icon: CalendarCheck },
            { id: 'orders', label: t('navOrders'), Icon: Clock },
            { id: 'account', label: firebaseUser ? t('navAccount') : t('navSignIn'), Icon: User },
          ].map(({ id, label, Icon }) => {
            const active = route === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateCustomer(id as CustomerRoute)}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#C2410C]' : 'text-[#57534E]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Drawers (Cart opens strictly as a popup drawer from the header) */}
      {activeDish && (
        <ItemCustomizerModal
          item={activeDish}
          onClose={() => setActiveDish(null)}
          onOrderNow={() => openCartDrawer('checkout')}
        />
      )}
      <CartCheckoutDrawer
        open={cartOpen}
        initialStep={cartInitialStep}
        onClose={() => {
          setCartOpen(false);
          setCartInitialStep('cart');
        }}
        onOrderConfirmed={() => setRoute('orders')}
      />
    </div>
  );
};
