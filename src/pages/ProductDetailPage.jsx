import { useEffect, useRef, useState } from 'react';
import { BrandWordmark } from '../components/BrandLogo';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Heart,
  Ruler,
  Star,
  Truck,
  ShieldCheck,
  ZoomIn,
  X,
  Plus,
  Minus,
  Check,
  ChevronDown,
  Ban,
  Upload,
} from 'lucide-react';
import api, {
  cachedGet,
  formatINR,
  getCachedSnapshot,
  invalidateApiCache,
  resolveImageUrl,
  setPageSEO,
  setStructuredData,
} from '../api/client';
import { savePendingAction } from '../utils/pendingAuthAction';
import { trackViewItem } from '../utils/analytics';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/ProductCard';
import ExchangePolicyNotice from '../components/ExchangePolicyNotice';

const SIZE_GUIDES = {
  tops: {
    headers: ['Size', 'Chest (in)', 'Length (in)', 'Shoulder (in)'],
    rows: [
      ['S', '42"', '27.5"', '20.5"'],
      ['M', '44"', '28.5"', '21.5"'],
      ['L', '46"', '29.5"', '22.5"'],
      ['XL', '48"', '30.5"', '23.5"'],
      ['XXL', '50"', '31.5"', '24.5"'],
    ],
  },
  hoodies: {
    headers: ['Size', 'Chest (in)', 'Length (in)', 'Sleeve (in)'],
    rows: [
      ['S', '45"', '26.5"', '23.0"'],
      ['M', '47"', '27.5"', '23.5"'],
      ['L', '49"', '28.5"', '24.0"'],
      ['XL', '52"', '29.5"', '24.5"'],
    ],
  },
  bottoms: {
    headers: ['Size', 'Waist (in)', 'Inseam (in)', 'Leg Opening (in)'],
    rows: [
      ['28', '29"', '30.5"', '9.5"'],
      ['30', '31"', '31.0"', '9.8"'],
      ['32', '33"', '31.5"', '10.2"'],
      ['34', '35"', '32.0"', '10.5"'],
      ['36', '37"', '32.0"', '10.8"'],
    ],
  },
  accessories: {
    headers: ['Size', 'Head Circumference (in)', 'Closure / Fit'],
    rows: [
      ['Free Size', '21.5" – 23.5"', 'Adjustable Strap'],
    ],
  },
};

