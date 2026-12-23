import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search, Lock } from 'lucide-react';
import { cachedGet, getCachedSnapshot, resolveImageUrl, setPageSEO, setStructuredData } from '../api/client';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { BrandWordmark } from '../components/BrandLogo';
import {
  categoryMatchesSection,
  formatSectionLabel,
  getActiveMainSections,
} from '../utils/categories';

const DEFAULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL', '28', '30', '32', '34', '36'];
const DEFAULT_COLOR_FAMILIES = [
  { name: 'Black', hex: '#141414' },
  { name: 'White', hex: '#F7F7F4' },
  { name: 'Beige', hex: '#E5DEC9' },
  { name: 'Grey', hex: '#52565B' },
];
const PRICE_PRESETS = [
  { label: 'Under ₹999', min: '', max: '999' },
  { label: 'Under ₹1,999', min: '', max: '1999' },
  { label: '₹2,000+', min: '2000', max: '' },
];

const FilterPanel = memo(function FilterPanel({
  activeMainSections = [],
  slug,
  mode,
  routeGender,
  selectedGender,
  onSelectGender,
  topCategories,
  getChildren,
  selectedCategory,
  onSelectCategory,
  categoryCounts = {},
  totalInSection = null,
  availableSizes,
  selectedSizes,
  onToggleSize,
  colorFamilies,
  swatches,
  selectedColors,
  onToggleColor,
  minPrice,
  onMinPriceChange,
  maxPrice,
  onMaxPriceChange,
  onApplyPricePreset,
  inStockOnly,
  onInStockChange,
  onlyNewArrivals,
  onNewArrivalsChange,
  onlyBestSellers,
  onBestSellersChange,
  onReset,
}) {
  const familyNamesLower = useMemo(
    () => new Set(colorFamilies.map((c) => c.name.toLowerCase())),
    [colorFamilies]
  );
  const displayedColorFamilies = useMemo(() => {
    const list = [...colorFamilies];
    selectedColors.forEach((col) => {
      const lower = col.toLowerCase();
      const inFamilies = list.some((c) => c.name.toLowerCase() === lower);
      const inSwatches = swatches.some((s) => s.name.toLowerCase() === lower);
      if (!inFamilies && !inSwatches) {
        list.push({ name: col, hex: '#141414' });
      }
    });
    return list;
  }, [colorFamilies, swatches, selectedColors]);
  const extraShades = useMemo(
    () => swatches.filter((s) => !familyNamesLower.has(s.name.toLowerCase())),
    [swatches, familyNamesLower]
  );
  const displayedSizes = useMemo(() => {
    const list = [...availableSizes];
    selectedSizes.forEach((sz) => {
      if (!list.includes(sz)) list.push(sz);
    });
    return list;
  }, [availableSizes, selectedSizes]);

  return (
    <div className="space-y-6 text-xs font-mono text-[#0E0E0E]">
      {!routeGender && (
        <div>
          <h2 className="font-bold uppercase tracking-widest mb-3 text-xs font-mono text-[#0E0E0E]">Section</h2>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { key: 'all', label: 'All' },
              ...activeMainSections,
            ].map((opt) => (
              <button
                type="button"
                key={opt.key}
                onClick={() => onSelectGender(opt.key)}
                className={`rounded-full py-1.5 px-2.5 border text-center uppercase transition-colors text-[11px] font-medium cursor-pointer ${
                  selectedGender === opt.key
                    ? 'bg-[#0E0E0E] text-white border-[#0E0E0E] font-semibold'
                    : 'border-black/45 bg-white text-[#0E0E0E] hover:border-[#0E0E0E] hover:bg-black/5'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode !== 'category' && (
        <div>
          <h2 className="font-bold uppercase tracking-widest mb-3 text-xs font-mono text-[#0E0E0E]">Category</h2>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`w-full text-left px-2.5 py-2 uppercase transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                selectedCategory === 'all' ? 'bg-[#0E0E0E] text-white font-bold' : 'text-[#0E0E0E] font-medium hover:bg-black/5'
              }`}
            >
              <span className="truncate">
                {routeGender
                  ? `All ${formatSectionLabel(routeGender)}`
                  : 'All Collections'}
              </span>
              {totalInSection !== null && (
                <span
                  className={`text-[10px] shrink-0 ${
                    selectedCategory === 'all' ? 'text-white/85' : 'text-black/65'
                  }`}
                >
                  {totalInSection}
                </span>
              )}
            </button>
            {topCategories.map((cat) => {
              const subs = getChildren(cat._id);
              const hasCatCount = Object.prototype.hasOwnProperty.call(categoryCounts, cat.slug);
              const catCount = hasCatCount ? categoryCounts[cat.slug] : null;
              const isSelected = selectedCategory === cat.slug;
              return (
                <div key={cat._id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.slug)}
                    className={`w-full text-left px-2.5 py-2 uppercase transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#0E0E0E] text-white font-bold'
                        : catCount === 0 && cat.status !== 'coming_soon'
                        ? 'text-[#0E0E0E]/75 font-medium hover:bg-black/5'
                        : 'text-[#0E0E0E] font-medium hover:bg-black/5'
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    {cat.status === 'coming_soon' ? (
                      <span className="bg-[#8B0E18] text-[#FAFAFA] text-[9px] px-1.5 py-0.5 font-bold shrink-0">
                        Soon
                      </span>
                    ) : catCount !== null ? (
                      <span className={`text-[10px] shrink-0 ${isSelected ? 'text-white/85' : 'text-black/65'}`}>
                        {catCount}
                      </span>
                    ) : null}
                  </button>
                  {subs.map((sub) => {
                    const hasSubCount = Object.prototype.hasOwnProperty.call(categoryCounts, sub.slug);
                    const subCount = hasSubCount ? categoryCounts[sub.slug] : null;
                    const isSubSelected = selectedCategory === sub.slug;
                    return (
                      <button
                        type="button"
                        key={sub._id}
                        onClick={() => onSelectCategory(sub.slug)}
                        className={`w-full text-left pl-5 pr-2.5 py-1.5 text-[11px] uppercase transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                          isSubSelected
                            ? 'bg-[#0E0E0E] text-white font-bold'
                            : subCount === 0 && sub.status !== 'coming_soon'
                            ? 'text-[#0E0E0E]/70 font-medium hover:bg-black/5'
                            : 'text-[#0E0E0E]/90 font-medium hover:bg-black/5'
                        }`}
                      >
                        <span className="truncate">— {sub.name}</span>
                        {sub.status === 'coming_soon' ? (
                          <span className="bg-[#8B0E18] text-[#FAFAFA] text-[9px] px-1.5 py-0.5 font-bold shrink-0">
                            Soon
                          </span>
                        ) : subCount !== null ? (
                          <span
                            className={`text-[10px] shrink-0 ${
                              isSubSelected ? 'text-white/85' : 'text-black/65'
                            }`}
                          >
                            {subCount}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <h2 className="font-bold uppercase tracking-widest mb-3 text-xs font-mono text-[#0E0E0E]">Size</h2>
        {displayedSizes.length === 0 ? (
          <p className="text-[11px] text-black/70 uppercase">No size options for current filter</p>
        ) : (
          <div className="grid grid-cols-4 gap-1.5">
            {displayedSizes.map((sz) => (
              <button
                type="button"
                key={sz}
                onClick={() => onToggleSize(sz)}
                className={`rounded-full py-1.5 px-1 border text-center uppercase transition-colors text-[11px] font-medium cursor-pointer ${
                  selectedSizes.includes(sz)
                    ? 'bg-[#0E0E0E] text-white border-[#0E0E0E] font-semibold'
                    : 'border-black/45 bg-white text-[#0E0E0E] hover:border-[#0E0E0E] hover:bg-black/5'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="font-bold uppercase tracking-widest mb-3 text-xs font-mono text-[#0E0E0E]">Colour</h2>
        <div className="flex flex-wrap gap-1.5">
          {displayedColorFamilies.map((col) => {
            const active = selectedColors.includes(col.name);
            return (
              <button
                type="button"
                key={col.name}
                onClick={() => onToggleColor(col.name)}
                className={`rounded-full inline-flex items-center gap-1.5 px-2.5 py-1 border text-[11px] font-medium uppercase transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0E0E0E] text-white border-[#0E0E0E] font-semibold'
                    : 'border-black/45 bg-white text-[#0E0E0E] hover:border-[#0E0E0E] hover:bg-black/5'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/35 shrink-0"
                  style={{ backgroundColor: col.hex }}
                />
                <span>{col.name}</span>
              </button>
            );
          })}
        </div>
        {extraShades.length > 0 && (
          <div className="mt-2.5 pt-2.5 border-t border-black/15">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-black/70 mb-1.5">Shades</p>
            <div className="flex flex-wrap gap-1.5">
              {extraShades.map((sh) => {
                const active = selectedColors.includes(sh.name);
                return (
                  <button
                    type="button"
                    key={sh.name}
                    onClick={() => onToggleColor(sh.name)}
                    className={`rounded-full inline-flex items-center gap-1.5 px-2.5 py-1 border text-[10px] font-medium uppercase transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0E0E0E] text-white border-[#0E0E0E] font-semibold'
                        : 'border-black/40 bg-white text-[#0E0E0E] hover:border-[#0E0E0E] hover:bg-black/5'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full border border-black/30 shrink-0"
                      style={{ backgroundColor: sh.hex }}
                    />
                    <span>{sh.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div>
        <h2 className="font-bold uppercase tracking-widest mb-3 text-xs font-mono text-[#0E0E0E]">Price (₹)</h2>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="MIN ₹"
            value={minPrice}
            onChange={(e) => onMinPriceChange(e.target.value)}
            className="w-full min-w-0 border border-black/50 bg-white px-2.5 py-2 text-[#0E0E0E] focus:border-black focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="MAX ₹"
            value={maxPrice}
            onChange={(e) => onMaxPriceChange(e.target.value)}
            className="w-full min-w-0 border border-black/50 bg-white px-2.5 py-2 text-[#0E0E0E] focus:border-black focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {PRICE_PRESETS.map((preset) => {
            const isPresetActive =
              String(minPrice || '') === preset.min && String(maxPrice || '') === preset.max;
            return (
              <button
                type="button"
                key={preset.label}
                onClick={() => onApplyPricePreset(preset.min, preset.max)}
                className={`rounded-full px-2.5 py-1 border text-[10px] font-medium uppercase transition-colors cursor-pointer ${
                  isPresetActive
                    ? 'bg-[#0E0E0E] text-white border-[#0E0E0E] font-semibold'
                    : 'border-black/45 bg-white text-[#0E0E0E] hover:border-[#0E0E0E] hover:bg-black/5'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5 pt-1 border-t border-black/15">
        <h2 className="font-bold uppercase tracking-widest pt-2 text-xs font-mono text-[#0E0E0E]">
          Availability &amp; Drops
        </h2>
        <label className="flex items-center gap-2.5 cursor-pointer select-none text-[#0E0E0E]">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => onInStockChange(e.target.checked)}
            className="w-4 h-4 accent-[#0E0E0E] border border-[#0E0E0E]"
          />
          <span className="uppercase font-semibold">In Stock Only</span>
        </label>
        {mode !== 'new' && (
          <label className="flex items-center gap-2.5 cursor-pointer select-none text-[#0E0E0E]">
            <input
              type="checkbox"
              checked={onlyNewArrivals}
              onChange={(e) => onNewArrivalsChange(e.target.checked)}
              className="w-4 h-4 accent-[#0E0E0E] border border-[#0E0E0E]"
            />
            <span className="uppercase font-semibold">New Arrivals</span>
          </label>
        )}
        {mode !== 'bestsellers' && (
          <label className="flex items-center gap-2.5 cursor-pointer select-none text-[#0E0E0E]">
            <input
              type="checkbox"
              checked={onlyBestSellers}
              onChange={(e) => onBestSellersChange(e.target.checked)}
              className="w-4 h-4 accent-[#0E0E0E] border border-[#0E0E0E]"
            />
            <span className="uppercase font-semibold">Best Sellers</span>
          </label>
        )}
      </div>

      <button
        type="button"
        onClick={onReset}
        className="w-full rounded-full border-[1.5px] border-[#0E0E0E]/65 bg-white text-[#0E0E0E] py-2 text-[11px] uppercase tracking-wider font-semibold hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-colors cursor-pointer"
      >
        Clear All Filters
      </button>
    </div>
  );
});

export default function CatalogPage({ mode = 'all' }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, settings } = useStore();
  const activeMainSections = useMemo(() => getActiveMainSections(settings), [settings]);

  const routeGender = ['men', 'women', 'unisex'].includes(mode) ? mode : '';
  const initialCat = slug || searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialGender = routeGender || searchParams.get('gender') || 'all';

  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [selectedGender, setSelectedGender] = useState(initialGender);
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColors, setSelectedColors] = useState([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onlyNewArrivals, setOnlyNewArrivals] = useState(false);
  const [onlyBestSellers, setOnlyBestSellers] = useState(false);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [facets, setFacets] = useState(() => {
    const snap = getCachedSnapshot('/products/filters');
    return (
      snap || {
        sizes: DEFAULT_SIZES,
        colorFamilies: DEFAULT_COLOR_FAMILIES,
        swatches: [],
        categoryCounts: {},
        totalInSection: null,
      }
    );
  });

  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFilters, setMobileFilters] = useState(false);
  const syncedUrlSearchRef = useRef(initialSearch);

  const effectiveGender = routeGender || (selectedGender !== 'all' ? selectedGender : '');

  const filtersUrl = useMemo(() => {
    const p = new URLSearchParams();
    if (effectiveGender) p.set('gender', effectiveGender);
    if (selectedCategory && selectedCategory !== 'all') p.set('category', selectedCategory);
    if (mode === 'new' || onlyNewArrivals) p.set('isNewArrival', 'true');
    if (mode === 'bestsellers' || onlyBestSellers) p.set('isBestSeller', 'true');
    if (inStockOnly) p.set('inStock', 'true');
    const qs = p.toString();
    return qs ? `/products/filters?${qs}` : '/products/filters';
  }, [effectiveGender, selectedCategory, mode, onlyNewArrivals, onlyBestSellers, inStockOnly]);

  useEffect(() => {
    let active = true;
    const cached = getCachedSnapshot(filtersUrl);
    if (cached) {
      setFacets({
        sizes: Array.isArray(cached.sizes) ? cached.sizes : DEFAULT_SIZES,
        colorFamilies: Array.isArray(cached.colorFamilies)
          ? cached.colorFamilies
          : DEFAULT_COLOR_FAMILIES,
        swatches: cached.swatches || [],
        categoryCounts: cached.categoryCounts || {},
        totalInSection: typeof cached.totalInSection === 'number' ? cached.totalInSection : null,
      });
    }
    cachedGet(filtersUrl, { ttlMs: 15000 })
      .then((data) => {
        if (!active || !data) return;
        setFacets({
          sizes: Array.isArray(data.sizes) ? data.sizes : DEFAULT_SIZES,
          colorFamilies: Array.isArray(data.colorFamilies)
            ? data.colorFamilies
            : DEFAULT_COLOR_FAMILIES,
          swatches: data.swatches || [],
          categoryCounts: data.categoryCounts || {},
          totalInSection: typeof data.totalInSection === 'number' ? data.totalInSection : null,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [filtersUrl]);

  useEffect(() => {
    const qSearch = searchParams.get('search') || '';
    const nextCat = slug || searchParams.get('category') || 'all';
    const nextGender = routeGender || searchParams.get('gender') || 'all';
    setSelectedCategory(nextCat);
    setSelectedGender(nextGender);

    if (qSearch !== syncedUrlSearchRef.current) {
      syncedUrlSearchRef.current = qSearch;
      setSearch(qSearch);
      setDebouncedSearch(qSearch);
    }
    setPage(1);
  }, [slug, mode, routeGender, searchParams]);

  useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = search.trim();
      setDebouncedSearch(trimmed);

      const currentUrlSearch = (searchParams.get('search') || '').trim();
      if (trimmed !== currentUrlSearch) {
        syncedUrlSearchRef.current = trimmed;
        const nextParams = new URLSearchParams(searchParams);
        if (trimmed) nextParams.set('search', trimmed);
        else nextParams.delete('search');
        setSearchParams(nextParams, { replace: true });
      }
    }, 220);
    return () => clearTimeout(t);
  }, [search, searchParams, setSearchParams]);

  const activeCategoryDoc = useMemo(
    () => categories.find((c) => c.slug === selectedCategory),
    [categories, selectedCategory]
  );
  const childCategories = useMemo(
    () =>
      activeCategoryDoc
        ? categories.filter(
            (c) =>
              c.isActive &&
              c.status !== 'hidden' &&
              String(c.parentCategory?._id || c.parentCategory || '') === String(activeCategoryDoc._id)
          )
        : [],
    [categories, activeCategoryDoc]
  );
  const isComingSoonCategory = activeCategoryDoc?.status === 'coming_soon';

  const topCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          c.isActive &&
          c.status !== 'hidden' &&
          !c.parentCategory &&
          categoryMatchesSection(c, effectiveGender)
      ),
    [categories, effectiveGender]
  );
  const getChildren = useCallback(
    (parentId) =>
      categories.filter(
        (c) =>
          c.isActive &&
          c.status !== 'hidden' &&
          String(c.parentCategory?._id || c.parentCategory || '') === String(parentId) &&
          categoryMatchesSection(c, effectiveGender)
      ),
    [categories, effectiveGender]
  );

  const genderPrefixLabel = effectiveGender ? formatSectionLabel(effectiveGender) : '';

  const pageTitle =
    mode === 'new'
      ? 'New Arrivals'
      : mode === 'bestsellers'
      ? 'Best Sellers'
      : routeGender && activeCategoryDoc
      ? `${genderPrefixLabel} — ${activeCategoryDoc.name}`
      : routeGender === 'men'
      ? "Men's Streetwear"
      : routeGender === 'women'
      ? "Women's Streetwear"
      : routeGender === 'unisex'
      ? 'Unisex Streetwear'
      : activeCategoryDoc
      ? activeCategoryDoc.name
      : 'Shop All Streetwear';

  useEffect(() => {
    const seoTitle =
      activeCategoryDoc?.seoTitle || `${pageTitle} | REDVEIN Streetwear`;
    const seoDesc =
      activeCategoryDoc?.seoDescription ||
      activeCategoryDoc?.description ||
      `Browse ${pageTitle} at REDVEIN. Heavyweight 240–260 GSM unisex streetwear for men & women — oversized tees, shirts & utility bottoms.`;

    setPageSEO(seoTitle, seoDesc, {
      image: activeCategoryDoc?.image || '/redvein-share-logo.jpg',
    });

    const origin = window.location.origin;
    setStructuredData('breadcrumb', {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
        {
          '@type': 'ListItem',
          position: 2,
          name: pageTitle,
          item: `${origin}${window.location.pathname}`,
        },
      ],
    });

    return () => setStructuredData('breadcrumb', null);
  }, [pageTitle, activeCategoryDoc]);

  const queryUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (effectiveGender) params.set('gender', effectiveGender);
    if (selectedCategory && selectedCategory !== 'all') params.set('category', selectedCategory);
    if (mode === 'new' || onlyNewArrivals) params.set('isNewArrival', 'true');
    if (mode === 'bestsellers' || onlyBestSellers) params.set('isBestSeller', 'true');
    if (selectedSizes.length) params.set('size', selectedSizes.join(','));
    if (selectedColors.length) params.set('color', selectedColors.join(','));
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (inStockOnly) params.set('inStock', 'true');
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', '12');
    return `/products?${params.toString()}`;
  }, [
    debouncedSearch,
    effectiveGender,
    selectedCategory,
    mode,
    onlyNewArrivals,
    onlyBestSellers,
    selectedSizes,
    selectedColors,
    minPrice,
    maxPrice,
    inStockOnly,
    sort,
    page,
  ]);

  useEffect(() => {
    let active = true;
    const snap = getCachedSnapshot(queryUrl);
    if (snap) {
      setProducts(snap.products || []);
      setTotal(snap.total || 0);
      setPages(snap.pages || 1);
      setLoading(false);
    } else {
      setLoading(true);
    }

    cachedGet(queryUrl, { ttlMs: 30000 })
      .then((data) => {
        if (!active) return;
        setProducts(data.products || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      })
      .catch((err) => {
        console.error(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [queryUrl]);

  const toggleArr = useCallback((val, setter) => {
    setPage(1);
    setter((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  }, []);

  const handleToggleSize = useCallback((sz) => toggleArr(sz, setSelectedSizes), [toggleArr]);
  const handleToggleColor = useCallback((col) => toggleArr(col, setSelectedColors), [toggleArr]);
  const handleSelectCategory = useCallback(
    (cat) => {
      setSelectedCategory(cat);
      setPage(1);
      if (routeGender) {
        const qs = searchParams.toString();
        const target = cat === 'all' ? `/${routeGender}` : `/${routeGender}/${cat}`;
        navigate(qs ? `${target}?${qs}` : target);
      } else if (mode !== 'category') {
        const nextParams = new URLSearchParams(searchParams);
        if (cat === 'all') nextParams.delete('category');
        else nextParams.set('category', cat);
        setSearchParams(nextParams, { replace: true });
      }
    },
    [routeGender, mode, searchParams, setSearchParams, navigate]
  );
  const handleSelectGender = useCallback(
    (g) => {
      setSelectedGender(g);
      setPage(1);
      if (selectedCategory !== 'all' && g !== 'all') {
        const currentCat = categories.find((c) => c.slug === selectedCategory);
        if (currentCat && !categoryMatchesSection(currentCat, g)) {
          setSelectedCategory('all');
        }
      }
      if (!routeGender) {
        const nextParams = new URLSearchParams(searchParams);
        if (g === 'all') nextParams.delete('gender');
        else nextParams.set('gender', g);
        if (selectedCategory !== 'all' && g !== 'all') {
          const currentCat = categories.find((c) => c.slug === selectedCategory);
          if (currentCat && !categoryMatchesSection(currentCat, g)) {
            nextParams.delete('category');
          }
        }
        setSearchParams(nextParams, { replace: true });
      }
    },
    [routeGender, searchParams, setSearchParams, selectedCategory, categories]
  );
  const handleMinPrice = useCallback((val) => {
    setMinPrice(val);
    setPage(1);
  }, []);
  const handleMaxPrice = useCallback((val) => {
    setMaxPrice(val);
    setPage(1);
  }, []);
  const handleApplyPricePreset = useCallback(
    (presetMin, presetMax) => {
      const same = String(minPrice || '') === presetMin && String(maxPrice || '') === presetMax;
      setMinPrice(same ? '' : presetMin);
      setMaxPrice(same ? '' : presetMax);
      setPage(1);
    },
    [minPrice, maxPrice]
  );
  const handleInStock = useCallback((val) => {
    setInStockOnly(val);
    setPage(1);
  }, []);
  const handleNewArrivals = useCallback((val) => {
    setOnlyNewArrivals(val);
    setPage(1);
  }, []);
  const handleBestSellers = useCallback((val) => {
    setOnlyBestSellers(val);
    setPage(1);
  }, []);

  const clearSearchQuery = useCallback(() => {
    syncedUrlSearchRef.current = '';
    setSearch('');
    setDebouncedSearch('');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('search');
    setSearchParams(nextParams, { replace: true });
    setPage(1);
  }, [searchParams, setSearchParams]);

  const resetFilters = useCallback(() => {
    syncedUrlSearchRef.current = '';
    setSearch('');
    setDebouncedSearch('');
    if (!routeGender) setSelectedGender('all');
    if (mode !== 'category') setSelectedCategory('all');
    setSelectedSizes([]);
    setSelectedColors([]);
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setOnlyNewArrivals(false);
    setOnlyBestSellers(false);
    setSort('newest');
    setPage(1);
    if (routeGender && slug) {
      navigate(`/${routeGender}`, { replace: true });
    } else {
      setSearchParams({});
    }
  }, [slug, mode, routeGender, navigate, setSearchParams]);

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (debouncedSearch.trim()) {
      chips.push({ key: 'search', label: `Search: "${debouncedSearch.trim()}"`, type: 'search' });
    }
    if (!routeGender && selectedGender !== 'all') {
      chips.push({
        key: 'gender',
        label: `Section: ${formatSectionLabel(selectedGender)}`,
        type: 'gender',
      });
    }
    if (mode !== 'category' && selectedCategory && selectedCategory !== 'all') {
      chips.push({
        key: 'category',
        label: `Category: ${activeCategoryDoc?.name || selectedCategory}`,
        type: 'category',
      });
    }
    selectedColors.forEach((col) => {
      chips.push({ key: `color-${col}`, label: `Colour: ${col}`, type: 'color', value: col });
    });
    selectedSizes.forEach((sz) => {
      chips.push({ key: `size-${sz}`, label: `Size: ${sz}`, type: 'size', value: sz });
    });
    if (minPrice) {
      chips.push({ key: 'minPrice', label: `Min: ₹${minPrice}`, type: 'minPrice' });
    }
    if (maxPrice) {
      chips.push({ key: 'maxPrice', label: `Max: ₹${maxPrice}`, type: 'maxPrice' });
    }
    if (inStockOnly) {
      chips.push({ key: 'inStock', label: 'In Stock Only', type: 'inStock' });
    }
    if (mode !== 'new' && onlyNewArrivals) {
      chips.push({ key: 'newArrivals', label: 'New Arrivals', type: 'newArrivals' });
    }
    if (mode !== 'bestsellers' && onlyBestSellers) {
      chips.push({ key: 'bestSellers', label: 'Best Sellers', type: 'bestSellers' });
    }
    return chips;
  }, [
    debouncedSearch,
    routeGender,
    selectedGender,
    selectedCategory,
    activeCategoryDoc,
    selectedColors,
    selectedSizes,
    minPrice,
    maxPrice,
    inStockOnly,
    mode,
    onlyNewArrivals,
    onlyBestSellers,
  ]);

  const handleRemoveChip = useCallback(
    (chip) => {
      if (chip.type === 'search') clearSearchQuery();
      else if (chip.type === 'gender') handleSelectGender('all');
      else if (chip.type === 'category') handleSelectCategory('all');
      else if (chip.type === 'color') handleToggleColor(chip.value);
      else if (chip.type === 'size') handleToggleSize(chip.value);
      else if (chip.type === 'minPrice') handleMinPrice('');
      else if (chip.type === 'maxPrice') handleMaxPrice('');
      else if (chip.type === 'inStock') handleInStock(false);
      else if (chip.type === 'newArrivals') handleNewArrivals(false);
      else if (chip.type === 'bestSellers') handleBestSellers(false);
    },
    [
      clearSearchQuery,
      handleSelectGender,
      handleSelectCategory,
      handleToggleColor,
      handleToggleSize,
      handleMinPrice,
      handleMaxPrice,
      handleInStock,
      handleNewArrivals,
      handleBestSellers,
    ]
  );

  const filterPanelProps = {
    activeMainSections,
    slug,
    mode,
    routeGender,
    selectedGender,
    onSelectGender: handleSelectGender,
    topCategories,
    getChildren,
    selectedCategory,
    onSelectCategory: handleSelectCategory,
    categoryCounts: facets.categoryCounts || {},
    totalInSection: facets.totalInSection ?? null,
    availableSizes: facets.sizes || DEFAULT_SIZES,
    selectedSizes,
    onToggleSize: handleToggleSize,
    colorFamilies: facets.colorFamilies || DEFAULT_COLOR_FAMILIES,
    swatches: facets.swatches || [],
    selectedColors,
    onToggleColor: handleToggleColor,
    minPrice,
    onMinPriceChange: handleMinPrice,
    maxPrice,
    onMaxPriceChange: handleMaxPrice,
    onApplyPricePreset: handleApplyPricePreset,
    inStockOnly,
    onInStockChange: handleInStock,
    onlyNewArrivals,
    onNewArrivalsChange: handleNewArrivals,
    onlyBestSellers,
    onBestSellersChange: handleBestSellers,
    onReset: resetFilters,
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 w-full">
      {/* Minimal Editorial Collection Header */}
      <div className="mb-5 sm:mb-7 space-y-3.5">
        <div className="space-y-1.5">
          {(routeGender || activeCategoryDoc?.parentCategory) && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-[#71717A]">
              <BrandWordmark
                name="REDVEIN"
                variant="dark"
                className="text-[9.5px] tracking-[0.14em] opacity-70"
              />
              {routeGender && (
                <>
                  <span>/</span>
                  <Link to={`/${routeGender}`} className="hover:text-[#0E0E0E] transition-colors">
                    {formatSectionLabel(routeGender)}
                  </Link>
                </>
              )}
              {activeCategoryDoc?.parentCategory && (
                <>
                  <span>/</span>
                  <Link
                    to={
                      routeGender
                        ? `/${routeGender}/${activeCategoryDoc.parentCategory.slug}`
                        : `/category/${activeCategoryDoc.parentCategory.slug}`
                    }
                    className="hover:text-[#0E0E0E] transition-colors"
                  >
                    {activeCategoryDoc.parentCategory.name}
                  </Link>
                </>
              )}
            </div>
          )}

          <div className="flex items-baseline justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold uppercase tracking-tight leading-none text-[#111111]">
                {pageTitle}
              </h1>
              {isComingSoonCategory && (
                <span className="rounded-full bg-[#8B0E18] text-[#FAFAFA] px-3 py-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] leading-none">
                  Coming Soon
                </span>
              )}
            </div>
            {!isComingSoonCategory && (
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#71717A] shrink-0">
                {total} {total === 1 ? 'Item' : 'Items'}
              </span>
            )}
          </div>

          {debouncedSearch ? (
            <p className="text-xs text-[#52525B] pt-0.5">
              Results for <span className="font-semibold text-[#111111]">&ldquo;{debouncedSearch}&rdquo;</span>
            </p>
          ) : (
            activeCategoryDoc?.description && (
              <p className="text-xs sm:text-[13px] text-[#71717A] max-w-2xl leading-relaxed line-clamp-2 sm:line-clamp-none">
                {activeCategoryDoc.description}
              </p>
            )
          )}
        </div>

        {/* Sleek Search & Utility Toolbar */}
        {!isComingSoonCategory && (
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
            {/* Soft Pill Search Input */}
            <div className="flex items-center rounded-full bg-[#F4F4F5] px-4 h-10 w-full lg:w-80 min-w-0 border border-transparent focus-within:bg-white focus-within:border-[#0E0E0E]/25 transition-colors">
              <Search className="w-4 h-4 text-[#71717A] mr-2.5 shrink-0" />
              <input
                type="text"
                placeholder={
                  effectiveGender === 'women'
                    ? "Search Women's tees, shirts, colour..."
                    : effectiveGender === 'unisex'
                    ? 'Search Unisex tees, hoodies, colour...'
                    : effectiveGender === 'men'
                    ? "Search Men's tees, shirts, colour..."
                    : 'Search tees, colour, size...'
                }
                aria-label="Search catalog products"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="text-xs bg-transparent text-[#111111] placeholder:text-[#71717A] focus:outline-none w-full min-w-0"
              />
              {search && (
                <button
                  type="button"
                  onClick={clearSearchQuery}
                  aria-label="Clear search"
                  className="ml-1.5 text-[#71717A] hover:text-[#111111] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Clean Hairline Sort + Filters Row */}
            <div className="flex items-center justify-between lg:justify-end border-y border-black/10 lg:border-y-0 py-2 lg:py-0 gap-3 shrink-0">
              <div className="flex items-center flex-1 lg:flex-initial min-w-0">
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Sort products"
                  className="w-full lg:w-auto bg-transparent pr-2 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#111111] focus:outline-none cursor-pointer"
                >
                  <option value="newest">Sort: Newest</option>
                  <option value="bestselling">Sort: Best Selling</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>

              <span aria-hidden="true" className="lg:hidden h-4 w-px bg-black/15 shrink-0" />

              <button
                type="button"
                onClick={() => setMobileFilters(true)}
                className="lg:hidden inline-flex items-center justify-center gap-1.5 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#111111] shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
                {activeFilterChips.length > 0 && (
                  <span className="bg-[#8B0E18] text-white text-[9.5px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                    {activeFilterChips.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Men / Women / Unisex Switcher + Horizontal Sub-Category Navigation Pills */}
        {routeGender ? (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 whitespace-nowrap">
              {activeMainSections.map((sec) => (
                <Link
                  key={sec.key}
                  to={`/${sec.key}`}
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider border transition-colors shrink-0 ${
                    routeGender === sec.key
                      ? sec.key === 'women'
                        ? 'bg-[#8B0E18] text-[#FAFAFA] border-[#8B0E18]'
                        : 'bg-[#0E0E0E] text-[#FAFAFA] border-[#0E0E0E]'
                      : 'bg-white text-[#3A3A3A] border-black/20 hover:border-[#0E0E0E]'
                  }`}
                >
                  {sec.label}
                </Link>
              ))}
              <span className="h-4 w-px bg-black/15 mx-1 shrink-0" />
              <Link
                to={`/${routeGender}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`}
                className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase border transition-colors shrink-0 ${
                  !slug
                    ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                    : 'bg-white text-[#3A3A3A] border-black/20 hover:border-[#0E0E0E]'
                }`}
              >
                All {formatSectionLabel(routeGender)}
                {typeof facets.totalInSection === 'number' ? ` (${facets.totalInSection})` : ''}
              </Link>
              {categories
                .filter(
                  (c) =>
                    c.isActive &&
                    c.status !== 'hidden' &&
                    categoryMatchesSection(c, routeGender)
                )
                .map((cat) => {
                  const catCount =
                    facets.categoryCounts &&
                    Object.prototype.hasOwnProperty.call(facets.categoryCounts, cat.slug)
                      ? facets.categoryCounts[cat.slug]
                      : null;
                  const qs = searchParams.toString();
                  return (
                    <Link
                      key={`${routeGender}-pill-${cat._id}`}
                      to={qs ? `/${routeGender}/${cat.slug}?${qs}` : `/${routeGender}/${cat.slug}`}
                      className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase border transition-colors shrink-0 ${
                        slug === cat.slug
                          ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                          : 'bg-white text-[#3A3A3A] border-black/20 hover:border-[#0E0E0E]'
                      }`}
                    >
                      {cat.name}
                      {catCount !== null && cat.status !== 'coming_soon' ? ` (${catCount})` : ''}
                    </Link>
                  );
                })}
            </div>
          </div>
        ) : (
          (childCategories.length > 0 || activeCategoryDoc?.parentCategory) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {activeCategoryDoc?.parentCategory ? (
                <>
                  <Link
                    to={`/category/${activeCategoryDoc.parentCategory.slug}`}
                    className="rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase border border-black/20 bg-white text-[#3A3A3A] hover:border-[#0E0E0E] transition-colors"
                  >
                    All {activeCategoryDoc.parentCategory.name}
                  </Link>
                  {getChildren(activeCategoryDoc.parentCategory._id).map((sib) => (
                    <Link
                      key={sib._id}
                      to={`/category/${sib.slug}`}
                      className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase border transition-colors ${
                        sib.slug === activeCategoryDoc.slug
                          ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                          : 'bg-white text-[#3A3A3A] border-black/20 hover:border-[#0E0E0E]'
                      }`}
                    >
                      {sib.name}
                    </Link>
                  ))}
                </>
              ) : (
                <>
                  <span className="rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase border bg-[#0E0E0E] text-white border-[#0E0E0E]">
                    All {activeCategoryDoc.name}
                  </span>
                  {childCategories.map((sub) => (
                    <Link
                      key={sub._id}
                      to={`/category/${sub.slug}`}
                      className="rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase border border-black/20 bg-white text-[#3A3A3A] hover:border-[#0E0E0E] transition-colors"
                    >
                      {sub.name}
                    </Link>
                  ))}
                </>
              )}
            </div>
          )
        )}
      </div>

      {/* Coming Soon Drop Lock View */}
      {isComingSoonCategory ? (
        <div className="bg-white grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-2">
          <div className="lg:col-span-4">
            <div className="w-full max-w-[320px] mx-auto lg:mx-0 aspect-[3/4] bg-[#F3F3F3] relative overflow-hidden">
              <img
                src={resolveImageUrl(activeCategoryDoc.image)}
                alt={activeCategoryDoc.name}
                className="w-full h-full object-contain object-center p-2"
              />
              <span className="absolute top-3 left-3 rounded-full bg-[#8B0E18] text-[#FAFAFA] px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                Coming Soon
              </span>
            </div>
          </div>
          <div className="lg:col-span-8 flex flex-col justify-center space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-[#525252]">
              <Lock className="w-3.5 h-3.5 text-[#111111]" /> Upcoming Drop — Purchases Locked
            </div>
            <h2 className="font-display text-xl sm:text-3xl font-semibold uppercase text-[#111111] tracking-tight leading-tight">
              {activeCategoryDoc.name} Collection Dropping Soon.
            </h2>
            {!activeCategoryDoc.description && (
              <p className="text-sm text-[#3A3A3A] leading-relaxed max-w-xl">
                Our {activeCategoryDoc.name} release is currently in final production &amp; quality review. Purchasing is disabled until the collection goes live.
              </p>
            )}
            <div className="flex flex-wrap gap-2.5 pt-2">
              <Link
                to="/shop"
                className="rounded-full bg-[#111111] text-white px-6 py-2.5 text-[11px] font-semibold uppercase tracking-widest hover:bg-[#3A3A3A] transition-colors"
              >
                Explore Live Drops
              </Link>
              <Link
                to="/new-arrivals"
                className="rounded-full border border-black/20 bg-white text-[#111111] px-6 py-2.5 text-[11px] font-semibold uppercase tracking-widest hover:border-[#111111] transition-colors"
              >
                Shop New Arrivals
              </Link>
            </div>
          </div>
        </div>
      ) : (
      <div className="flex gap-6 xl:gap-8 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-60 xl:w-64 shrink-0">
          <div className="sticky top-28 border-[1.5px] border-black/30 bg-white rounded-2xl p-5 shadow-xs">
            <FilterPanel {...filterPanelProps} />
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          {activeFilterChips.length > 0 && (
            <div className="mb-4 pb-3 border-b border-black/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {activeFilterChips.map((chip) => (
                  <button
                    type="button"
                    key={chip.key}
                    onClick={() => handleRemoveChip(chip)}
                    className="rounded-full inline-flex items-center gap-1.5 px-3 py-1 bg-white border-[1.5px] border-black/45 text-[#0E0E0E] hover:border-black text-[11px] font-mono font-medium uppercase transition-colors cursor-pointer"
                  >
                    <span>{chip.label}</span>
                    <X className="w-3 h-3 text-black/60" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-2.5 py-1 text-[11px] font-mono font-bold uppercase underline text-black/70 hover:text-black cursor-pointer"
                >
                  Clear All
                </button>
              </div>
              <span className="text-[11px] font-mono uppercase text-black/60 shrink-0">
                {loading ? 'Updating...' : `${total} Matching`}
              </span>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="aspect-[3/4] bg-neutral-200 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="border border-black/15 bg-white p-12 text-center">
              <p className="font-display text-xl font-bold uppercase">No products found</p>
              <p className="text-xs font-mono text-black/60 mt-2 mb-6">
                {debouncedSearch
                  ? `No products matched "${debouncedSearch}". Try adjusting your search term, colour, size, or price filters.`
                  : 'Try adjusting your category, colour, size, or price filters.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-full border border-[#0E0E0E] bg-[#0E0E0E] text-white px-6 py-2 text-[11px] font-mono uppercase tracking-wider font-semibold hover:bg-[#3A3A3A] transition-colors cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-2.5 gap-y-6 sm:gap-x-4 sm:gap-y-8 lg:gap-x-5 lg:gap-y-10">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>

              {pages > 1 && (
                <div className="mt-10 flex justify-center gap-2">
                  {[...Array(pages)].map((_, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setPage(idx + 1)}
                      className={`w-9 h-9 rounded-full text-xs font-mono font-semibold border cursor-pointer transition-colors ${
                        page === idx + 1
                          ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                          : 'bg-white border-black/20 hover:border-[#0E0E0E]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      )}

      {/* Mobile Filters Drawer */}
      {mobileFilters && (
        <div className="fixed inset-0 z-[80] lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileFilters(false)} />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white h-full flex flex-col border-r border-black/10 shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 px-5 py-4 bg-white shrink-0">
              <span className="font-mono text-xs font-bold uppercase tracking-widest">
                Filters {activeFilterChips.length > 0 ? `(${activeFilterChips.length})` : ''}
              </span>
              <button type="button" onClick={() => setMobileFilters(false)} aria-label="Close filters">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar p-5 bg-white">
              <FilterPanel {...filterPanelProps} />
            </div>
            <div className="p-4 border-t border-black/15 bg-white shrink-0">
              <button
                type="button"
                onClick={() => setMobileFilters(false)}
                className="w-full rounded-full bg-[#0E0E0E] text-white py-2.5 text-[11px] font-mono font-semibold uppercase tracking-wider cursor-pointer hover:bg-[#3A3A3A] transition-colors"
              >
                Show {total} Product{total === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
