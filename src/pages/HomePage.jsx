import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Zap, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { cachedGet, getCachedSnapshot, resolveImageUrl, setPageSEO, setStructuredData } from '../api/client';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import ExchangePolicyNotice from '../components/ExchangePolicyNotice';
import { useToast } from '../context/ToastContext';

const NEW_ARRIVALS_URL = '/products?isNewArrival=true&limit=8';
const BEST_SELLERS_URL = '/products?isBestSeller=true&limit=8';

export default function HomePage() {
  const { settings, categories, banners, offers } = useStore();
  const { showToast } = useToast();
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const touchStartX = useRef(null);
  const [newArrivals, setNewArrivals] = useState(
    () => getCachedSnapshot(NEW_ARRIVALS_URL)?.products || []
  );
  const [bestSellers, setBestSellers] = useState(
    () => getCachedSnapshot(BEST_SELLERS_URL)?.products || []
  );
  const [loadingProducts, setLoadingProducts] = useState(
    () => !getCachedSnapshot(NEW_ARRIVALS_URL) && !getCachedSnapshot(BEST_SELLERS_URL)
  );

  const heroBanners = useMemo(
    () => banners.filter((b) => b.placement === 'hero' && b.isActive),
    [banners]
  );
  const midBanners = useMemo(
    () => banners.filter((b) => b.placement === 'mid_banner' && b.isActive),
    [banners]
  );
  const homeCategories = useMemo(
    () => categories.filter((c) => c.isActive && c.status !== 'hidden' && c.showOnHome),
    [categories]
  );
  const topHomeCategories = useMemo(
    () => homeCategories.filter((c) => !c.parentCategory),
    [homeCategories]
  );
  const subCategories = useMemo(
    () => homeCategories.filter((c) => Boolean(c.parentCategory)),
    [homeCategories]
  );
  const sections = settings?.homepageSections || {};

  useEffect(() => {
    setPageSEO(
      settings?.seoDefaults?.title || 'REDVEIN | Unisex Streetwear, Oversized Tees & Utility Apparel',
      settings?.seoDefaults?.description,
      { canonicalPath: '/', image: '/hero/hero-unisex-1.jpg' }
    );

    const origin = window.location.origin;
    setStructuredData('organization', {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: settings?.storeName || 'REDVEIN',
      url: origin,
      logo: `${origin}/favicon.svg`,
      sameAs: [
        settings?.contactInfo?.instagram,
        settings?.contactInfo?.facebook,
        settings?.contactInfo?.youtube,
        settings?.contactInfo?.whatsapp,
      ].filter(Boolean),
    });

    setStructuredData('website', {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: settings?.storeName || 'REDVEIN',
      url: origin,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${origin}/shop?search={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    });

    return () => {
      setStructuredData('organization', null);
      setStructuredData('website', null);
    };
  }, [settings]);

  useEffect(() => {
    if (heroBanners.length <= 1 || heroPaused) return;
    const t = setInterval(() => {
      setHeroIdx((i) => (i + 1) % heroBanners.length);
    }, 6000);
    return () => clearInterval(t);
  }, [heroBanners.length, heroPaused]);

  useEffect(() => {
    let active = true;
    const fetchHomeProducts = async () => {
      try {
        const [newRes, bestRes] = await Promise.all([
          cachedGet(NEW_ARRIVALS_URL, { ttlMs: 45000 }),
          cachedGet(BEST_SELLERS_URL, { ttlMs: 45000 }),
        ]);
        if (!active) return;
        setNewArrivals(newRes.products || []);
        setBestSellers(bestRes.products || []);
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoadingProducts(false);
      }
    };
    fetchHomeProducts();
    return () => {
      active = false;
    };
  }, []);

  const currentHero = heroBanners[heroIdx] || heroBanners[0];
  const marqueeList = useMemo(
    () =>
      settings?.marqueeItems?.length
        ? settings.marqueeItems
        : ['DROP 04 // HEAVYWEIGHT 240GSM TEES', 'ENGINEERED IN INDIA', 'NO RETURNS – ONLY EXCHANGE'],
    [settings]
  );

  return (
    <div className="min-h-screen w-full">
      {/* 1. HERO SECTION */}
      {sections.showHero !== false && currentHero ? (
        <section
          aria-label="Featured REDVEIN Unisex Campaigns"
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null || heroBanners.length <= 1) return;
            const diff = e.changedTouches[0]?.clientX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(diff) < 40) return;
            setHeroIdx((i) =>
              diff > 0
                ? (i - 1 + heroBanners.length) % heroBanners.length
                : (i + 1) % heroBanners.length
            );
          }}
          className="relative w-full h-[76vh] sm:h-[80vh] lg:h-[84vh] min-h-[520px] max-h-[860px] bg-[#0D0D0D] overflow-hidden border-b border-black/20 select-none"
        >
          {/* Crossfading Layered Campaign Slides */}
          {heroBanners.map((banner, idx) => {
            const isActive = idx === heroIdx;
            return (
              <picture
                key={banner._id}
                aria-hidden={!isActive}
                className={`block absolute inset-0 w-full h-full transition-opacity duration-1000 ease-out ${
                  isActive ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none z-0'
                }`}
              >
                <source
                  media="(min-width: 768px)"
                  srcSet={resolveImageUrl(banner.imageDesktop)}
                />
                <img
                  src={resolveImageUrl(banner.imageMobile || banner.imageDesktop)}
                  alt={`${banner.title} — REDVEIN Unisex Streetwear for Men & Women`}
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className={`w-full h-full object-cover object-[66%_16%] sm:object-[64%_18%] lg:object-center opacity-90 ${
                    isActive ? 'animate-hero-kenburns' : ''
                  }`}
                />
              </picture>
            );
          })}

          {/* Editorial Gradients + Subtle Crimson Accent Aura */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/90 via-[#0A0A0A]/45 to-transparent z-[1]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-[#0A0A0A]/25 to-black/30 z-[1]" />
          <div
            aria-hidden="true"
            className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#8B0E18]/25 blur-3xl pointer-events-none z-[1]"
          />

          {/* Top Bar: Unisex Edition Tag & Slide Fraction */}
          <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-between pt-5 sm:pt-7 pb-8 sm:pb-12 lg:pb-14">
            <div className="flex items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2 bg-black/50 backdrop-blur-md border border-white/15 px-3 py-1.5 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.18em] text-[#F5EDE3]">
                <span className="w-2 h-2 rounded-full bg-[#8B0E18] ring-2 ring-[#8B0E18]/40" />
                <span>Unisex Edit // Men &amp; Women</span>
              </div>

              {heroBanners.length > 1 && (
                <div className="hidden sm:flex items-center gap-2 bg-black/45 backdrop-blur-md border border-white/15 px-3 py-1.5 text-[11px] font-mono text-white/85 tabular-nums">
                  <span className="font-bold text-white">
                    {String(heroIdx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-white/40">/</span>
                  <span className="text-white/60">
                    {String(heroBanners.length).padStart(2, '0')}
                  </span>
                </div>
              )}
            </div>

            {/* Bottom Content & Slide Controls */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div key={currentHero._id} className="max-w-3xl">
                {currentHero.badgeText && (
                  <span className="hero-stagger-1 inline-flex items-center gap-2 bg-[#F5EDE3] text-[#0E0E0E] border-l-4 border-[#8B0E18] font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] px-3 py-1 mb-3.5 sm:mb-4 shadow-sm">
                    {currentHero.badgeText}
                  </span>
                )}

                <h1 className="hero-stagger-2 font-display text-3xl sm:text-5xl lg:text-[4rem] xl:text-7xl font-black text-[#F5EDE3] uppercase tracking-[-0.03em] leading-[0.94] drop-shadow-sm">
                  {currentHero.title}
                </h1>

                {currentHero.subtitle && (
                  <p className="hero-stagger-3 text-xs sm:text-sm lg:text-base text-white/85 max-w-xl mt-3.5 sm:mt-4 leading-relaxed font-normal">
                    {currentHero.subtitle}
                  </p>
                )}

                <div className="hero-stagger-4 mt-5 sm:mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    to={currentHero.ctaLink || '/shop'}
                    className="group inline-flex items-center gap-2.5 bg-[#F5EDE3] text-[#0E0E0E] px-6 sm:px-8 py-3.5 text-xs font-mono font-bold uppercase tracking-[0.16em] hover:bg-[#8B0E18] hover:text-white transition-all duration-300 shadow-lg"
                  >
                    <span>{currentHero.ctaText || 'SHOP THE DROP'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                  <Link
                    to="/new-arrivals"
                    className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/40 text-white px-5 sm:px-7 py-3.5 text-xs font-mono font-semibold uppercase tracking-[0.16em] hover:bg-white hover:text-[#0E0E0E] transition-all duration-300"
                  >
                    VIEW ALL DROPS
                  </Link>
                </div>

                <p className="hidden sm:flex items-center gap-2.5 text-[10px] font-mono uppercase tracking-[0.2em] text-white/55 mt-6">
                  <span>240–420 GSM Cotton</span>
                  <span aria-hidden="true">•</span>
                  <span>Unisex Fits</span>
                  <span aria-hidden="true">•</span>
                  <span>24-Hr Express Dispatch</span>
                </p>
              </div>

              {/* Navigation Arrows & Animated Progress Indicators */}
              {heroBanners.length > 1 && (
                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="flex items-center gap-2">
                    {heroBanners.map((b, i) => {
                      const active = i === heroIdx;
                      return (
                        <button
                          key={b._id}
                          type="button"
                          onClick={() => setHeroIdx(i)}
                          aria-label={`Go to slide ${i + 1}: ${b.title}`}
                          className={`relative h-1.5 overflow-hidden transition-all duration-300 cursor-pointer ${
                            active ? 'w-10 bg-white/30' : 'w-3.5 bg-white/35 hover:bg-white/60'
                          }`}
                        >
                          {active && !heroPaused && (
                            <span
                              key={`prog-${heroIdx}`}
                              className="block absolute inset-0 bg-[#F5EDE3] animate-hero-progress"
                            />
                          )}
                          {active && heroPaused && <span className="block absolute inset-0 bg-[#F5EDE3]" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="hidden sm:flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIdx((i) => (i - 1 + heroBanners.length) % heroBanners.length)
                      }
                      className="w-10 h-10 flex items-center justify-center bg-black/50 backdrop-blur-md text-white border border-white/25 hover:bg-[#F5EDE3] hover:text-[#0E0E0E] transition-colors cursor-pointer"
                      aria-label="Previous hero slide"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroIdx((i) => (i + 1) % heroBanners.length)}
                      className="w-10 h-10 flex items-center justify-center bg-black/50 backdrop-blur-md text-white border border-white/25 hover:bg-[#F5EDE3] hover:text-[#0E0E0E] transition-colors cursor-pointer"
                      aria-label="Next hero slide"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <h1 className="sr-only">REDVEIN Unisex Streetwear &amp; Utility Apparel</h1>
      )}

      {/* 2. MINIMAL MARQUEE TICKER */}
      <div className="w-full bg-[#EDE2D4] text-[#0E0E0E] border-b border-black/10 py-2.5 overflow-hidden">
        <div className="animate-marquee flex items-center gap-10 text-[11px] font-mono font-semibold uppercase tracking-widest">
          {[...marqueeList, ...marqueeList, ...marqueeList, ...marqueeList].map((item, idx) => (
            <span key={idx} className="flex items-center gap-3 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0E0E0E] shrink-0" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* 3. CATEGORIES GRID */}
      {sections.showCategories !== false && topHomeCategories.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
          <div>
            <div className="flex items-end justify-between gap-4 mb-6 sm:mb-7">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">
                  CURATED SILHOUETTES
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
                  Shop By Category
                </h2>
              </div>
              <Link
                to="/shop"
                className="text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1 hover:underline shrink-0"
              >
                All Collections <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
              {topHomeCategories.map((cat) => {
                const isSoon = cat.status === 'coming_soon';
                return (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    className="group relative aspect-[3/4] overflow-hidden border border-black/15 bg-neutral-200"
                  >
                    <img
                      src={resolveImageUrl(cat.image)}
                      alt={`${cat.name} Unisex Streetwear Collection`}
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-full object-cover transition-transform duration-500 ${
                        isSoon ? 'grayscale-[25%] group-hover:scale-105' : 'group-hover:scale-105'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                    {isSoon && (
                      <span className="absolute top-2.5 left-2.5 bg-[#8B0E18] text-[#F5EDE3] border border-[#8B0E18]/50 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 shadow-md">
                        Coming Soon
                      </span>
                    )}

                    <div className="absolute bottom-0 inset-x-0 p-3 sm:p-4 flex items-end justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-xs sm:text-sm lg:text-base uppercase tracking-tight truncate">
                          {cat.name}
                        </h3>
                        {isSoon && (
                          <p className="text-[10px] text-[#E04B56] font-medium uppercase tracking-wider mt-0.5">
                            Upcoming Drop
                          </p>
                        )}
                      </div>
                      <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform shrink-0" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Dynamic Sub-Collections (e.g. Track Pants, Cargo Pants, Baggy Jeans, etc.) */}
          {subCategories.length > 0 && (
            <div className="pt-2 border-t border-black/10">
              <div className="flex items-end justify-between gap-4 mb-4 sm:mb-5">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-widest text-black/50">
                    FIT &amp; SILHOUETTE EDIT
                  </p>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-tight">
                    Specialized Fits &amp; Styles
                  </h3>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
                {subCategories.map((sub) => {
                  const isSoon = sub.status === 'coming_soon';
                  return (
                    <Link
                      key={sub._id}
                      to={`/category/${sub.slug}`}
                      className="group bg-white border border-black/10 hover:border-[#0E0E0E] p-2.5 flex items-center gap-3 transition-all"
                    >
                      <div className="w-12 h-14 bg-[#F5EDE3] overflow-hidden shrink-0">
                        <img
                          src={resolveImageUrl(sub.image)}
                          alt={sub.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[9px] uppercase tracking-wider text-[#5C5753] truncate">
                          {sub.parentCategory?.name || 'Collection'}
                        </p>
                        <p className="font-display font-bold text-xs uppercase text-[#0E0E0E] truncate">
                          {sub.name}
                        </p>
                        {isSoon ? (
                          <span className="inline-block mt-0.5 text-[9px] font-bold uppercase text-[#8B0E18]">
                            Coming Soon
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] text-[#5C5753] group-hover:text-[#0E0E0E]">
                            Explore <ArrowRight className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 4. NEW ARRIVALS */}
      {sections.showNewArrivals !== false && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex items-end justify-between gap-4 mb-6 sm:mb-7 border-b border-black/15 pb-4">
            <div>
              <span className="inline-block bg-[#0E0E0E] text-white text-[10px] font-mono px-2.5 py-0.5 uppercase tracking-widest mb-1.5">
                JUST DROPPED
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold uppercase tracking-tight">
                New Arrivals
              </h2>
            </div>
            <Link
              to="/new-arrivals"
              className="border border-black/25 bg-white px-3.5 sm:px-4 py-2 text-xs font-mono font-semibold uppercase tracking-wider hover:bg-[#0E0E0E] hover:text-white transition-colors shrink-0"
            >
              View All
            </Link>
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="aspect-[3/4] bg-neutral-200 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {newArrivals.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. ACTIVE OFFERS */}
      {sections.showOffers !== false && offers.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {offers.slice(0, 2).map((off) => (
              <div
                key={off._id}
                className="relative overflow-hidden border border-black/20 bg-[#0E0E0E] text-white p-6 sm:p-9 flex flex-col justify-between min-h-[240px]"
              >
                {off.bannerImage && (
                  <img
                    src={resolveImageUrl(off.bannerImage)}
                    alt={off.title}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover opacity-30"
                  />
                )}
                <div className="relative z-10">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="bg-[#F5EDE3] text-[#0E0E0E] text-[10px] font-mono font-bold px-2.5 py-0.5 uppercase">
                      {off.badge || 'OFFER'}
                    </span>
                    {off.discountLabel && (
                      <span className="border border-white/50 text-white text-[10px] font-mono px-2.5 py-0.5 uppercase">
                        {off.discountLabel}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-extrabold uppercase">
                    {off.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/85 mt-2 max-w-md leading-relaxed">
                    {off.subtitle}
                  </p>
                </div>

                <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    to={off.linkUrl || '/shop'}
                    className="bg-white text-[#0E0E0E] px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-wider hover:bg-[#EDE2D4] transition-colors"
                  >
                    Shop Offer
                  </Link>
                  {off.couponCode && (
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(off.couponCode);
                        showToast(`Coupon ${off.couponCode} copied!`);
                      }}
                      className="border border-dashed border-white/60 text-white px-4 py-2 text-xs font-mono uppercase hover:bg-white/10"
                    >
                      Code: {off.couponCode} (Copy)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. BEST SELLERS */}
      {sections.showBestSellers !== false && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex items-end justify-between gap-4 mb-6 sm:mb-7 border-b border-black/15 pb-4">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">
                COMMUNITY FAVORITES
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold uppercase tracking-tight">
                Best Sellers
              </h2>
            </div>
            <Link
              to="/best-sellers"
              className="border border-black/25 bg-white px-3.5 sm:px-4 py-2 text-xs font-mono font-semibold uppercase tracking-wider hover:bg-[#0E0E0E] hover:text-white transition-colors shrink-0"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {bestSellers.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 7. MID PROMO BANNER */}
      {midBanners[0] && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="relative min-h-[280px] sm:h-96 bg-[#0E0E0E] border border-black/15 overflow-hidden flex items-center">
            <img
              src={resolveImageUrl(midBanners[0].imageDesktop)}
              alt={midBanners[0].title}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div className="relative z-10 p-6 sm:p-12 lg:p-14 max-w-2xl text-white">
              {midBanners[0].badgeText && (
                <span className="bg-white text-[#0E0E0E] text-[10px] font-mono font-bold px-2.5 py-1 uppercase tracking-widest">
                  {midBanners[0].badgeText}
                </span>
              )}
              <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold uppercase mt-3 leading-none">
                {midBanners[0].title}
              </h2>
              <p className="text-xs sm:text-sm text-white/85 mt-3 leading-relaxed">
                {midBanners[0].subtitle}
              </p>
              <Link
                to={midBanners[0].ctaLink || '/shop'}
                className="mt-5 sm:mt-6 inline-flex items-center gap-2 bg-[#F5EDE3] text-[#0E0E0E] px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest hover:bg-white transition-colors"
              >
                {midBanners[0].ctaText || 'SHOP NOW'} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 8. EDITORIAL SECTION */}
      {sections.showEditorial !== false && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 border border-black/15 bg-white">
            <div className="aspect-[16/10] lg:aspect-auto bg-neutral-200 overflow-hidden">
              <img
                src={resolveImageUrl(sections.editorialImage || '/hero/hero-unisex-4.jpg')}
                alt={sections.editorialTitle || 'REDVEIN Editorial Lookbook'}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-12 lg:p-14 flex flex-col justify-center">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#8B0E18] font-bold mb-2">
                REDVEIN MANIFESTO
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold uppercase leading-tight">
                {sections.editorialTitle || 'BUILT FOR THE CONCRETE ARCHIVE'}
              </h2>
              <p className="text-sm text-black/75 mt-4 leading-relaxed">
                {sections.editorialSubtitle ||
                  'Cut from custom-milled 240–420 GSM organic cottons, garment-washed for lived-in structure and architectural drape.'}
              </p>
              <div className="mt-6 sm:mt-7 flex flex-wrap gap-3">
                <Link
                  to={sections.editorialCtaLink || '/shop'}
                  className="bg-[#0E0E0E] text-white px-6 py-3.5 text-xs font-mono font-bold uppercase tracking-widest hover:bg-black/85"
                >
                  {sections.editorialCtaText || 'EXPLORE THE ARCHIVE'}
                </Link>
                <Link
                  to="/about"
                  className="border border-black/25 px-6 py-3.5 text-xs font-mono font-semibold uppercase tracking-widest hover:bg-black/5"
                >
                  Our Story
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 9. TRUST PILLARS & EXCHANGE POLICY */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-black/15 bg-white divide-y sm:divide-y-0 sm:divide-x divide-black/10">
          {[
            { icon: Truck, title: '24-HR DISPATCH', desc: 'Free express shipping ₹1,999+' },
            { icon: ShieldCheck, title: 'PREPAID RAZORPAY', desc: 'Encrypted UPI, Cards & Netbanking (No COD)' },
            { icon: RefreshCw, title: 'EXCHANGE ONLY', desc: 'No returns — size exchanges available' },
            { icon: Zap, title: '240–420 GSM', desc: 'Heavyweight custom-milled cotton' },
          ].map((item) => (
            <div key={item.title} className="p-5 sm:p-6 flex items-start gap-3.5">
              <item.icon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 mt-0.5 text-[#0E0E0E]" />
              <div>
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider">{item.title}</h3>
                <p className="text-xs text-black/65 mt-1">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <ExchangePolicyNotice variant="banner" />
      </section>
    </div>
  );
}
