import { memo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { formatINR, resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { prefetchProduct } from '../utils/prefetch';
import { savePendingAction } from '../utils/pendingAuthAction';

const ProductCard = memo(function ProductCard({ product }) {
  const { user, toggleWishlist, isWishlisted } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [hovered, setHovered] = useState(false);

  const wishlisted = isWishlisted(product._id);
  const firstUrl = product.images?.[0]?.url || '';
  const secondUrl = product.images?.[1]?.url || '';
  const hasSecondary = Boolean(secondUrl && secondUrl !== firstUrl);

  const primaryImg = resolveImageUrl(firstUrl);
  const secondaryImg = hasSecondary && hovered ? resolveImageUrl(secondUrl) : '';

  const effectivePrice =
    product.discountPrice && product.discountPrice > 0 ? product.discountPrice : product.price;
  const discountPct =
    product.discountPrice && product.discountPrice < product.price
      ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
      : 0;

  const availableVariants = (product.variants || []).filter((v) => v.stock > 0);
  const uniqueSizes = [...new Set(availableVariants.map((v) => v.size))].slice(0, 5);

  const isComingSoon = product.category?.status === 'coming_soon';

  const handleQuickAdd = (size) => {
    if (isComingSoon) return;
    const variant = availableVariants.find((v) => v.size === size);
    if (!variant) return;
    if (!user) {
      const unitPrice =
        variant.priceOverride && variant.priceOverride > 0
          ? variant.priceOverride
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
          size: variant.size,
          color: variant.color,
          sku: variant.sku,
          price: unitPrice,
          mrp: product.price,
          quantity: 1,
          maxStock: variant.stock,
        },
        redirectCheckout: false,
        returnTo: `${location.pathname}${location.search}`,
      });
      showToast('Please sign in or create an account to add items to your bag', 'info');
      navigate('/account?mode=login&reason=bag');
      return;
    }
    addToCart(product, variant, 1);
    showToast(`Added ${product.name} (${size}) to bag`);
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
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
  };

  const handlePrefetch = () => {
    if (!hovered) setHovered(true);
    prefetchProduct(product.slug);
  };

  return (
    <article
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
      className="group flex flex-col bg-white border border-black/10 hover:border-black/40 transition-all duration-300 min-w-0"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-[#E9EAEE]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            key={`primary-${product._id}-${firstUrl}`}
            src={primaryImg}
            alt={product.images?.[0]?.alt || `${product.name} - REDVEIN Unisex Streetwear`}
            loading="lazy"
            decoding="async"
            className={`w-full h-full object-cover object-top transition-all duration-500 ${
              hasSecondary ? 'group-hover:opacity-0' : 'group-hover:scale-105'
            }`}
          />
          {hasSecondary && hovered && (
            <img
              key={`secondary-${product._id}-${secondUrl}`}
              src={secondaryImg}
              alt={product.images?.[1]?.alt || `${product.name} alternate view`}
              decoding="async"
              className="w-full h-full object-cover object-top absolute inset-0 opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
            />
          )}
        </Link>

        {/* Wishlist button (top-right only so garment remains 100% visible on mobile & desktop) */}
        <button
          onClick={handleWishlist}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 p-1.5 sm:p-2 rounded-full border transition-colors z-10 ${
            wishlisted
              ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
              : 'bg-white/90 text-[#0E0E0E] border-black/15 hover:bg-[#0E0E0E] hover:text-white'
          }`}
        >
          <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={wishlisted ? { fill: 'currentColor' } : undefined} />
        </button>

        {/* Quick Size Add Bar on Desktop Hover (hidden for Coming Soon drops) */}
        {!isComingSoon && uniqueSizes.length > 0 && (
          <div className="hidden lg:flex flex-col gap-1.5 absolute inset-x-2.5 bottom-2.5 bg-white/95 backdrop-blur-sm border border-black/25 p-2 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-200 z-10">
            <span className="text-[10px] font-mono uppercase tracking-widest text-black/60 flex items-center gap-1">
              <ShoppingBag className="w-3 h-3" /> Quick Add Size
            </span>
            <div className="flex flex-wrap gap-1">
              {uniqueSizes.map((sz) => (
                <button
                  key={sz}
                  onClick={() => handleQuickAdd(sz)}
                  className="flex-1 min-w-[28px] py-1 rounded-full text-[11px] font-mono font-semibold border border-black/20 hover:bg-[#0E0E0E] hover:text-white transition-colors"
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between gap-2 min-w-0">
        <div className="min-w-0">
          {(isComingSoon || product.totalStock <= 0 || product.isNewArrival || product.isBestSeller) && (
            <div className="flex flex-wrap items-center gap-1 mb-1.5">
              {isComingSoon ? (
                <span className="bg-[#8B0E18] text-[#FAFAFA] text-[8px] sm:text-[9px] font-bold px-1.5 py-0.5 uppercase tracking-wider">
                  Coming Soon
                </span>
              ) : product.totalStock <= 0 ? (
                <span className="bg-[#0E0E0E] text-white text-[8px] sm:text-[9px] font-mono font-bold px-1.5 py-0.5 uppercase tracking-wider">
                  Sold Out
                </span>
              ) : (
                <>
                  {product.isNewArrival && (
                    <span className="bg-[#FAFAFA] text-[#0E0E0E] border border-black/20 text-[8px] sm:text-[9px] font-mono font-bold px-1.5 py-0.5 uppercase tracking-wider">
                      New Drop
                    </span>
                  )}
                  {product.isBestSeller && (
                    <span className="bg-[#0E0E0E] text-white text-[8px] sm:text-[9px] font-mono font-semibold px-1.5 py-0.5 uppercase tracking-wider">
                      Best Seller
                    </span>
                  )}
                </>
              )}
            </div>
          )}

          <p className="text-[10px] font-mono uppercase tracking-widest text-black/50 truncate">
            {product.category?.name || 'Streetwear'}
          </p>
          <h3 className="mt-0.5">
            <Link
              to={`/product/${product.slug}`}
              className="text-xs sm:text-[13px] font-bold uppercase tracking-tight leading-snug hover:underline line-clamp-2 block"
            >
              {product.name}
            </Link>
          </h3>
        </div>

        <div className="flex items-center justify-between gap-1.5 pt-1">
          <div className="flex flex-wrap items-baseline gap-1 sm:gap-1.5 font-mono min-w-0">
            <span className="text-xs sm:text-sm font-bold">{formatINR(effectivePrice)}</span>
            {discountPct > 0 && (
              <>
                <span className="text-[10px] sm:text-[11px] text-black/45 line-through">
                  {formatINR(product.price)}
                </span>
                <span className="text-[9px] sm:text-[10px] font-bold text-[#8B0E18] bg-[#8B0E18]/10 px-1 py-0.5 leading-none">
                  -{discountPct}%
                </span>
              </>
            )}
          </div>

          {product.colors?.length > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              {product.colors.slice(0, 3).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="w-3 h-3 rounded-full border border-black/30"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
});

export default ProductCard;
