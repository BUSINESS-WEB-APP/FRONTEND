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
const INITIAL_HERO_PLACEHOLDER = {
  _id: 'initial-hero-placeholder',
  badgeText: 'EVERYDAY WEAR',
  title: 'EVERYDAY WEAR // EVERYDAY\nESSENTIALS.',
  subtitle: 'Simple streetwear made for daily comfort.',
  ctaText: 'SHOP COLLECTION',
  ctaLink: '/shop',
  imageDesktop: '/hero/Monochrome Concrete Duo-1.png',
  imageMobile: '/hero/Monochrome Concrete Duo-1.png',
};

export default function HomePage() {
  const { settings, categories, banners, offers, loading: storeLoading } = useStore();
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

  const heroBanners = useMemo(() => {
    const live = banners.filter((b) => b.placement === 'hero' && b.isActive);
    if (live.length > 0) return live;
    if (storeLoading && settings?.homepageSections?.showHero !== false) {
      return [INITIAL_HERO_PLACEHOLDER];
    }
    return [];
  }, [banners, storeLoading, settings]);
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
      { canonicalPath: '/', image: '/redvein-share-logo.jpg' }
    );

    const origin = window.location.origin;
    setStructuredData('organization', {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: settings?.storeName || 'REDVEIN',
      url: origin,
      logo: `${origin}/redvein-share-logo.jpg`,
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
        : [
            '240–420 GSM Heavyweight Cotton',
            'Made for Men & Women',
            'Fresh Streetwear Drops',
            'Easy 7-Day Size Exchange',
            'Dispatched Within 24 Hours',
          ],
    [settings]
  );

  return (
    <div className="min-h-screen w-full">
      {/* 1. HERO SECTION — Option 1: Cinema Dark Gradient Showcase */}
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
          className="relative w-full overflow-hidden bg-[#0E0E0E] text-[#FAFAFA] border-b border-[#3A3A3A]/50 select-none min-h-[370px] sm:min-h-[440px] md:min-h-[540px] lg:h-[620px] xl:h-[660px] flex flex-col justify-end md:justify-center"
        >
          {/* Full-Bleed Background Media Frame on Mobile & Desktop */}
          <div className="absolute inset-0 overflow-hidden bg-[#0E0E0E]">
            {heroBanners.map((banner, idx) => {
              const isActive = idx === heroIdx;
              const srcDesk = String(banner.imageDesktop || '');
              const mobilePosClass = srcDesk.includes('Concrete Duo-1')
                ? 'object-[95%_12%]'
                : srcDesk.includes('Archway Fashion Editorial-2')
                ? 'object-[64%_10%]'
                : 'object-[50%_10%]';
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
                      srcSet={encodeURI(resolveImageUrl(banner.imageDesktop))}
                    />
                    <img
                      src={encodeURI(resolveImageUrl(banner.imageMobile || banner.imageDesktop))}
                      alt={`${banner.title} — REDVEIN Unisex Streetwear`}
                      fetchPriority={idx === 0 ? 'high' : 'auto'}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      className={`w-full h-full object-cover ${mobilePosClass} md:object-[center_18%] grayscale contrast-[1.06] ${
                        isActive ? 'md:animate-hero-kenburns' : ''
                      }`}
                    />
                  </picture>
                );
              })}

            {/* Mobile bottom-up & Desktop left-to-right contrast scrims */}
            <div
              aria-hidden="true"
              className="md:hidden absolute inset-0 bg-gradient-to-t from-[#0E0E0E] via-[#0E0E0E]/60 via-42% to-transparent z-[1]"
            />
            <div
              aria-hidden="true"
              className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#0E0E0E]/95 via-[#0E0E0E]/68 via-40% to-transparent z-[1]"
            />
            <div
              aria-hidden="true"
              className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/60 via-transparent to-black/20 z-[1]"
            />
          </div>

          {/* Foreground Container aligned with Navbar max-w-[1440px] */}
          <div className="relative z-10 max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-36 sm:pt-44 pb-4 sm:pb-6 md:py-12 flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-5">
            {/* Mobile-only Meta Row (without slide counter box) */}
            <div className="flex md:hidden items-center gap-2">
              <span className="w-4 h-[1px] bg-[#FAFAFA]/80 shrink-0" />
              <span className="text-[9px] font-mono font-semibold uppercase tracking-[0.2em] text-[#FAFAFA]/85 truncate">
                {heroTitleParts.kicker || currentHero.badgeText || 'PREMIUM STREETWEAR'}
              </span>
            </div>

            <div key={currentHero._id} className="max-w-xl">
              {/* Desktop Minimal Kicker Rule */}
              <div className="hero-stagger-1 hidden md:inline-flex items-center gap-3 mb-4">
                <span className="w-6 h-[1.5px] bg-[#FAFAFA]/85 shrink-0" />
                <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.24em] text-[#FAFAFA]/85">
                  {heroTitleParts.kicker || currentHero.badgeText || 'PREMIUM STREETWEAR'}
                </span>
              </div>

              <h1 className="hero-stagger-2 font-display text-2xl sm:text-4xl lg:text-5xl xl:text-[3.35rem] font-extrabold text-[#FAFAFA] uppercase tracking-[-0.025em] leading-[0.95] whitespace-pre-line">
                {heroTitleParts.headline}
              </h1>

              {currentHero.subtitle && (
                <p className="hero-stagger-3 text-[11px] sm:text-sm md:text-[15px] text-[#FAFAFA]/80 max-w-md mt-2 sm:mt-3.5 leading-snug sm:leading-relaxed whitespace-pre-line">
                  {currentHero.subtitle}
                </p>
              )}

              <div className="hero-stagger-4 mt-4 sm:mt-6 flex items-center">
                <Link
                  to="/shop"
                  className="group inline-flex items-center gap-2.5 rounded-full border border-white/45 bg-black/45 backdrop-blur-sm text-[#FAFAFA] px-6 sm:px-8 py-2.5 sm:py-3 text-[10px] sm:text-[11px] font-mono font-semibold uppercase tracking-[0.22em] hover:bg-[#8B0E18] hover:border-[#8B0E18] hover:text-white transition-all duration-300"
                >
                  <span>EXPLORE</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#E04B56] group-hover:text-white transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            {/* Bottom-right Controls: Progress + Arrows + Counter */}
            {heroBanners.length > 1 && (
              <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 md:self-end">
                <div className="flex items-center gap-1.5 w-24 sm:w-28 md:hidden">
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

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIdx((i) => (i - 1 + heroBanners.length) % heroBanners.length)
                    }
                    className="w-8 h-8 flex items-center justify-center border border-white/20 bg-black/45 text-[#FAFAFA] hover:border-[#8B0E18] hover:bg-[#8B0E18] transition-colors cursor-pointer"
                    aria-label="Previous hero slide"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroIdx((i) => (i + 1) % heroBanners.length)}
                    className="w-8 h-8 flex items-center justify-center border border-white/20 bg-black/45 text-[#FAFAFA] hover:border-[#8B0E18] hover:bg-[#8B0E18] transition-colors cursor-pointer"
                    aria-label="Next hero slide"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="hidden md:inline-block ml-1 text-xs font-mono tracking-[0.16em] text-[#FAFAFA]/80 tabular-nums whitespace-nowrap">
                    {String(heroIdx + 1).padStart(2, '0')} / {String(heroBanners.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            )}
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
                  COLLECTIONS
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
                  Shop By Category
                </h2>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0E0E0E] hover:border-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white transition-colors shrink-0"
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
                    className="group flex flex-col overflow-hidden border border-black/15 bg-[#0E0E0E]"
                  >
                    <div className="aspect-[3/4] overflow-hidden bg-neutral-200">
                      <img
                        src={resolveImageUrl(cat.image)}
                        alt={`${cat.name} Unisex Streetwear Collection`}
                        loading="lazy"
                        decoding="async"
                        className={`w-full h-full object-cover object-top transition-transform duration-500 ${
                          isSoon ? 'grayscale-[25%] group-hover:scale-105' : 'group-hover:scale-105'
                        }`}
                      />
                    </div>

                    <div className="p-2.5 sm:p-3.5 flex items-center justify-between gap-2 text-white border-t border-white/10">
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-xs sm:text-sm uppercase tracking-tight truncate">
                          {cat.name}
                        </h3>
                        {isSoon && (
                          <p className="text-[9px] sm:text-[10px] text-[#E04B56] font-bold uppercase tracking-wider mt-0.5">
                            Coming Soon
                          </p>
                        )}
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white group-hover:translate-x-1 transition-transform shrink-0" />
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
                    MORE FITS
                  </p>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-tight">
                    More Styles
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
      {sections.showNewArrivals !== false && newArrivals.length > 0 && (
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
              className="rounded-full border border-black/20 bg-white px-4 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-colors shrink-0"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {newArrivals.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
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

                <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2.5">
                  <Link
                    to={off.linkUrl || '/shop'}
                    className="rounded-full bg-white text-[#0E0E0E] px-5 py-2 text-[11px] font-mono font-semibold uppercase tracking-wider hover:bg-[#EFEFF1] transition-colors"
                  >
                    Shop Offer
                  </Link>
                  {off.couponCode && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(off.couponCode);
                        showToast(`Coupon ${off.couponCode} copied!`);
                      }}
                      className="rounded-full border border-dashed border-white/50 text-white px-4 py-1.5 text-[11px] font-mono uppercase hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      Code: {off.couponCode}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. BEST SELLERS */}
      {sections.showBestSellers !== false && bestSellers.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex items-end justify-between gap-4 mb-6 sm:mb-7 border-b border-black/15 pb-4">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">
                MOST LOVED
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold uppercase tracking-tight">
                Best Sellers
              </h2>
            </div>
            <Link
              to="/best-sellers"
              className="rounded-full border border-black/20 bg-white px-4 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-colors shrink-0"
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
      {sections.showMidBanner !== false && midBanners[0] && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="relative sm:h-96 bg-[#0E0E0E] border border-black/15 overflow-hidden flex flex-col sm:flex-row sm:items-center">
            <div className="relative w-full aspect-video sm:aspect-auto sm:absolute sm:inset-0 overflow-hidden bg-[#0E0E0E]">
              <img
                src={encodeURI(resolveImageUrl(midBanners[0].imageDesktop))}
                alt={midBanners[0].title}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-center sm:opacity-55"
              />
            </div>
            <div className="relative z-10 p-5 sm:p-12 lg:p-14 max-w-2xl text-white border-t border-white/10 sm:border-t-0">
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
                className="group mt-5 sm:mt-6 inline-flex items-center gap-2 rounded-full border border-white/40 bg-white text-[#0E0E0E] px-6 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] hover:bg-[#8B0E18] hover:border-[#8B0E18] hover:text-white transition-colors"
              >
                <span>{midBanners[0].ctaText || 'SHOP NOW'}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 8. OUR STORY SECTION */}
      {sections.showEditorial !== false && (() => {
        const rawTitle = (sections.editorialTitle || '').trim();
        const isStaleTitle = !rawTitle || rawTitle === 'BUILT FOR THE CONCRETE ARCHIVE' || rawTitle === 'MADE FOR EVERYDAY STREETWEAR';
        const storyTitle = isStaleTitle ? 'TWO BROTHERS. ONE VISION.' : rawTitle;

        const rawSub = (sections.editorialSubtitle || '').trim();
        const isStaleSub = !rawSub || rawSub.includes('custom-milled 240–420 GSM') || rawSub.includes('Made with thick 240–420 GSM');
        const storyBody = isStaleSub
          ? 'Started by two brothers with a simple goal — making clean, heavyweight streetwear for men and women that feels good every day and lets you wear your own style.'
          : rawSub;

        const rawImg = (sections.editorialImage || '').trim();
        const storyImg =
          rawImg &&
          !rawImg.includes('hero-unisex-4') &&
          !rawImg.includes('hero-2') &&
          !rawImg.includes('redvein-brothers-story') &&
          !rawImg.includes('redvein-story-hoodie') &&
          !rawImg.includes('redvein-story-wide')
            ? resolveImageUrl(rawImg)
            : '/redvein-our-story.jpg';

        const rawCta = (sections.editorialCtaText || '').trim();
        const ctaLabel = !rawCta || rawCta.toUpperCase() === 'EXPLORE THE ARCHIVE' ? 'READ OUR STORY' : rawCta;
        const ctaDest = (sections.editorialCtaLink || '').trim() || '/about';
        const isDefaultVisionTitle = storyTitle.toUpperCase() === 'TWO BROTHERS. ONE VISION.';

        return (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
            <div className="relative overflow-hidden rounded-2xl border border-black/15 bg-[#0E0E0E] text-[#FAFAFA] md:min-h-[340px] lg:min-h-[390px] flex flex-col md:flex-row md:items-center shadow-[0_24px_60px_-28px_rgba(14,14,14,0.45)]">
              {/* Mobile Top Duo Photo Strip — seamless bottom blend into dark copy */}
              <div className="relative w-full aspect-[16/10] sm:aspect-[16/8] md:hidden overflow-hidden bg-[#0E0E0E]">
                <img
                  src={storyImg}
                  alt="REDVEIN Streetwear — Our Story"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-[78%_20%]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0E0E0E] via-[#0E0E0E]/65 to-transparent pointer-events-none"
                />
              </div>

              {/* Desktop & Tablet Full-Bleed Right-Weighted Photo Backdrop */}
              <img
                src={storyImg}
                alt="REDVEIN Streetwear — Our Story"
                loading="lazy"
                decoding="async"
                className="hidden md:block absolute inset-0 w-full h-full object-cover object-[82%_20%]"
              />
              {/* Smooth dark fade on left half so copy stays ultra-crisp */}
              <div
                aria-hidden="true"
                className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#0E0E0E] via-[#0E0E0E]/82 via-[46%] to-transparent pointer-events-none"
              />
              {/* Top-right subtle lifestyle note matching reference */}
              <span
                aria-hidden="true"
                className="hidden lg:block absolute top-6 right-7 z-10 font-display italic text-lg leading-tight text-white/85 tracking-wide text-right pointer-events-none select-none drop-shadow"
              >
                Wear Your
                <br />
                Own Style
              </span>
              {/* Subtle watermark bottom-left */}
              <span
                aria-hidden="true"
                className="hidden md:block absolute -bottom-3 left-5 z-0 font-display italic font-black text-6xl lg:text-7xl tracking-[0.06em] uppercase text-white/[0.045] pointer-events-none select-none"
              >
                REDVEIN
              </span>

              {/* Left Copy */}
              <div className="relative z-10 w-full md:w-[54%] lg:w-[50%] p-5 sm:p-8 lg:px-12 lg:py-10 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2.5 mb-2.5">
                  <span className="w-6 h-[1.5px] bg-[#E04B56]" />
                  <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.24em] text-[#E04B56] font-bold">
                    OUR STORY
                  </span>
                </div>

                {isDefaultVisionTitle ? (
                  <h2 className="font-display italic text-2xl sm:text-3xl lg:text-[38px] font-black uppercase tracking-tight leading-[1.02]">
                    <span className="block text-white">TWO BROTHERS.</span>
                    <span className="block">
                      <span className="text-[#E04B56]">ONE</span>{' '}
                      <span className="text-white">VISION.</span>
                    </span>
                  </h2>
                ) : (
                  <h2 className="font-display italic text-2xl sm:text-3xl lg:text-[36px] font-black uppercase tracking-tight leading-[1.04]">
                    {storyTitle}
                  </h2>
                )}

                <p className="text-xs sm:text-[13px] text-white/80 mt-3.5 leading-relaxed max-w-md">
                  {storyBody}
                </p>
                <p className="text-xs sm:text-[13px] text-white/75 mt-2.5 leading-relaxed max-w-md">
                  At REDVEIN, we believe in more than just clothes. We believe in confidence, creativity and a community that moves together.
                </p>

                <div className="mt-5 sm:mt-6">
                  <Link
                    to={ctaDest}
                    className="group inline-flex items-center justify-center gap-2.5 rounded-full border border-white/55 bg-black/30 px-6 py-2 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#FAFAFA] hover:bg-[#8B0E18] hover:border-[#8B0E18] transition-all duration-300"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-white transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* 9. TRUST PILLARS & EXCHANGE POLICY */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-black/15 bg-white divide-y sm:divide-y-0 sm:divide-x divide-black/10">
          {[
            { icon: Truck, title: '24-Hour Dispatch', desc: 'Free express shipping on orders ₹1,999+' },
            { icon: ShieldCheck, title: 'Safe Online Payment', desc: 'Pay using UPI, cards & netbanking via Razorpay' },
            { icon: RefreshCw, title: '7-Day Size Exchange', desc: 'Easy size exchange within 7 days of delivery' },
            { icon: Zap, title: '240–420 GSM Cotton', desc: 'Thick, soft cotton fabric made to last' },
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
