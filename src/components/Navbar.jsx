import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  PackageSearch,
  ChevronDown,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { cachedGet, getCachedSnapshot, resolveImageUrl, formatINR } from '../api/client';
import { prefetchCatalog, prefetchProduct, prefetchRouteForPath } from '../utils/prefetch';
import BrandLogo, { BrandWordmark } from './BrandLogo';
import { categoryMatchesSection, getActiveMainSections } from '../utils/categories';

const TEE_CHILD_SLUGS = new Set(['oversized-t-shirts', 'full-sleeve-t-shirts']);

export default function Navbar() {
  const { settings, categories } = useStore();
  const activeMainSections = useMemo(() => getActiveMainSections(settings), [settings]);
  const { itemCount, setDrawerOpen } = useCart();
  const { wishlistItems } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [desktopGenderMenu, setDesktopGenderMenu] = useState(null);
  const [mobileGenderOpen, setMobileGenderOpen] = useState('men');
  const [scopeToSection, setScopeToSection] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [quickResults, setQuickResults] = useState([]);
  const [quickLoading, setQuickLoading] = useState(false);
  const [hasSearchedQuick, setHasSearchedQuick] = useState(false);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);
  const hoverOpenedAtRef = useRef(0);
  const navigate = useNavigate();
  const location = useLocation();

  const activeGenderScope = useMemo(() => {
    if (location.pathname === '/men' || location.pathname.startsWith('/men/')) return 'men';
    if (location.pathname === '/women' || location.pathname.startsWith('/women/')) return 'women';
    if (location.pathname === '/unisex' || location.pathname.startsWith('/unisex/')) return 'unisex';
    const qsGender = new URLSearchParams(location.search).get('gender');
    if (qsGender === 'men' || qsGender === 'women' || qsGender === 'unisex') return qsGender;
    return '';
  }, [location.pathname, location.search]);

  const appliedGenderScope = scopeToSection ? activeGenderScope : '';

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setCollectionsOpen(false);
    setDesktopGenderMenu(null);
    setScopeToSection(true);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (mobileOpen) {
      const prevOverflow = document.body.style.overflow;
      const prevHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';

      const onKey = (e) => {
        if (e.key === 'Escape') setMobileOpen(false);
      };
      window.addEventListener('keydown', onKey);
      return () => {
        document.body.style.overflow = prevOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
        window.removeEventListener('keydown', onKey);
      };
    }
  }, [mobileOpen]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setCollectionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen]);

  useEffect(() => {
    const q = searchTerm.trim();
    if (!searchOpen || q.length < 2) {
      setQuickResults([]);
      setQuickLoading(false);
      setHasSearchedQuick(false);
      return;
    }

    let active = true;
    const genderQuery = appliedGenderScope ? `&gender=${appliedGenderScope}` : '';
    const quickUrl = `/products?search=${encodeURIComponent(q)}${genderQuery}&sort=relevance&limit=6`;
    const snap = getCachedSnapshot(quickUrl);
    if (snap) {
      setQuickResults(snap.products || []);
      setQuickLoading(false);
      setHasSearchedQuick(true);
      return () => {
        active = false;
      };
    }

    setQuickLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await cachedGet(quickUrl, { ttlMs: 15000 });
        if (!active) return;
        setQuickResults(data.products || []);
        setHasSearchedQuick(true);
      } catch {
        if (!active) return;
        setQuickResults([]);
        setHasSearchedQuick(true);
      } finally {
        if (active) setQuickLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchTerm, searchOpen, appliedGenderScope]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    const targetPath = appliedGenderScope ? `/${appliedGenderScope}` : '/shop';
    navigate(`${targetPath}?search=${encodeURIComponent(q)}`);
    setSearchOpen(false);
  };

  const navCategories = useMemo(
    () => categories.filter((c) => c.isActive && c.status !== 'hidden' && c.showInNavbar),
    [categories]
  );
  const getTopCategoriesForSection = useCallback(
    (sectionKey = '') => {
      const scoped = sectionKey
        ? navCategories.filter((c) => categoryMatchesSection(c, sectionKey))
        : navCategories;
      const scopedIds = new Set(scoped.map((c) => String(c._id)));
      const hasTShirts = scoped.some((c) => c.slug === 't-shirts' && !c.parentCategory);
      return scoped.filter((c) => {
        const parentId = c.parentCategory?._id || c.parentCategory;
        const hasVisibleParent = parentId && scopedIds.has(String(parentId));
        if (hasVisibleParent) return false;
        if (hasTShirts && TEE_CHILD_SLUGS.has(c.slug)) return false;
        return true;
      });
    },
    [navCategories]
  );
  const topCategories = useMemo(
    () => getTopCategoriesForSection(''),
    [getTopCategoriesForSection]
  );
  const getChildCats = useCallback(
    (parentCat, sectionKey = '') => {
      const scoped = sectionKey
        ? navCategories.filter((c) => categoryMatchesSection(c, sectionKey))
        : navCategories;
      const direct = scoped.filter(
        (c) => String(c.parentCategory?._id || c.parentCategory || '') === String(parentCat._id)
      );
      if (parentCat.slug === 't-shirts') {
        const teeChildren = scoped.filter(
          (c) =>
            TEE_CHILD_SLUGS.has(c.slug) &&
            !direct.some((d) => String(d._id) === String(c._id))
        );
        return [...direct, ...teeChildren];
      }
      return direct;
    },
    [navCategories]
  );
  const rawBrand = (settings?.storeName || 'REDVEIN').replace(/®/g, '').trim();

  const handleNavPrefetch = useCallback((e) => {
    const anchor = e.target?.closest?.('a[href]');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    if (!href.startsWith('/')) return;
    prefetchRouteForPath(href);
    if (href === '/shop') {
      prefetchCatalog('sort=newest&page=1&limit=12');
    } else if (href === '/men' || href.startsWith('/men/')) {
      const catSlug = href.replace('/men/', '').replace('/men', '').split('?')[0];
      prefetchCatalog(`gender=men${catSlug ? `&category=${encodeURIComponent(catSlug)}` : ''}&sort=newest&page=1&limit=12`);
    } else if (href === '/women' || href.startsWith('/women/')) {
      const catSlug = href.replace('/women/', '').replace('/women', '').split('?')[0];
      prefetchCatalog(`gender=women${catSlug ? `&category=${encodeURIComponent(catSlug)}` : ''}&sort=newest&page=1&limit=12`);
    } else if (href === '/unisex' || href.startsWith('/unisex/')) {
      const catSlug = href.replace('/unisex/', '').replace('/unisex', '').split('?')[0];
      prefetchCatalog(`gender=unisex${catSlug ? `&category=${encodeURIComponent(catSlug)}` : ''}&sort=newest&page=1&limit=12`);
    } else if (href === '/new-arrivals') {
      prefetchCatalog('isNewArrival=true&sort=newest&page=1&limit=12');
    } else if (href === '/best-sellers') {
      prefetchCatalog('isBestSeller=true&sort=newest&page=1&limit=12');
    } else if (href.startsWith('/category/')) {
      const catSlug = href.replace('/category/', '').split('?')[0];
      if (catSlug) prefetchCatalog(`category=${encodeURIComponent(catSlug)}&sort=newest&page=1&limit=12`);
    } else if (href.startsWith('/product/')) {
      const prodSlug = href.replace('/product/', '').split('?')[0];
      if (prodSlug) prefetchProduct(prodSlug);
    }
  }, []);

  const mobileSidebarPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <div
            className={`fixed inset-0 z-[100] lg:hidden transition-opacity duration-300 ${
              mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
            aria-hidden={!mobileOpen}
          >
            {/* Dark Backdrop */}
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />

            {/* Slide-In Sidebar (Zero Admin links) */}
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation"
              className={`fixed top-0 left-0 bottom-0 w-80 max-w-[85vw] bg-[#FFFFFF] text-[#3A3A3A] border-r border-[#0E0E0E]/15 shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
                mobileOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
            >
              <div className="p-4 border-b border-black/10 flex items-center justify-between bg-[#0E0E0E] text-white shrink-0">
                <div className="flex items-center gap-2">
                  <BrandLogo
                    src={settings?.logoUrl}
                    variant="light"
                    className="w-7 h-7"
                    alt={rawBrand}
                  />
                  <BrandWordmark
                    name={rawBrand}
                    variant="light"
                    className="text-xs sm:text-sm tracking-[0.2em]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-2 text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto p-5 flex flex-col gap-1 text-sm font-semibold uppercase tracking-wide">
                {/* Main Section Accordions */}
                {activeMainSections.map((sec) => {
                  const sectionCats = navCategories.filter((c) => categoryMatchesSection(c, sec.key));
                  const isOpen = mobileGenderOpen === sec.key;
                  return (
                    <div key={`mob-${sec.key}`} className="border-b border-black/10">
                      <div className="flex items-center justify-between">
                        <Link
                          to={`/${sec.key}`}
                          onClick={() => setMobileOpen(false)}
                          className="flex-1 py-3 text-[#0E0E0E] flex items-center gap-2"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              sec.key === 'women'
                                ? 'bg-[#8B0E18]'
                                : sec.key === 'unisex'
                                ? 'bg-neutral-500'
                                : 'bg-[#0E0E0E]'
                            }`}
                          />
                          {sec.label}
                        </Link>
                        <button
                          type="button"
                          onClick={() => setMobileGenderOpen((g) => (g === sec.key ? null : sec.key))}
                          aria-label={`Toggle ${sec.label} categories`}
                          className="p-2 text-[#52525B] hover:text-[#0E0E0E] cursor-pointer"
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>
                      {isOpen && (
                        <div className="pl-3.5 pb-3 space-y-1">
                          <Link
                            to={`/${sec.key}`}
                            onClick={() => setMobileOpen(false)}
                            className="block py-1.5 text-xs font-bold text-[#8B0E18]"
                          >
                            All {sec.label}&apos;s Streetwear
                          </Link>
                          {sectionCats.map((cat) => (
                            <Link
                              key={`${sec.key}-${cat._id}`}
                              to={`/${sec.key}/${cat.slug}`}
                              onClick={() => setMobileOpen(false)}
                              className="flex items-center justify-between py-1.5 text-xs font-medium text-[#3A3A3A] hover:text-[#0E0E0E]"
                            >
                              <span>{cat.parentCategory ? `— ${cat.name}` : cat.name}</span>
                              {cat.status === 'coming_soon' && (
                                <span className="bg-[#8B0E18] text-[#FAFAFA] text-[8px] px-1.5 py-0.5 font-bold uppercase">
                                  Soon
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                <Link
                  to="/shop"
                  onClick={() => setMobileOpen(false)}
                  className="py-3 border-b border-black/10 text-[#0E0E0E] hover:pl-1.5 transition-all"
                >
                  Shop All
                </Link>
                <Link
                  to="/new-arrivals"
                  onClick={() => setMobileOpen(false)}
                  className="py-3 border-b border-black/10 text-[#0E0E0E] flex items-center gap-2 hover:pl-1.5 transition-all"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8B0E18]" />
                  New Arrivals
                </Link>
                <Link
                  to="/best-sellers"
                  onClick={() => setMobileOpen(false)}
                  className="py-3 border-b border-black/10 text-[#0E0E0E] hover:pl-1.5 transition-all"
                >
                  Best Sellers
                </Link>

                <p className="pt-4 pb-1 text-[10px] font-semibold text-[#52525B] tracking-widest">
                  Collections
                </p>
                {topCategories.map((cat) => {
                  const children = getChildCats(cat);
                  return (
                    <div key={cat._id} className="border-b border-black/10">
                      <Link
                        to={`/category/${cat.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="py-2.5 text-xs text-[#0E0E0E] flex items-center justify-between hover:pl-1.5 transition-all"
                      >
                        <span>{cat.name}</span>
                        {cat.status === 'coming_soon' && (
                          <span className="bg-[#8B0E18] text-[#FAFAFA] text-[9px] px-1.5 py-0.5 font-bold">
                            Soon
                          </span>
                        )}
                      </Link>
                      {children.length > 0 && (
                        <div className="pl-3 pb-2 space-y-1">
                          {children.map((sub) => (
                            <Link
                              key={sub._id}
                              to={`/category/${sub.slug}`}
                              onClick={() => setMobileOpen(false)}
                              className="flex items-center justify-between py-1 text-[11px] font-medium text-[#52525B] hover:text-[#0E0E0E]"
                            >
                              <span>— {sub.name}</span>
                              {sub.status === 'coming_soon' && (
                                <span className="bg-[#8B0E18] text-[#FAFAFA] text-[8px] px-1 py-0.5 font-bold uppercase">
                                  Soon
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                <p className="pt-4 pb-1 text-[10px] font-semibold text-[#52525B] tracking-widest">
                  Account &amp; Care
                </p>
                <Link
                  to="/track-order"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 border-b border-black/10 text-xs text-[#3A3A3A]"
                >
                  Track Order
                </Link>
                <Link
                  to="/account"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 border-b border-black/10 text-xs text-[#3A3A3A]"
                >
                  My Account
                </Link>
                <Link
                  to="/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 border-b border-black/10 text-xs text-[#3A3A3A]"
                >
                  Wishlist ({wishlistItems.length})
                </Link>
                <Link
                  to="/return-refund-policy"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 border-b border-black/10 text-xs text-[#3A3A3A]"
                >
                  Exchange Policy
                </Link>
                <Link
                  to="/about"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 border-b border-black/10 text-xs text-[#3A3A3A]"
                >
                  About Us
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 border-b border-black/10 text-xs text-[#3A3A3A]"
                >
                  Contact Us
                </Link>
              </nav>
            </aside>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <header
        onMouseOver={handleNavPrefetch}
        onFocus={handleNavPrefetch}
        className="sticky top-0 z-50 w-full bg-[#FFFFFF]/95 backdrop-blur-md border-b border-black/10"
      >
        {/* Dynamic Announcement Bar */}
        {settings?.announcementEnabled !== false && (
          <div className="w-full bg-[#0E0E0E] text-[#FAFAFA] text-[10px] sm:text-[11px] font-medium tracking-wider uppercase py-2 px-3 sm:px-6 text-center truncate">
            {settings?.announcementText ||
              'Free Express Shipping on orders above ₹1,999  •  Easy 7-Day Size Exchange'}
          </div>
        )}

        <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6 min-w-0">
          {/* Left: Hamburger + Brand Mark */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 -ml-1 text-[#0E0E0E] hover:bg-[#FAFAFA] transition-colors cursor-pointer shrink-0"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link to="/" className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 group">
              <BrandLogo
                src={settings?.logoUrl}
                variant="dark"
                className="w-7 h-7 sm:w-8 sm:h-8"
                alt={rawBrand}
              />
              <BrandWordmark
                name={rawBrand}
                variant="dark"
                className="text-xs sm:text-sm md:text-base tracking-[0.18em] sm:tracking-[0.24em]"
              />
            </Link>
          </div>

          {/* Center: Desktop Nav (Men, Women, optional Unisex, New Arrivals, Best Sellers, Shop All, Collections) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex flex-1 items-center justify-center gap-4 xl:gap-6 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#3A3A3A] min-w-0 px-2"
          >
            {activeMainSections.map((sec) => {
              const basePath = `/${sec.key}`;
              const isCurrent = location.pathname === basePath || location.pathname.startsWith(`${basePath}/`);
              const openMenu = desktopGenderMenu === sec.key;
              const secTopCategories = getTopCategoriesForSection(sec.key);
              return (
                <div
                  key={sec.key}
                  className="relative"
                  onMouseEnter={() => setDesktopGenderMenu(sec.key)}
                  onMouseLeave={() => setDesktopGenderMenu((curr) => (curr === sec.key ? null : curr))}
                >
                  <div className="flex items-center gap-1">
                    <Link
                      to={basePath}
                      className={`py-1 border-b-2 transition-colors whitespace-nowrap flex items-center gap-1 ${
                        isCurrent
                          ? 'border-[#8B0E18] text-[#0E0E0E] font-bold'
                          : 'border-transparent hover:text-[#0E0E0E]'
                      }`}
                    >
                      {sec.label}
                      <ChevronDown className="w-3 h-3 opacity-70" />
                    </Link>
                  </div>

                  {openMenu && (
                    <div className="absolute left-0 top-full pt-2 w-60 z-50">
                      <div className="bg-white border border-black/15 shadow-xl py-2 max-h-[70vh] overflow-y-auto">
                        <Link
                          to={basePath}
                          className="block px-4 py-2 text-xs font-bold uppercase text-[#8B0E18] border-b border-black/10 hover:bg-[#FAFAFA]"
                        >
                          All {sec.label}
                        </Link>
                        {secTopCategories.map((cat) => {
                          const children = getChildCats(cat, sec.key);
                          return (
                            <div key={`${sec.key}-${cat._id}`} className="border-b border-black/5 last:border-0">
                              <Link
                                to={`${basePath}/${cat.slug}`}
                                className="px-4 py-2 text-xs font-semibold uppercase hover:bg-[#FAFAFA] text-[#0E0E0E] flex items-center justify-between transition-colors"
                              >
                                <span>{cat.name}</span>
                                {cat.status === 'coming_soon' && (
                                  <span className="bg-[#8B0E18] text-[#FAFAFA] text-[8px] px-1.5 py-0.5 font-bold">
                                    SOON
                                  </span>
                                )}
                              </Link>
                              {children.length > 0 && (
                                <div className="bg-[#FAFAFA]/50 pb-1">
                                  {children.map((sub) => (
                                    <Link
                                      key={`${sec.key}-${sub._id}`}
                                      to={`${basePath}/${sub.slug}`}
                                      className="flex items-center justify-between pl-7 pr-4 py-1.5 text-[11px] font-medium uppercase text-[#555555] hover:text-[#0E0E0E] hover:bg-[#FAFAFA]"
                                    >
                                      <span>— {sub.name}</span>
                                      {sub.status === 'coming_soon' && (
                                        <span className="bg-[#8B0E18] text-[#FAFAFA] text-[8px] px-1 py-0.5 font-bold leading-none">
                                          SOON
                                        </span>
                                      )}
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <Link
              to="/new-arrivals"
              className={`py-1 border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                location.pathname === '/new-arrivals'
                  ? 'border-[#8B0E18] text-[#0E0E0E] font-bold'
                  : 'border-transparent hover:text-[#0E0E0E]'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#8B0E18] shrink-0" />
              New Arrivals
            </Link>
            <Link
              to="/best-sellers"
              className={`py-1 border-b-2 transition-colors whitespace-nowrap ${
                location.pathname === '/best-sellers'
                  ? 'border-[#8B0E18] text-[#0E0E0E] font-bold'
                  : 'border-transparent hover:text-[#0E0E0E]'
              }`}
            >
              Best Sellers
            </Link>
            <Link
              to="/shop"
              className={`py-1 border-b-2 transition-colors whitespace-nowrap ${
                location.pathname === '/shop'
                  ? 'border-[#8B0E18] text-[#0E0E0E] font-bold'
                  : 'border-transparent hover:text-[#0E0E0E]'
              }`}
            >
              Shop All
            </Link>

            {/* Collections dropdown across all desktop widths */}
            <div
              ref={dropdownRef}
              className="relative"
              onMouseEnter={() => {
                if (!collectionsOpen) {
                  hoverOpenedAtRef.current = Date.now();
                  setCollectionsOpen(true);
                }
              }}
              onMouseLeave={() => setCollectionsOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  if (Date.now() - hoverOpenedAtRef.current < 400) {
                    setCollectionsOpen(true);
                  } else {
                    setCollectionsOpen((o) => !o);
                  }
                }}
                aria-expanded={collectionsOpen}
                className="py-1 border-b-2 border-transparent flex items-center gap-1 hover:text-[#0E0E0E] transition-colors whitespace-nowrap uppercase cursor-pointer"
              >
                Collections <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {collectionsOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 w-64 z-50">
                  <div className="bg-white border border-black/15 shadow-xl py-2 max-h-[70vh] overflow-y-auto">
                    {topCategories.length === 0 ? (
                      <Link
                        to="/shop"
                        className="block px-4 py-2.5 text-xs font-semibold uppercase text-[#52525B] hover:text-[#0E0E0E] hover:bg-[#FAFAFA]"
                      >
                        Shop All Products
                      </Link>
                    ) : (
                      topCategories.map((cat) => {
                      const children = getChildCats(cat);
                      return (
                        <div key={cat._id} className="border-b border-black/5 last:border-0">
                          <Link
                            to={`/category/${cat.slug}`}
                            className="px-4 py-2.5 text-xs font-semibold uppercase hover:bg-[#FAFAFA] text-[#0E0E0E] flex items-center justify-between transition-colors"
                          >
                            <span>{cat.name}</span>
                            {cat.status === 'coming_soon' && (
                              <span className="bg-[#8B0E18] text-[#FAFAFA] text-[9px] px-1.5 py-0.5 font-bold">
                                Soon
                              </span>
                            )}
                          </Link>
                          {children.length > 0 && (
                            <div className="bg-[#FAFAFA]/50 pb-1.5">
                              {children.map((sub) => (
                                <Link
                                  key={sub._id}
                                  to={`/category/${sub.slug}`}
                                  className="flex items-center justify-between pl-7 pr-4 py-1.5 text-[11px] font-medium uppercase text-[#555555] hover:text-[#0E0E0E] hover:bg-[#FAFAFA]"
                                >
                                  <span>— {sub.name}</span>
                                  {sub.status === 'coming_soon' && (
                                    <span className="bg-[#8B0E18] text-[#FAFAFA] text-[8px] px-1 py-0.5 font-bold leading-none">
                                      SOON
                                    </span>
                                  )}
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }))}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Right: Customer Actions ONLY (Zero Admin button) */}
          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0 text-[#0E0E0E]">
            <button
              type="button"
              onClick={() => setSearchOpen((s) => !s)}
              className="p-1.5 sm:p-2 hover:bg-[#FAFAFA] transition-colors cursor-pointer"
              aria-label="Search products"
            >
              <Search className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            </button>

            <Link
              to="/track-order"
              className="hidden sm:flex p-2 hover:bg-[#FAFAFA] transition-colors"
              title="Track Order"
              aria-label="Track Order"
            >
              <PackageSearch className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            </Link>

            <Link
              to="/wishlist"
              className="relative p-1.5 sm:p-2 hover:bg-[#FAFAFA] transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
              {wishlistItems.length > 0 && (
                <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#0E0E0E] text-white text-[9px] sm:text-[10px] font-semibold flex items-center justify-center">
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            <Link
              to="/account"
              className="p-1.5 sm:p-2 hover:bg-[#FAFAFA] transition-colors"
              aria-label="My Account"
            >
              <User className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative ml-0.5 flex items-center justify-center gap-1 sm:gap-1.5 rounded-full bg-[#0E0E0E] text-white px-3 sm:px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider leading-none hover:bg-[#3A3A3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Open Shopping Bag"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="hidden sm:inline">BAG</span>
              <span className="font-bold">({itemCount})</span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-black/10 bg-white px-3 sm:px-6 lg:px-8 py-4 shadow-lg">
            <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto relative">
              <div className="flex items-center border border-[#0E0E0E]/25 bg-[#FAFAFA] focus-within:border-[#0E0E0E] transition-colors">
                <Search className="w-4 h-4 ml-3 text-[#52525B] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    appliedGenderScope
                      ? `Search ${appliedGenderScope === 'women' ? "Women's" : appliedGenderScope === 'unisex' ? 'Unisex' : "Men's"} tees, shirts, colour, size...`
                      : 'Search Black T-shirts, Track Pants, size, SKU...'
                  }
                  aria-label="Search products by name, category, colour, size, or SKU"
                  className="w-full min-w-0 bg-transparent px-3 py-2.5 text-xs sm:text-sm focus:outline-none text-[#0E0E0E]"
                />
                {activeGenderScope && (
                  <button
                    type="button"
                    onClick={() => setScopeToSection((prev) => !prev)}
                    title={scopeToSection ? 'Click to search all Men & Women products' : `Click to search ${activeGenderScope} only`}
                    className={`mr-1.5 px-2 py-1 text-[10px] font-mono font-bold uppercase tracking-wider border shrink-0 cursor-pointer transition-colors ${
                      scopeToSection
                        ? activeGenderScope === 'women'
                          ? 'bg-[#8B0E18] text-[#FAFAFA] border-[#8B0E18]'
                          : 'bg-[#0E0E0E] text-[#FAFAFA] border-[#0E0E0E]'
                        : 'bg-white text-[#3A3A3A] border-black/25 hover:border-[#0E0E0E]'
                    }`}
                  >
                    {scopeToSection ? `${activeGenderScope} only` : 'All Store'}
                  </button>
                )}
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setQuickResults([]);
                      setHasSearchedQuick(false);
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search query"
                    className="p-2 text-[#52525B] hover:text-[#0E0E0E] transition-colors shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="rounded-full bg-[#0E0E0E] text-white px-4 sm:px-5 py-1.5 my-1 mr-1 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#3A3A3A] shrink-0 cursor-pointer transition-colors"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search bar"
                  className="p-2.5 text-[#555555] hover:text-[#0E0E0E] border-l border-black/10 bg-white shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {searchTerm.trim().length >= 2 && (
                <div className="mt-3 border border-black/10 bg-white shadow-sm overflow-hidden">
                  {quickLoading && quickResults.length === 0 ? (
                    <div className="p-4 text-xs font-mono text-[#52525B] flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-[#0E0E0E] border-t-transparent rounded-full animate-spin shrink-0" />
                      <span>
                        Searching{' '}
                        <BrandWordmark
                          name={rawBrand}
                          variant="dark"
                          className="text-[10px] tracking-[0.12em]"
                        />{' '}
                        catalog...
                      </span>
                    </div>
                  ) : quickResults.length > 0 ? (
                    <>
                      <div className="max-h-[55vh] overflow-y-auto divide-y divide-black/10">
                        {quickResults.map((prod) => {
                          const effectivePrice = prod.discountPrice || prod.price;
                          const hasDiscount = Boolean(prod.discountPrice && prod.discountPrice < prod.price);
                          return (
                            <Link
                              key={prod._id}
                              to={`/product/${prod.slug}`}
                              onClick={() => setSearchOpen(false)}
                              onMouseEnter={() => prefetchProduct(prod.slug)}
                              className="flex items-center gap-3 p-2.5 sm:p-3 hover:bg-[#FAFAFA] transition-colors"
                            >
                              <img
                                src={resolveImageUrl(prod.images?.[0]?.url)}
                                alt={prod.name}
                                loading="lazy"
                                className="w-11 h-14 object-contain object-center p-0.5 bg-[#FAFAFA] shrink-0 border border-black/10"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold uppercase truncate text-[#0E0E0E]">
                                  {prod.name}
                                </p>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-[11px] text-[#52525B]">
                                  <span>{prod.category?.name || 'Streetwear'}</span>
                                  {prod.sku && (
                                    <span className="font-mono text-[10px] text-[#888888]">
                                      • {prod.sku}
                                    </span>
                                  )}
                                  {prod.category?.status === 'coming_soon' && (
                                    <span className="bg-[#8B0E18] text-[#FAFAFA] text-[9px] px-1.5 py-0.5 font-bold uppercase">
                                      Soon
                                    </span>
                                  )}
                                  {prod.totalStock <= 0 && prod.category?.status !== 'coming_soon' && (
                                    <span className="text-[10px] font-semibold text-red-700 uppercase">
                                      Sold Out
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-xs font-bold text-[#0E0E0E] block">
                                  {formatINR(effectivePrice)}
                                </span>
                                {hasDiscount && (
                                  <span className="text-[10px] text-[#888888] line-through block">
                                    {formatINR(prod.price)}
                                  </span>
                                )}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                      <Link
                        to={
                          appliedGenderScope
                            ? `/${appliedGenderScope}?search=${encodeURIComponent(searchTerm.trim())}`
                            : `/shop?search=${encodeURIComponent(searchTerm.trim())}`
                        }
                        onClick={() => setSearchOpen(false)}
                        className="block w-full text-center py-2.5 px-4 bg-[#FAFAFA] hover:bg-[#0E0E0E] hover:text-white text-[11px] font-mono font-bold uppercase tracking-wider transition-colors border-t border-black/10"
                      >
                        View all results for &ldquo;{searchTerm.trim()}&rdquo;
                        {appliedGenderScope ? ` in ${appliedGenderScope}` : ''} →
                      </Link>
                    </>
                  ) : hasSearchedQuick ? (
                    <div className="p-5 text-center">
                      <p className="text-xs font-bold uppercase text-[#0E0E0E]">No products found</p>
                      <p className="text-[11px] font-mono text-[#52525B] mt-1">
                        No matches for &ldquo;{searchTerm.trim()}&rdquo;
                        {appliedGenderScope ? ` in ${appliedGenderScope}'s collection` : ''}. Try searching by
                        product name, category, keyword, or SKU.
                      </p>
                    </div>
                  ) : null}
                </div>
              )}
            </form>
          </div>
        )}
      </header>

      {mobileSidebarPortal}
    </>
  );
}
