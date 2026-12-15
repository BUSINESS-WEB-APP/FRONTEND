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
  const heroTitleParts = useMemo(() => {
    const raw = String(currentHero?.title || '').trim();
    if (!raw.includes('//')) return { kicker: '', headline: raw };
    const [first, ...rest] = raw.split('//');
    return { kicker: first.trim(), headline: rest.join('//').trim() || first.trim() };
  }, [currentHero]);
  const marqueeList = useMemo(
    () =>
      settings?.marqueeItems?.length
        ? settings.marqueeItems
        : ['DROP 04 // HEAVYWEIGHT 240GSM TEES', 'ENGINEERED IN INDIA', 'NO RETURNS – ONLY EXCHANGE'],
    [settings]
  );

  return (
    <div className="min-h-screen w-full">
      {/* 1. HERO SECTION — Concept 4: Modern Streetwear Campaign Mosaic */}
      {sections.showHero !== false && currentHero ? (
        <section
          aria-label="Featured REDVEIN Campaigns"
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
          className="relative w-full bg-[#0E0E0E] text-[#FAFAFA] border-b border-[#3A3A3A]/50 select-none"
        >
          <div className="max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-8 py-3 sm:py-5 lg:py-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
              {/* Left 8 Columns: Main Dynamic Campaign Showcase */}
              <div className="lg:col-span-8 relative overflow-hidden bg-[#141414] border border-white/15 min-h-[390px] sm:min-h-[470px] lg:h-[580px] xl:h-[620px] flex flex-col justify-between">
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
                        className={`w-full h-full object-cover object-[66%_16%] sm:object-[64%_16%] lg:object-[64%_18%] ${
                          isActive ? 'animate-hero-kenburns' : ''
                        }`}
                      />
                    </picture>
                  );
                })}

                {/* Contrast Scrims */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#0E0E0E]/92 via-[#0E0E0E]/50 to-transparent z-[1]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/95 via-[#0E0E0E]/30 to-black/25 z-[1]"
                />

                {/* Top Meta Row inside Main Campaign */}
                <div className="relative z-10 p-4 sm:p-6 lg:p-8 flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2.5">
                    <span className="w-6 h-[2px] bg-[#8B0E18] shrink-0" />
                    <span className="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#FAFAFA]">
                      {currentHero.badgeText || 'Drop 04 • Men & Women'}
                    </span>
                  </div>
                  {heroBanners.length > 1 && (
                    <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.18em] text-[#FAFAFA]/70 bg-black/45 px-2.5 py-1 border border-white/15 tabular-nums">
                      {String(heroIdx + 1).padStart(2, '0')} /{' '}
                      {String(heroBanners.length).padStart(2, '0')}
                    </span>
                  )}
                </div>

                {/* Bottom Content & Slide Controls */}
                <div className="relative z-10 p-4 sm:p-6 lg:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                  <div key={currentHero._id} className="max-w-xl">
                    {heroTitleParts.kicker && (
                      <p className="hero-stagger-1 text-[10px] sm:text-xs font-mono uppercase tracking-[0.24em] text-[#E04B56] font-bold mb-2">
                        {heroTitleParts.kicker}
                      </p>
                    )}

                    <h1 className="hero-stagger-2 font-display text-2xl sm:text-4xl lg:text-[2.75rem] xl:text-5xl font-extrabold text-[#FAFAFA] uppercase tracking-[-0.03em] leading-[0.96]">
                      {heroTitleParts.headline}
                    </h1>

                    {currentHero.subtitle && (
                      <p className="hero-stagger-3 text-xs sm:text-sm text-[#FAFAFA]/80 max-w-md mt-3 leading-relaxed line-clamp-2 sm:line-clamp-none">
                        {currentHero.subtitle}
                      </p>
                    )}

                    <div className="hero-stagger-4 mt-4 sm:mt-6 flex flex-wrap items-center gap-3">
                      <Link
                        to={currentHero.ctaLink || '/shop'}
                        className="group inline-flex items-center gap-2 bg-[#FAFAFA] text-[#0E0E0E] px-5 sm:px-6 py-3 text-[11px] font-mono font-bold uppercase tracking-[0.18em] hover:bg-[#8B0E18] hover:text-[#FAFAFA] transition-colors duration-300"
                      >
                        <span>{currentHero.ctaText || 'Shop Collection'}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                      </Link>
                      <Link
                        to="/new-arrivals"
                        className="inline-flex items-center gap-1.5 border border-white/35 bg-black/40 backdrop-blur-sm text-[#FAFAFA] px-4 sm:px-5 py-3 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] hover:bg-[#FAFAFA] hover:text-[#0E0E0E] transition-colors"
                      >
                        New Drops
                      </Link>
                    </div>
                  </div>

                  {/* Campaign Slide Progress + Arrows */}
                  {heroBanners.length > 1 && (
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0">
                      <div className="flex items-center gap-1.5 w-28 sm:w-32">
                        {heroBanners.map((b, i) => {
                          const active = i === heroIdx;
                          return (
                            <button
                              key={b._id}
                              type="button"
                              onClick={() => setHeroIdx(i)}
                              aria-label={`View slide ${i + 1}: ${b.title}`}
                              className={`relative h-[3px] flex-1 overflow-hidden transition-all cursor-pointer ${
                                active ? 'bg-white/30' : 'bg-white/20 hover:bg-white/40'
                              }`}
                            >
                              {active && !heroPaused && (
                                <span
                                  key={`prog-${heroIdx}`}
                                  className="block absolute inset-0 bg-[#8B0E18] animate-hero-progress"
                                />
                              )}
                              {active && heroPaused && (
                                <span className="block absolute inset-0 bg-[#8B0E18]" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setHeroIdx((i) => (i - 1 + heroBanners.length) % heroBanners.length)
                          }
                          className="w-8 h-8 flex items-center justify-center border border-white/25 bg-black/50 text-[#FAFAFA] hover:border-[#8B0E18] hover:bg-[#8B0E18] transition-colors cursor-pointer"
                          aria-label="Previous hero slide"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setHeroIdx((i) => (i + 1) % heroBanners.length)}
                          className="w-8 h-8 flex items-center justify-center border border-white/25 bg-black/50 text-[#FAFAFA] hover:border-[#8B0E18] hover:bg-[#8B0E18] transition-colors cursor-pointer"
                          aria-label="Next hero slide"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right 4 Columns: Dual Quick-Shop Men & Women Mosaic Tiles */}
              <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-3 sm:gap-4 lg:h-[580px] xl:h-[620px]">
                {[
                  {
                    to: '/men',
                    kicker: 'Men // Archive',
                    title: 'Shop Men',
                    sub: 'Tees, Overshirts & Wide Cargos',
                    img: '/uploads/catalog/hero-minimal-overshirt.jpg',
                    pos: 'object-[70%_14%]',
                  },
                  {
                    to: '/women',
                    kicker: 'Women // Archive',
                    title: 'Shop Women',
                    sub: 'Boxy Crops, Oversized Tees & Layers',
                    img: '/catalog/women/women-utility-overshirt.jpg',
                    pos: 'object-top',
                  },
                ].map((tile) => (
                  <Link
                    key={tile.to}
                    to={tile.to}
                    className="group relative overflow-hidden bg-[#141414] border border-white/15 border-l-[3px] border-l-[#8B0E18] aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto lg:h-full flex flex-col justify-end"
                  >
                    <img
                      src={resolveImageUrl(tile.img)}
                      alt={`${tile.title} — REDVEIN Collection`}
                      fetchPriority="high"
                      decoding="async"
                      className={`absolute inset-0 w-full h-full object-cover ${tile.pos} opacity-85 group-hover:scale-105 transition-transform duration-700`}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/95 via-[#0E0E0E]/35 to-transparent"
                    />
                    <div className="relative z-10 p-3.5 sm:p-5 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.2em] text-[#E04B56] font-bold truncate">
                          {tile.kicker}
                        </p>
                        <h2 className="font-display text-base sm:text-xl lg:text-2xl font-extrabold uppercase tracking-tight text-[#FAFAFA] mt-0.5 flex items-center gap-1.5">
                          <span>{tile.title}</span>
                          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FAFAFA] group-hover:translate-x-1 transition-transform shrink-0" />
                        </h2>
                        <p className="hidden sm:block text-xs text-[#FAFAFA]/70 mt-1 truncate">
                          {tile.sub}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <h1 className="sr-only">REDVEIN Streetwear for Men &amp; Women</h1>
      )}

      {/* 2. MINIMAL MARQUEE TICKER */}
      <div className="w-full bg-[#EFEFF1] text-[#0E0E0E] border-b border-black/10 py-2.5 overflow-hidden">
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
                      <span className="absolute top-2.5 left-2.5 bg-[#8B0E18] text-[#FAFAFA] border border-[#8B0E18]/50 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 shadow-md">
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
                      <div className="w-12 h-14 bg-[#FAFAFA] overflow-hidden shrink-0">
                        <img
                          src={resolveImageUrl(sub.image)}
                          alt={sub.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[9px] uppercase tracking-wider text-[#52525B] truncate">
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
                          <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] text-[#52525B] group-hover:text-[#0E0E0E]">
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
                    <span className="bg-[#FAFAFA] text-[#0E0E0E] text-[10px] font-mono font-bold px-2.5 py-0.5 uppercase">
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
                    className="bg-white text-[#0E0E0E] px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-wider hover:bg-[#EFEFF1] transition-colors"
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
                className="mt-5 sm:mt-6 inline-flex items-center gap-2 bg-[#FAFAFA] text-[#0E0E0E] px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest hover:bg-white transition-colors"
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
