import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Zap, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { cachedGet, getCachedSnapshot, resolveImageUrl, setPageSEO, setStructuredData } from '../api/client';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import ExchangePolicyNotice from '../components/ExchangePolicyNotice';
import { useToast } from '../context/ToastContext';

const NEW_ARRIVALS_URL = '/products?isNewArrival=true&limit=8';
const BEST_SELLERS_URL = '/products?isBestSeller=true&limit=8';
const HERO_IMAGE_SRC = '/hero/redvein-brutalist-courtyard.jpg';
const DEFAULT_DOCK_LINKS = [
  { _id: 'dock-new', label: 'New Arrivals', to: '/new-arrivals' },
  { _id: 'dock-best', label: 'Best Sellers', to: '/best-sellers' },
  { _id: 'dock-men', label: 'Men', to: '/men' },
  { _id: 'dock-women', label: 'Women', to: '/women' },
];

export default function HomePage() {
  const { settings, categories, banners, offers } = useStore();
  const { showToast } = useToast();
  const [newArrivals, setNewArrivals] = useState(
    () => getCachedSnapshot(NEW_ARRIVALS_URL)?.products || []
  );
  const [bestSellers, setBestSellers] = useState(
    () => getCachedSnapshot(BEST_SELLERS_URL)?.products || []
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
  const dockLinks = useMemo(() => {
    const activeCats = (topHomeCategories.length > 0 ? topHomeCategories : homeCategories).filter(
      (c) => c.slug
    );
    if (activeCats.length === 0) return DEFAULT_DOCK_LINKS;
    return activeCats.slice(0, 4).map((c) => ({
      _id: c._id,
      label: c.name,
      to: `/category/${c.slug}`,
    }));
  }, [topHomeCategories, homeCategories]);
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
      {/* 1. HERO SECTION — Floating Category Dock + Brutalist Courtyard Editorial */}
      {sections.showHero !== false ? (
        <section
          aria-label="Featured REDVEIN Campaign"
          className="relative w-full overflow-hidden bg-[#0E0E0E] text-[#FAFAFA] border-b border-black/15 select-none h-[430px] sm:h-[490px] md:h-[520px] lg:h-[560px] xl:h-[600px] flex flex-col justify-between items-center px-3.5 sm:px-6 lg:px-8 pt-6 sm:pt-9 md:pt-10 pb-4 sm:pb-6 md:pb-8"
        >
          {/* Full-Bleed Brutalist Courtyard Campaign Photo */}
          <div className="absolute inset-0 overflow-hidden bg-[#1A1B1E]">
            <img
              src={HERO_IMAGE_SRC}
              alt="REDVEIN Unisex Streetwear — Brutalist Courtyard Campaign"
              fetchPriority="high"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center sm:object-[center_24%] sm:animate-hero-kenburns"
            />

            {/* Balanced top & bottom contrast scrims leaving the concrete duo crisp & unobstructed */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#0E0E0E]/74 via-[#0E0E0E]/20 via-34% to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/82 via-[#0E0E0E]/22 via-36% to-transparent"
            />
          </div>

          {/* Top Centered Editorial Headline */}
          <div className="relative z-10 text-center max-w-[14ch] sm:max-w-3xl mx-auto">
            <p className="hero-stagger-1 text-[9px] sm:text-[11px] font-mono font-semibold uppercase tracking-[0.24em] sm:tracking-[0.28em] text-white/85 drop-shadow-sm whitespace-nowrap">
              Season 04 Capsule
            </p>
            <h1 className="hero-stagger-2 font-display text-[1.6rem] sm:text-4xl md:text-[2.75rem] lg:text-[3.35rem] font-extrabold uppercase tracking-[-0.025em] leading-[0.98] sm:leading-[0.96] text-white mt-1.5 sm:mt-2 drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)]">
              Wear Your Own Style.
            </h1>
          </div>

          {/* Bottom Centered Frosted Floating Category Dock (wrapped cleanly on mobile, no scroll) */}
          <nav
            aria-label="Quick Category Navigation"
            className="hero-stagger-3 relative z-10 w-full max-w-[356px] sm:w-auto sm:max-w-none bg-[#0E0E0E]/45 sm:bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl sm:rounded-full p-1.5 sm:p-2 shadow-[0_14px_40px_-10px_rgba(0,0,0,0.5)]"
          >
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-1.5 text-[11px] sm:text-xs font-semibold tracking-wide">
              <Link
                to="/shop"
                className="bg-white text-[#0E0E0E] px-4 sm:px-5 py-1.5 sm:py-2 rounded-full hover:bg-[#FAFAFA] transition-colors whitespace-nowrap shrink-0"
              >
                All Drops
              </Link>
              {dockLinks.map((item) => (
                <Link
                  key={item._id}
                  to={item.to}
                  className="bg-white/10 sm:bg-transparent border border-white/15 sm:border-transparent text-white/95 hover:text-white hover:bg-white/20 sm:hover:bg-white/15 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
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

      {/* TRUST PILLARS & EXCHANGE POLICY */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-4 sm:space-y-5">
        <div className="rounded-2xl border border-black/10 bg-white overflow-hidden shadow-[0_14px_38px_-26px_rgba(14,14,14,0.18)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/10">
          {[
            { icon: Truck, title: '24-Hour Dispatch', desc: 'Free express shipping on orders ₹1,999+' },
            { icon: ShieldCheck, title: 'Safe Online Payment', desc: 'Pay using UPI, cards & netbanking via Razorpay' },
            { icon: RefreshCw, title: '7-Day Size Exchange', desc: 'Easy size exchange within 7 days of delivery' },
            { icon: Zap, title: '240–420 GSM Cotton', desc: 'Thick, soft cotton fabric made to last' },
          ].map((item) => (
            <div key={item.title} className="p-5 sm:p-6 flex items-start gap-3.5 hover:bg-[#FAFAFA] transition-colors">
              <div className="w-10 h-10 rounded-full bg-[#0E0E0E] text-white flex items-center justify-center shrink-0">
                <item.icon className="w-4 h-4 text-[#E04B56]" />
              </div>
              <div>
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0E0E0E]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#52525B] mt-1 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <ExchangePolicyNotice variant="banner" />
      </section>
    </div>
  );
}
