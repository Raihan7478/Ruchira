import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Copy, Tag } from 'lucide-react';
import { formatMoney } from '../i18n/translations.ts';
import type { Coupon, StoreSettings } from '../types/index.ts';

const OFFER_IMAGES = [
  '/src/assets/images/dish_protein_bowl_1798013795840.jpg',
  '/src/assets/images/dish_smash_burger_1798013795285.jpg',
  '/src/assets/images/dish_crispy_chicken_1798013796938.jpg',
  '/src/assets/images/dish_salmon_bowl_1798013796796.jpg',
  '/src/assets/images/dish_snacks_drink_1798013796621.jpg',
];

const OFFER_ACCENTS = [
  'from-[#1C1917]/90 via-[#7C2D12]/60 to-transparent',
  'from-[#1C1917]/90 via-[#1C1917]/55 to-transparent',
  'from-[#14532D]/88 via-[#1C1917]/55 to-transparent',
  'from-[#1E293B]/90 via-[#7C2D12]/45 to-transparent',
];

interface HeroOffersCarouselProps {
  settings: StoreSettings;
  coupons: Coupon[];
  t: (key: string) => string;
  onExploreMenu: () => void;
  onOpenPlans: () => void;
  onCopyCoupon: (code: string) => void;
}

export const HeroOffersCarousel: React.FC<HeroOffersCarouselProps> = ({
  settings,
  coupons,
  t,
  onExploreMenu,
  onOpenPlans,
  onCopyCoupon,
}) => {
  const slides = useMemo(() => {
    const heroSlide = { kind: 'hero' as const, id: 'slide-hero' };
    if (!settings.showOffersSection || coupons.length === 0) {
      return [heroSlide];
    }
    return [
      heroSlide,
      ...coupons.map((coupon, idx) => ({
        kind: 'offer' as const,
        id: `slide-${coupon.id}`,
        coupon,
        image: OFFER_IMAGES[idx % OFFER_IMAGES.length],
        scrim: OFFER_ACCENTS[idx % OFFER_ACCENTS.length],
      })),
    ];
  }, [settings.showOffersSection, coupons]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (index >= slides.length) {
      setIndex(0);
    }
  }, [index, slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const goPrev = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % slides.length);

  const handleCopy = (code: string) => {
    void navigator.clipboard?.writeText(code);
    onCopyCoupon(code);
    setCopiedCode(code);
    window.setTimeout(() => {
      setCopiedCode((curr) => (curr === code ? null : curr));
    }, 2000);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || slides.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  return (
    <section
      aria-label="Featured showcase and offers"
      className="relative rounded-3xl overflow-hidden bg-[#1C1917] shadow-sm group"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {slides.map((slide) => {
          if (slide.kind === 'hero') {
            return (
              <div
                key={slide.id}
                className="w-full shrink-0 relative min-h-[340px] sm:min-h-[390px] md:min-h-[430px] flex items-end"
              >
                <img
                  src="/src/assets/images/hero_cloud_kitchen_1798013795146.jpg"
                  alt={settings.brandName}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#1C1917]/88 via-[#1C1917]/52 to-transparent" />
                <div className="relative z-10 w-full p-7 sm:p-10 md:p-14 pb-16 sm:pb-16 max-w-2xl">
                  <p className="text-xs font-medium tracking-wide uppercase text-amber-200/95">
                    Freshly prepared daily · Made to order
                  </p>
                  <h1 className="mt-3 font-display text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-[1.06] tracking-tight">
                    {settings.heroTitle}
                  </h1>
                  <p className="mt-3 text-sm sm:text-base text-white/85 leading-relaxed max-w-lg">
                    {settings.heroSubtitle}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onExploreMenu}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <span>{t('exploreMenu')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onOpenPlans}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/12 hover:bg-white/22 text-white border border-white/25 backdrop-blur-sm text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <span>{t('navPlans')}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          }

          const { coupon, image, scrim } = slide;
          const discountHeadline =
            coupon.discountType === 'percent'
              ? `${coupon.value}% OFF`
              : `${formatMoney(coupon.value, settings.currencySymbol)} OFF`;
          const isCopied = copiedCode === coupon.code;

          return (
            <div
              key={slide.id}
              className="w-full shrink-0 relative min-h-[340px] sm:min-h-[390px] md:min-h-[430px] flex items-end"
            >
              <img
                src={image}
                alt={coupon.description || coupon.code}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className={`absolute inset-0 bg-gradient-to-r ${scrim}`} />
              <div className="relative z-10 w-full p-7 sm:p-10 md:p-14 pb-16 sm:pb-16 max-w-2xl">
                <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-amber-300">
                  <Tag className="w-3.5 h-3.5" />
                  <span>{t('offersHeading')}</span>
                </p>
                <p className="mt-2 font-display text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-none">
                  {discountHeadline}
                </p>
                <p className="mt-3 text-base sm:text-lg font-medium text-white/95 leading-snug max-w-lg">
                  {coupon.description || `Save instantly on your next ${settings.brandName} order.`}
                </p>
                <p className="mt-2 text-xs text-white/80 font-mono tabular-nums">
                  Min order {formatMoney(coupon.minOrder, settings.currencySymbol)}
                  {coupon.validUntil ? ` · Valid until ${coupon.validUntil}` : ''}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center bg-white/14 backdrop-blur-md border border-white/35 rounded-xl overflow-hidden">
                    <span className="px-4 py-2.5 font-mono text-sm font-bold tracking-wider text-white">
                      {coupon.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(coupon.code)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white text-[#1C1917] hover:bg-amber-50 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? t('copied') : t('copyCode')}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onExploreMenu}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>{t('orderNow')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Carousel Arrows */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/35 hover:bg-black/60 text-white backdrop-blur-sm border border-white/20 items-center justify-center transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/35 hover:bg-black/60 text-white backdrop-blur-sm border border-white/20 items-center justify-center transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Bottom Indicators + Slide Counter */}
          <div className="absolute bottom-5 left-7 right-7 sm:left-10 sm:right-10 md:left-14 md:right-14 z-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2" role="tablist" aria-label="Slide selector">
              {slides.map((slide, idx) => {
                const active = idx === index;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={slide.kind === 'hero' ? 'Home hero' : `Offer ${idx}`}
                    onClick={() => setIndex(idx)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      active ? 'w-8 bg-[#EA580C]' : 'w-2 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-mono tabular-nums text-[11px] font-medium text-white/80 bg-black/30 backdrop-blur-sm px-2.5 py-1 rounded-full">
              {index + 1} / {slides.length}
            </span>
          </div>
        </>
      )}
    </section>
  );
};