const SIZE_GUIDE_LABELS = {
  tops: 'Tops / Tees / Shirts',
  hoodies: 'Hoodies & Sweatshirts',
  bottoms: 'Bottom Wear / Cargos',
  accessories: 'Caps & Accessories',
};

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { addToCart } = useCart();
  const { user, toggleWishlist, isWishlisted } = useAuth();
  const { settings } = useStore();
  const { showToast } = useToast();

  const productUrl = `/products/${encodeURIComponent(slug || '')}`;
  const initialSnap = getCachedSnapshot(productUrl);

  const [product, setProduct] = useState(initialSnap?.product || null);
  const [related, setRelated] = useState(initialSnap?.related || []);
  const [reviews, setReviews] = useState(initialSnap?.reviews || []);
  const [loading, setLoading] = useState(!initialSnap?.product);

  const [activeImg, setActiveImg] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);

  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImages, setReviewImages] = useState([]);
  const [uploadingReviewImages, setUploadingReviewImages] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const trackedViewSlugRef = useRef('');

  useEffect(() => {
    let active = true;
    const snap = getCachedSnapshot(productUrl);
    const applyProductData = (data) => {
      const p = data.product;
      setProduct(p);
      if (p?.slug && trackedViewSlugRef.current !== p.slug) {
        trackedViewSlugRef.current = p.slug;
        trackViewItem(p);
      }
      setRelated(data.related || []);
      setReviews(data.reviews || []);

      const defaultCol = p.colors?.[0]?.name || p.variants?.[0]?.color || '';
      setSelectedColor(defaultCol);
      const firstInStock = p.variants?.find(
        (v) => v.color.toLowerCase() === defaultCol.toLowerCase() && v.stock > 0
      );
      setSelectedSize(firstInStock?.size || p.variants?.[0]?.size || '');

      const origin = window.location.origin;
      const priceVal = p.discountPrice && p.discountPrice > 0 ? p.discountPrice : p.price;

      setPageSEO(
        p.seoTitle || `${p.name} | REDVEIN Streetwear`,
        p.seoDescription || p.shortDescription || p.description,
        {
          canonicalPath: `/product/${p.slug}`,
          image: p.images?.[0]?.url,
          type: 'product',
        }
      );

      const productSchema = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.name,
        image: (p.images || []).map((img) => `${origin}${resolveImageUrl(img.url)}`),
        description: p.description,
        sku: p.sku,
        brand: { '@type': 'Brand', name: 'REDVEIN' },
        offers: {
          '@type': 'Offer',
          url: `${origin}/product/${p.slug}`,
          priceCurrency: 'INR',
          price: priceVal,
          availability:
            p.totalStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        },
      };
      if (p.ratingCount > 0) {
        productSchema.aggregateRating = {
          '@type': 'AggregateRating',
          ratingValue: p.ratingAvg,
          reviewCount: p.ratingCount,
        };
      }
      setStructuredData('product', productSchema);

      setStructuredData('breadcrumb', {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
          ...(p.category
            ? [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: p.category.name,
                  item: `${origin}/category/${p.category.slug}`,
                },
              ]
            : []),
          {
            '@type': 'ListItem',
            position: p.category ? 3 : 2,
            name: p.name,
            item: `${origin}/product/${p.slug}`,
          },
        ],
      });
    };

    setActiveImg(0);
    setQty(1);
    if (snap?.product) {
      applyProductData(snap);
      setLoading(false);
    } else {
      setProduct(null);
      setRelated([]);
      setReviews([]);
      setLoading(true);
    }

    const loadProduct = async () => {
      try {
        const data = await cachedGet(productUrl, { ttlMs: 45000 });
        if (!active) return;
        applyProductData(data);
      } catch {
        if (active && !snap?.product) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();

    return () => {
      active = false;
      setStructuredData('product', null);
      setStructuredData('breadcrumb', null);
    };
  }, [slug, productUrl]);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="aspect-[3/4] bg-neutral-200 animate-pulse" />
        <div className="space-y-4">
          <div className="h-8 bg-neutral-200 w-3/4 animate-pulse" />
          <div className="h-6 bg-neutral-200 w-1/3 animate-pulse" />
          <div className="h-40 bg-neutral-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto py-24 text-center px-4">
        <h1 className="font-display text-3xl font-extrabold uppercase">Product Not Found</h1>
        <Link to="/shop" className="mt-6 inline-block bg-[#0E0E0E] text-white px-6 py-3 text-xs font-mono uppercase">
          Return to Shop
        </Link>
      </div>
    );
  }

  const colorVariants = (product.variants || []).filter(
    (v) => v.color.toLowerCase() === selectedColor.toLowerCase()
  );
  const activeVariant =
    colorVariants.find((v) => v.size === selectedSize) || colorVariants[0] || product.variants?.[0];

  const effectivePrice =
    activeVariant?.priceOverride && activeVariant.priceOverride > 0
      ? activeVariant.priceOverride
      : product.discountPrice && product.discountPrice > 0
      ? product.discountPrice
      : product.price;

  const discountPct =
    product.discountPrice && product.discountPrice < product.price
      ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
      : 0;

  const wishlisted = isWishlisted(product._id);
  const guideKey = product.sizeGuideType || 'tops';
  const liveGuide = settings?.sizeGuides?.[guideKey];
  const guide =
    liveGuide && Array.isArray(liveGuide.headers) && liveGuide.headers.length > 0
      ? liveGuide
      : SIZE_GUIDES[guideKey] || SIZE_GUIDES.tops;
  const guideLabel = liveGuide?.label || SIZE_GUIDE_LABELS[guideKey] || 'Tops / Tees / Shirts';
  const guideNote =
    liveGuide?.note ||
    (guideKey === 'accessories'
      ? 'One size fits most with adjustable back closure. Measurements in inches.'
      : 'Garment measurements in inches. Fits are intentionally boxy/oversized — take your true size.');
  const currentImgUrl = product.images?.[activeImg]?.url || product.images?.[0]?.url;

  const handleAddToCart = (redirectCheckout = false) => {
    if (!activeVariant || activeVariant.stock <= 0) {
      showToast('Selected variant is out of stock', 'error');
      return;
    }
    if (!user) {
      const unitPrice =
        activeVariant.priceOverride && activeVariant.priceOverride > 0
          ? activeVariant.priceOverride
          : product.discountPrice && product.discountPrice > 0
          ? product.discountPrice
          : product.price;
      savePendingAction({
        type: 'bag',
        productName: product.name,
        item: {
          productId: product._id,
          name: product.name,
          slug: product.slug,
          image: product.images?.[0]?.url || '',
          size: activeVariant.size,
          color: activeVariant.color,
          sku: activeVariant.sku,
          price: unitPrice,
          mrp: product.price,
          quantity: Math.min(activeVariant.stock, qty),
          maxStock: activeVariant.stock,
        },
        redirectCheckout,
        returnTo: redirectCheckout ? '/checkout' : `${location.pathname}${location.search}`,
      });
      showToast('Please sign in or create an account to continue', 'info');
      navigate(`/account?mode=login&reason=${redirectCheckout ? 'checkout' : 'bag'}`);
      return;
    }
    addToCart(product, activeVariant, qty);
    showToast(`Added ${product.name} (${activeVariant.size}) to bag`);
    if (redirectCheckout) navigate('/checkout');
  };

  const handleReviewImageUpload = async (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;
    if (!user) {
      showToast('Please sign in to upload review photos', 'info');
      navigate('/account');
      return;
    }
    const remaining = 4 - reviewImages.length;
    if (remaining <= 0) {
      showToast('You can attach up to 4 photos per review', 'info');
      return;
    }
    const toUpload = selected.slice(0, remaining);
    const fd = new FormData();
    toUpload.forEach((file) => fd.append('images', file));
    setUploadingReviewImages(true);
    try {
      const { data } = await api.post('/upload/review-images', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrls = (data.files || []).map((f) => f.url).filter(Boolean);
      if (uploadedUrls.length > 0) {
        setReviewImages((prev) => [...prev, ...uploadedUrls].slice(0, 4));
        showToast(`${uploadedUrls.length} photo${uploadedUrls.length === 1 ? '' : 's'} attached`);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not upload photos', 'error');
    } finally {
      setUploadingReviewImages(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to post a review', 'info');
      navigate('/account');
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', {
        productId: product._id,
        rating,
        title: reviewTitle,
        comment: reviewComment,
        images: reviewImages,
      });
      setReviews((prev) => [data.review, ...prev]);
      invalidateApiCache(productUrl);
      setReviewTitle('');
      setReviewComment('');
      setReviewImages([]);
      showToast('Review posted! Thank you.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 w-full">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-[11px] font-mono uppercase tracking-widest text-black/55 mb-5 sm:mb-6 flex items-center gap-2 overflow-x-auto whitespace-nowrap">
        <Link to="/" className="hover:text-black shrink-0">Home</Link>
        <span>/</span>
        <Link
          to={`/${product.gender === 'women' ? 'women' : product.gender === 'unisex' ? 'unisex' : 'men'}`}
          className="hover:text-black shrink-0"
        >
          {product.gender === 'women' ? 'Women' : product.gender === 'unisex' ? 'Unisex' : 'Men'}
        </Link>
        <span>/</span>
        {product.category && (
          <>
            <Link
              to={`/${product.gender === 'women' ? 'women' : product.gender === 'unisex' ? 'unisex' : 'men'}/${product.category.slug}`}
              className="hover:text-black shrink-0"
            >
              {product.category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-black font-semibold truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Sticky Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-28 lg:self-start flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 min-w-0 justify-center">
          {product.images?.length > 1 && (
            <div className="flex sm:flex-col gap-2.5 sm:gap-3 overflow-x-auto sm:w-20 shrink-0">
              {product.images.map((img, idx) => (
                <button
                  key={`${product._id}-thumb-${idx}`}
                  onClick={() => setActiveImg(idx)}
                  className={`aspect-[4/5] w-16 sm:w-full rounded-lg border bg-white overflow-hidden shrink-0 flex items-center justify-center transition-all ${
                    activeImg === idx ? 'border-black ring-1 ring-black' : 'border-black/10 opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveImageUrl(img.url)}
                    alt={img.alt || `${product.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-contain object-center"
                  />
                </button>
              ))}
            </div>
          )}

          <div
            onClick={() => {
              setLightboxUrl('');
              setZoomOpen(true);
            }}
            className="relative flex-1 w-full max-w-[460px] aspect-[4/5] max-h-[500px] bg-white overflow-hidden cursor-zoom-in group flex items-center justify-center"
          >
            <img
              key={`${product._id}-main-${currentImgUrl}`}
              src={resolveImageUrl(currentImgUrl)}
              alt={product.images?.[activeImg]?.alt || `${product.name} - REDVEIN Unisex Streetwear`}
              fetchPriority="high"
              className="w-full h-full object-contain object-center group-hover:scale-[1.03] transition-transform duration-500"
            />
            <span className="absolute bottom-3 right-3 rounded-full bg-white/95 backdrop-blur-sm border border-black/15 shadow-xs px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-[#111111] flex items-center gap-1.5 group-hover:border-black/40 transition-colors">
              <ZoomIn className="w-3.5 h-3.5" /> Zoom
            </span>
          </div>
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-widest text-black/55">
              SKU: {activeVariant?.sku || product.sku}
            </span>
            {product.ratingCount > 0 && (
              <div className="flex items-center gap-1 text-xs font-mono">
                <Star className="w-3.5 h-3.5 fill-black" />
                <span className="font-bold">{product.ratingAvg}</span>
                <span className="text-black/50">({product.ratingCount})</span>
              </div>
            )}
          </div>

          <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-semibold uppercase tracking-tight mt-2 text-[#111111]">
            {product.name}
          </h1>

          <div className="flex items-baseline gap-3 mt-4 font-mono">
            <span className="text-2xl font-bold">{formatINR(effectivePrice)}</span>
            {discountPct > 0 && (
              <>
                <span className="text-base text-black/45 line-through">{formatINR(product.price)}</span>
                <span className="bg-[#8B0E18] text-white text-[11px] font-bold px-2 py-0.5 uppercase">
                  SAVE {discountPct}%
                </span>
              </>
            )}
          </div>
          <p className="text-[11px] font-mono text-black/55 mt-1">Inclusive of all taxes</p>

          <p className="text-sm text-black/80 mt-5 leading-relaxed">{product.description}</p>

          {/* Colors */}
          {product.colors?.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-mono uppercase font-bold mb-2.5">
                Color: <span className="font-normal text-black/70">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c, cIdx) => (
                  <button
                    key={c.name}
                    onClick={() => {
                      setSelectedColor(c.name);
                      const match = product.variants?.find(
                        (v) => v.color.toLowerCase() === c.name.toLowerCase() && v.stock > 0
                      );
                      if (match) setSelectedSize(match.size);
                      if (product.images?.[cIdx]) setActiveImg(cIdx);
                    }}
                    className={`rounded-full flex items-center gap-2 px-3.5 py-1.5 border text-[11px] font-mono uppercase transition-colors ${
                      selectedColor === c.name
                        ? 'border-[#0E0E0E] bg-[#0E0E0E] text-white'
                        : 'border-black/20 bg-white hover:border-[#0E0E0E]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/40"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sizes */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-mono uppercase font-bold">
                Size: <span className="font-normal text-black/70">{selectedSize}</span>
              </p>
              <button
                onClick={() => setSizeGuideOpen(true)}
                className="flex items-center gap-1 text-xs font-mono underline hover:text-black/60"
              >
                <Ruler className="w-3.5 h-3.5" /> Size Guide
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {colorVariants.map((v) => {
                const out = v.stock <= 0;
                const active = selectedSize === v.size;
                return (
                  <button
                    key={v._id || v.size}
                    disabled={out}
                    onClick={() => {
                      setSelectedSize(v.size);
                      setQty(1);
                    }}
                    className={`rounded-full py-2 border text-xs font-mono font-semibold uppercase transition-colors ${
                      out
                        ? 'bg-neutral-100 text-black/30 border-black/10 line-through cursor-not-allowed'
                        : active
                        ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                        : 'bg-white border-black/20 hover:border-[#0E0E0E]'
                    }`}
                  >
                    {v.size}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] font-mono mt-2">
              {product.category?.status === 'coming_soon' ? (
                <span className="inline-block bg-[#8B0E18] text-[#FAFAFA] px-2.5 py-1 font-bold uppercase tracking-wider">
                  COMING SOON — DROP NOT RELEASED FOR PURCHASE YET
                </span>
              ) : !activeVariant || activeVariant.stock <= 0 ? (
                <span className="text-[#8B0E18] font-semibold">OUT OF STOCK</span>
              ) : activeVariant.stock <= 5 ? (
                <span className="text-[#8B0E18] font-semibold">
                  HURRY! ONLY {activeVariant.stock} LEFT IN STOCK
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> IN STOCK ({activeVariant.stock} AVAILABLE)
                </span>
              )}
            </p>
          </div>

          {/* Qty & CTA */}
          <div className="mt-6 space-y-3">
            <div className="flex gap-2.5 sm:gap-3">
              <div className="h-11 flex items-center rounded-full border border-black/20 bg-white shrink-0 overflow-hidden">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={product.category?.status === 'coming_soon'}
                  className="h-full px-3.5 hover:bg-[#0E0E0E] hover:text-white disabled:opacity-40 transition-colors"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 text-xs font-mono font-semibold tabular-nums">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(activeVariant?.stock || 1, q + 1))}
                  disabled={product.category?.status === 'coming_soon'}
                  className="h-full px-3.5 hover:bg-[#0E0E0E] hover:text-white disabled:opacity-40 transition-colors"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                onClick={() => handleAddToCart(false)}
                disabled={
                  product.category?.status === 'coming_soon' ||
                  !activeVariant ||
                  activeVariant.stock <= 0
                }
                className="flex-1 h-11 rounded-full bg-[#0E0E0E] text-white text-[11px] font-mono font-semibold uppercase tracking-[0.16em] hover:bg-[#3A3A3A] disabled:bg-neutral-200 disabled:text-neutral-500 disabled:cursor-not-allowed transition-colors"
              >
                {product.category?.status === 'coming_soon'
                  ? 'Coming Soon'
                  : !activeVariant || activeVariant.stock <= 0
                  ? 'Out of Stock'
                  : 'Add to Bag'}
              </button>

              <button
                onClick={async () => {
                  if (!user) {
                    savePendingAction({
                      type: 'wishlist',
                      productId: product._id,
                      productName: product.name,
                      returnTo: `${location.pathname}${location.search}`,
                    });
                    showToast('Please sign in or create an account to save items to wishlist', 'info');
                    navigate('/account?mode=login&reason=wishlist');
                    return;
                  }
                  const added = await toggleWishlist(product);
                  showToast(added ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
                }}
                className={`h-11 w-11 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                  wishlisted ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]' : 'bg-white border-black/20 hover:border-[#0E0E0E]'
                }`}
                aria-label="Toggle Wishlist"
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              onClick={() => handleAddToCart(true)}
              disabled={!activeVariant || activeVariant.stock <= 0}
              className="w-full h-11 rounded-full bg-white text-[#0E0E0E] border border-black/20 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              Buy Now — Express Checkout
            </button>
          </div>

          {/* COD Unavailable & Exchange Policy Notices (clean open white rows) */}
          <div className="mt-6 border-t border-black/10 divide-y divide-black/10">
            <div className="flex items-start gap-3 py-3.5 text-xs text-[#52525B]">
              <Ban className="w-4 h-4 text-[#8B0E18] shrink-0 mt-0.5" strokeWidth={1.9} />
              <p className="leading-relaxed">
                <strong className="font-semibold text-[#111111]">Cash on Delivery Not Available</strong>
                {' — '}Prepaid online payments only.
              </p>
            </div>
            <div className="py-3.5">
              <ExchangePolicyNotice />
            </div>
          </div>

          {/* Product Information Accordions */}
          <div className="border-t border-black/10 divide-y divide-black/10 text-xs">
            {(product.fitType || product.fabricAndCare?.trim()) && (
              <details open className="py-4 group">
                <summary className="flex items-center justify-between font-semibold uppercase tracking-[0.12em] text-[#111111] cursor-pointer list-none">
                  Fabric, Fit &amp; Care <ChevronDown className="w-4 h-4 text-black/60 group-open:rotate-180 transition-transform" />
                </summary>
                <div className="mt-2.5 text-[#525252] space-y-1 leading-relaxed text-[13px]">
                  {product.fitType && (
                    <p><strong className="text-[#111111]">Fit:</strong> {product.fitType}</p>
                  )}
                  {product.fabricAndCare?.trim() && (
                    <p>{product.fabricAndCare}</p>
                  )}
                </div>
              </details>
            )}
            <details open className="py-4 group">
              <summary className="flex items-center justify-between font-semibold uppercase tracking-[0.12em] text-[#111111] cursor-pointer list-none">
                Shipping &amp; Payment <ChevronDown className="w-4 h-4 text-black/60 group-open:rotate-180 transition-transform" />
              </summary>
              <div className="mt-2.5 text-[#525252] space-y-2 leading-relaxed text-[13px]">
                <p className="flex items-start gap-2.5">
                  <Truck className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" />
                  <span>Free express delivery on orders ₹1,999+ across India.</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" />
                  <span>
                    Pay safely online via Razorpay (UPI, Cards &amp; Netbanking).{' '}
                    <strong className="text-[#111111]">Prepaid orders only.</strong>
                  </span>
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* REVIEWS SECTION */}
      <section className="mt-14 sm:mt-16 pt-10 sm:pt-12 border-t border-black/15">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-5">
            <h2 className="font-display text-xl sm:text-2xl font-semibold uppercase text-[#111111]">Customer Reviews</h2>
            <p className="text-xs font-mono text-black/60 mt-1">
              {reviews.length} Verified &amp; Community Reviews
            </p>

            <form onSubmit={handleReviewSubmit} className="mt-6 bg-white rounded-xl border border-black/10 p-5 sm:p-6 space-y-3.5">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider">Write a Review</h3>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    className="p-0.5"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star className={`w-5 h-5 ${star <= rating ? 'fill-black text-black' : 'text-black/25'}`} />
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder="Headline (e.g. Heavyweight perfection)"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="w-full border border-black/25 px-3 py-2 text-xs font-mono focus:border-black focus:outline-none"
              />
              <textarea
                rows={3}
                required
                placeholder="Share fit, fabric quality, and sizing feedback..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full border border-black/25 px-3 py-2 text-xs font-mono focus:border-black focus:outline-none"
              />
              {/* Optional customer photo upload */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-black/65">
                    Add Photos (optional, max 4)
                  </span>
                  <label
                    className={`inline-flex items-center gap-1.5 rounded-full border border-black/25 bg-white px-3.5 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#0E0E0E] hover:border-black cursor-pointer transition-colors ${
                      uploadingReviewImages || reviewImages.length >= 4 ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  >
                    <Upload className="w-3 h-3" />
                    {uploadingReviewImages ? 'Uploading...' : 'Upload Photo'}
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleReviewImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {reviewImages.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {reviewImages.map((imgUrl, idx) => (
                      <div key={imgUrl} className="relative w-16 h-16 border border-black/15 bg-white overflow-hidden">
                        <img
                          src={resolveImageUrl(imgUrl)}
                          alt={`Review upload ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setReviewImages((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="Remove photo"
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black text-white flex items-center justify-center"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={submittingReview || uploadingReviewImages}
                className="rounded-full bg-[#0E0E0E] text-white px-6 py-2 text-[11px] font-mono font-semibold uppercase tracking-wider hover:bg-[#3A3A3A] transition-colors disabled:opacity-50"
              >
                {submittingReview ? 'Submitting...' : 'Post Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="bg-white rounded-xl border border-black/10 p-8 text-center text-xs text-black/60">
                No reviews yet. Be the first to review this drop!
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev._id} className="bg-white rounded-xl border border-black/10 p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase">{rev.userName}</span>
                      {rev.isVerifiedBuyer && (
                        <span className="bg-[#EFEFF1] text-[#0E0E0E] border border-black/15 text-[10px] font-mono font-bold px-2 py-0.5 uppercase">
                          Verified Buyer
                        </span>
                      )}
                    </div>
                    <div className="flex gap-0.5">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-black" />
                      ))}
                    </div>
                  </div>
                  {rev.title && <h3 className="text-sm font-bold mt-2">{rev.title}</h3>}
                  <p className="text-xs sm:text-sm text-black/75 mt-1 leading-relaxed">{rev.comment}</p>
                  {rev.images?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {rev.images.map((imgUrl, idx) => (
                        <button
                          key={`${rev._id}-img-${idx}`}
                          type="button"
                          onClick={() => {
                            setLightboxUrl(imgUrl);
                            setZoomOpen(true);
                          }}
                          className="w-20 h-20 sm:w-24 sm:h-24 border border-black/15 overflow-hidden bg-white cursor-zoom-in hover:border-black transition-colors"
                        >
                          <img
                            src={resolveImageUrl(imgUrl)}
                            alt={`${rev.userName} review photo ${idx + 1}`}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                  {rev.adminReply && (
                    <div className="mt-3 bg-[#FAFAFA] border-l-2 border-black p-3 text-xs font-mono">
                      <span className="font-bold uppercase">
                        <BrandWordmark
                          name="REDVEIN"
                          variant="dark"
                          className="text-[0.92em] tracking-[0.1em]"
                        />{' '}
                        Reply:{' '}
                      </span>
                      {rev.adminReply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* RELATED PRODUCTS */}
      {related.length > 0 && (
        <section className="mt-14 sm:mt-16 pt-10 sm:pt-12 border-t border-black/15">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase mb-7">
            Complete The Fit
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* IMAGE ZOOM MODAL */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-[90] bg-black/90 flex items-center justify-center p-4"
          onClick={() => {
            setZoomOpen(false);
            setLightboxUrl('');
          }}
        >
          <button
            onClick={() => {
              setZoomOpen(false);
              setLightboxUrl('');
            }}
            className="absolute top-5 right-5 text-white bg-black/60 p-2 border border-white/30"
            aria-label="Close zoom"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={resolveImageUrl(lightboxUrl || currentImgUrl)}
            alt={product.name}
            className="max-h-[90vh] max-w-full object-contain"
          />
        </div>
      )}

      {/* SIZE GUIDE MODAL */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-[90] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border border-black max-w-lg w-full p-6">
            <div className="flex items-center justify-between border-b border-black/15 pb-3 mb-4">
              <h3 className="font-display font-bold text-lg uppercase">
                Size Guide ({guideLabel})
              </h3>
              <button onClick={() => setSizeGuideOpen(false)} aria-label="Close size guide">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs font-mono text-black/60 mb-4">
              {guideNote}
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono border border-black/15">
                <thead className="bg-[#0E0E0E] text-white">
                  <tr>
                    {guide.headers.map((h) => (
                      <th key={h} className="p-2.5 text-left uppercase">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {guide.rows.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, i) => (
                        <td key={i} className={`p-2.5 ${i === 0 ? 'font-bold' : ''}`}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
