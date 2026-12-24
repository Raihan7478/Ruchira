import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Clock,
  Heart,
  Home,
  Search,
  ShoppingBag,
  Tag,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../i18n/translations.ts';
import type { MenuItem } from '../types/index.ts';
import { DishVisual } from './DishVisual.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';
import { ItemCustomizerModal } from './ItemCustomizerModal.tsx';
import { CartCheckoutDrawer } from './CartCheckoutDrawer.tsx';
import { MealPlansView } from './MealPlansView.tsx';
import { CustomerAccountView } from './CustomerAccountView.tsx';

type CustomerRoute = 'home' | 'plans' | 'orders' | 'account';

export const CustomerHome: React.FC = () => {
  const {
    settings,
    language,
    setLanguage,
    t,
    categories,
    menuItems,
    coupons,
    cart,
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

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);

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

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/92 backdrop-blur-md border-b border-[#E7E5E0]">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="font-display text-lg font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {settings.brandName}
          </button>

          {/* Zone 2: 4 concise single-line nav links (desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]">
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

          {/* Zone 3: 1 primary action (Bag CTA) */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 pt-6 md:pt-8 pb-24 md:pb-16">
        {route === 'home' && (
          <div className="space-y-12">
            {/* Editorial Storefront Hero Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              <div className="lg:col-span-7 relative rounded-2xl overflow-hidden bg-[#1C1917] min-h-[260px] md:min-h-[380px] flex flex-col justify-end">
                <img
                  src="/src/assets/images/hero_cloud_kitchen_1798013795146.jpg"
                  alt={settings.brandName}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                <div className="relative z-10 p-6 md:p-9 max-w-xl">
                  <p className="text-xs font-medium text-white/80">
                    Freshly prepared daily · Made to order
                  </p>
                  <h1 className="mt-2 font-display text-3xl md:text-5xl font-bold text-white leading-[1.08] tracking-tight">
                    {settings.heroTitle}
                  </h1>
                  <p className="mt-2.5 text-sm text-white/85 leading-relaxed max-w-md">
                    {settings.heroSubtitle}
                  </p>
                </div>
              </div>

              {/* Right Column: Offers & Quick Controls */}
              <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-[#E7E5E0] rounded-2xl p-6">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#57534E]">
                    <span>{settings.openingHours}</span>
                    <button
                      type="button"
                      onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
                      className="font-medium underline underline-offset-4 hover:text-[#1C1917] cursor-pointer"
                    >
                      {language === 'en' ? 'বাংলা' : 'English'}
                    </button>
                  </div>

                  {settings.showOffersSection && activeCoupons.length > 0 && (
                    <div className="mt-5">
                      <h2 className="font-display text-lg font-semibold text-[#1C1917] flex items-center gap-2">
                        <Tag className="w-4 h-4 text-[#C2410C]" />
                        {t('offersHeading')}
                      </h2>
                      <div className="mt-3 divide-y divide-[#F2F0EC]">
                        {activeCoupons.map((cpn) => (
                          <div key={cpn.id} className="py-2.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-mono text-xs font-semibold text-[#C2410C]">{cpn.code}</p>
                              <p className="text-xs text-[#57534E] truncate">{cpn.description}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard?.writeText(cpn.code);
                                showToast(`Copied ${cpn.code}`);
                              }}
                              className="px-2.5 py-1 rounded-md border border-[#D6D3CD] text-[11px] font-medium hover:bg-[#F2F0EC] shrink-0 cursor-pointer"
                            >
                              Copy
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-[#E7E5E0] flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setRoute('plans')}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1917] hover:text-[#C2410C] transition-colors cursor-pointer"
                  >
                    <CalendarCheck className="w-4 h-4" />
                    Save up to 16% with Meal Plans
                  </button>
                  <PWAInstallButton variant="compact" />
                </div>
              </div>
            </section>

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
                    return (
                      <article
                        key={item.id}
                        onClick={() => setActiveDish(item)}
                        className="group bg-white border border-[#E7E5E0] rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <DishVisual
                          name={title}
                          imageUrl={item.imageUrl}
                          visualTone={item.visualTone}
                          protein={item.nutrition?.protein}
                          calories={item.nutrition?.calories}
                          className="aspect-[4/3] w-full"
                        />
                        <div className="p-5 flex-1 flex flex-col justify-between">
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
                          <div className="mt-4 pt-3 border-t border-[#F2F0EC] flex items-center justify-between">
                            <span className="font-mono tabular-nums text-base font-semibold text-[#1C1917]">
                              {formatMoney(item.basePrice, settings.currencySymbol)}
                            </span>
                            <span className="text-xs font-semibold text-[#C2410C]">
                              {t('customize')} →
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Search & Category Browser */}
            <section className="space-y-6" id="menu-catalog">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Search input */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('searchPlaceholder')}
                    aria-label="Search menu"
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#D6D3CD] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                  />
                </div>

                {/* Category Filter Tabs */}
                <div className="flex items-center gap-1 p-1 bg-[#F2F0EC] rounded-xl overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'bg-white text-[#1C1917] shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {t('allCategories')}
                  </button>
                  {activeCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-white text-[#1C1917] shadow-sm'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      {language === 'bn' && cat.nameBn ? cat.nameBn : cat.name}
                    </button>
                  ))}
                </div>
              </div>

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

                          <div className="mt-4 pt-3 border-t border-[#F2F0EC] flex items-center justify-between">
                            <span className="font-mono tabular-nums text-base font-semibold text-[#1C1917]">
                              {formatMoney(item.basePrice, settings.currencySymbol)}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveDish(item);
                              }}
                              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                item.available
                                  ? 'bg-[#1C1917] text-white hover:bg-[#C2410C]'
                                  : 'bg-[#F2F0EC] text-[#78716C]'
                              }`}
                            >
                              {item.available ? t('customize') : t('unavailable')}
                            </button>
                          </div>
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
        {route === 'orders' && <CustomerAccountView onSelectDish={setActiveDish} defaultTab="orders" />}
        {route === 'account' && <CustomerAccountView onSelectDish={setActiveDish} defaultTab="profile" />}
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

      {/* Modals & Drawers */}
      {activeDish && (
        <ItemCustomizerModal item={activeDish} onClose={() => setActiveDish(null)} />
      )}
      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onOrderConfirmed={() => setRoute('orders')}
      />
    </div>
  );
};
