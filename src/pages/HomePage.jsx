import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  Truck,
  RefreshCw,
  Award,
  Headphones,
  Package,
  Sparkles,
} from 'lucide-react';
import { cachedGet, getCachedSnapshot, resolveImageUrl, setPageSEO, setStructuredData } from '../api/client';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { useToast } from '../context/ToastContext';

const NEW_ARRIVALS_URL = '/products?isNewArrival=true&limit=8';
const BEST_SELLERS_URL = '/products?isBestSeller=true&limit=8';
const HERO_IMAGE_SRC = '/hero/redvein-concrete-shadows-duo.jpg';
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
    <div className="min-h-screen w-full bg-white text-[#111111]">
      {/* 1. HERO SECTION — Floating Category Dock + Brutalist Courtyard Editorial */}
      {sections.showHero !== false ? (
        <section
          aria-label="Featured REDVEIN Campaign"
          className="relative w-full overflow-hidden bg-[#0E0E0E] text-[#FAFAFA] select-none h-[430px] sm:h-[500px] md:h-[530px] lg:h-[580px] xl:h-[620px] flex flex-col justify-between items-center px-2 sm:px-6 lg:px-8 pt-6 sm:pt-9 md:pt-10 pb-4 sm:pb-6 md:pb-8"
        >
          {/* Full-Bleed Campaign Photo */}
          <div className="absolute inset-0 overflow-hidden bg-[#1A1B1E]">
            <img
              src={HERO_IMAGE_SRC}
              alt="REDVEIN Unisex Streetwear — Black and White Oversized Tees"
              fetchPriority="high"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center sm:object-[center_32%] sm:animate-hero-kenburns"
            />

            {/* Subtle soft scrim so centered headline pops cleanly over black & white tees */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[#0E0E0E]/22"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/72 via-transparent via-40% to-[#0E0E0E]/35"
            />
          </div>

          {/* Top spacer to keep headline dead-center vertically */}
          <div aria-hidden="true" className="relative z-10 flex-1" />

          {/* Centered Editorial Italic Headline */}
          <div className="relative z-10 text-center max-w-none sm:max-w-3xl mx-auto px-2">
            <p className="hero-stagger-1 text-[9px] sm:text-[11px] font-mono font-semibold uppercase tracking-[0.24em] sm:tracking-[0.28em] text-white/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] whitespace-nowrap">
              Everyday Essentials
            </p>
            <h1 className="hero-stagger-2 font-editorial-italic text-[1.95rem] min-[390px]:text-[2.2rem] sm:text-5xl md:text-[3.6rem] lg:text-[4.35rem] font-semibold tracking-[0.01em] leading-[1.02] sm:leading-[0.96] text-white mt-1 sm:mt-1.5 drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] whitespace-nowrap">
              Wear Your Own Style.
            </h1>
          </div>

          {/* Bottom Centered Frosted Floating Category Dock (single line on mobile, no scroll) */}
          <div className="relative z-10 flex-1 w-full flex items-end justify-center pt-4">
            <nav
              aria-label="Quick Category Navigation"
              className="hero-stagger-3 w-fit max-w-full sm:w-auto bg-[#0E0E0E]/48 sm:bg-white/15 backdrop-blur-md border border-white/25 rounded-full p-1 sm:p-2 shadow-[0_14px_40px_-10px_rgba(0,0,0,0.5)]"
            >
              <div className="flex flex-nowrap items-center justify-center gap-0.5 sm:gap-1.5 text-[9.5px] min-[390px]:text-[10.5px] sm:text-xs font-semibold tracking-tight sm:tracking-wide">
                <Link
                  to="/shop"
                  className="bg-white text-[#0E0E0E] px-2.5 min-[390px]:px-3 sm:px-5 py-1.5 sm:py-2 rounded-full hover:bg-[#FAFAFA] transition-colors whitespace-nowrap shrink-0"
                >
                  All Drops
                </Link>
                {dockLinks.map((item) => (
                  <Link
                    key={item._id}
                    to={item.to}
                    className="bg-white/10 sm:bg-transparent border border-white/15 sm:border-transparent text-white/95 hover:text-white hover:bg-white/20 sm:hover:bg-white/15 px-2 min-[390px]:px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full transition-colors whitespace-nowrap shrink-0"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </nav>
          </div>
        </section>
      ) : (
        <h1 className="sr-only">REDVEIN Streetwear for Men &amp; Women</h1>
      )}

      {/* 2. MINIMAL MARQUEE TICKER */}
      <div className="w-full bg-white text-[#111111] py-3 overflow-hidden">
        <div className="animate-marquee flex items-center gap-10 text-[12px] font-medium uppercase tracking-[0.14em]">
          {[...marqueeList, ...marqueeList, ...marqueeList, ...marqueeList].map((item, idx) => (
            <span key={idx} className="flex items-center gap-3 whitespace-nowrap">
              <span className="w-1 h-1 rounded-full bg-[#111111] shrink-0" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* 3. NEW ARRIVALS */}
      {sections.showNewArrivals !== false && newArrivals.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 bg-white">
          <div className="flex items-center justify-between gap-4 mb-5 sm:mb-7">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs text-[#111111]/70 tracking-[0.04em] mb-1">
                New silhouettes. Fresh drops.
              </p>
              <h2 className="font-brand text-xs font-bold uppercase tracking-[0.1em] leading-tight text-[#111111]">
                New Arrivals
              </h2>
            </div>
            <Link
              to="/new-arrivals"
              className="group inline-flex items-center gap-1.5 rounded-full border border-black/20 bg-white px-4 py-1.5 text-[11px] font-medium tracking-[0.04em] text-[#111111] hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-all shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-2.5 gap-y-6 sm:gap-x-4 sm:gap-y-8 lg:gap-x-5 lg:gap-y-10">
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
                  <h3 className="font-brand text-xs font-bold uppercase tracking-[0.1em] leading-snug">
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
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 bg-white">
          <div className="flex items-center justify-between gap-4 mb-5 sm:mb-7">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs text-[#111111]/70 tracking-[0.04em] mb-1">
                Most loved silhouettes.
              </p>
              <h2 className="font-brand text-xs font-bold uppercase tracking-[0.1em] leading-tight text-[#111111]">
                Best Sellers
              </h2>
            </div>
            <Link
              to="/best-sellers"
              className="group inline-flex items-center gap-1.5 rounded-full border border-black/20 bg-white px-4 py-1.5 text-[11px] font-medium tracking-[0.04em] text-[#111111] hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-all shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-2.5 gap-y-6 sm:gap-x-4 sm:gap-y-8 lg:gap-x-5 lg:gap-y-10">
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
              <h2 className="font-brand text-xs font-bold uppercase tracking-[0.1em] mt-3 leading-snug">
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
      {(() => {
        const TRUST_ICONS = {
          truck: Truck,
          shield: ShieldCheck,
          refresh: RefreshCw,
          zap: Zap,
          award: Award,
          headphones: Headphones,
          package: Package,
          sparkles: Sparkles,
        };
        const DEFAULT_TRUST_BADGES = [
          { icon: 'truck', title: '24-Hour Dispatch', desc: 'Free express shipping on orders ₹1,999+' },
          { icon: 'shield', title: 'Safe Online Payment', desc: 'Pay using UPI, cards & netbanking via Razorpay' },
          { icon: 'refresh', title: '7-Day Size Exchange', desc: 'Easy size exchange within 7 days of delivery' },
          { icon: 'zap', title: '240–420 GSM Cotton', desc: 'Thick, soft cotton fabric made to last' },
        ];
        const badges =
          Array.isArray(settings?.trustBadges) && settings.trustBadges.length > 0
            ? settings.trustBadges
            : DEFAULT_TRUST_BADGES;
        const gridColsClass =
          badges.length === 1
            ? 'lg:grid-cols-1'
            : badges.length === 2
            ? 'lg:grid-cols-2'
            : badges.length === 3
            ? 'lg:grid-cols-3'
            : 'lg:grid-cols-4';
        return (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 bg-white">
            <div className={`grid grid-cols-1 sm:grid-cols-2 ${gridColsClass} gap-y-2 sm:gap-y-6 lg:gap-y-0`}>
              {badges.map((item, idx) => {
                const Icon = TRUST_ICONS[item.icon] || Truck;
                return (
                  <div
                    key={`${item.title}-${idx}`}
                    className={`py-4 sm:py-2 px-2 sm:px-5 lg:px-7 flex items-center gap-4 ${
                      idx > 0 ? 'lg:border-l lg:border-dashed lg:border-black/40' : 'lg:pl-2'
                    } ${idx % 2 === 1 ? 'sm:border-l sm:border-dashed sm:border-black/25 lg:border-black/40' : ''} ${
                      idx > 0 ? 'border-t border-dashed border-black/15 sm:border-t-0' : ''
                    }`}
                  >
                    <Icon
                      className="w-8 h-8 sm:w-9 sm:h-9 text-[#0E0E0E] shrink-0"
                      strokeWidth={1.75}
                    />
                    <div className="min-w-0">
                      <h3 className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#0E0E0E]">
                        {item.title}
                      </h3>
                      <p className="text-[12.5px] text-[#52525B] mt-0.5 leading-snug">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })()}
    </div>
  );
}
