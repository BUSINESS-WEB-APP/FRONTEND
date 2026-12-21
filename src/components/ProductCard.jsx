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
      className="group flex flex-col bg-white min-w-0"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-[#FAFAFA] flex items-center justify-center">
        <Link to={`/product/${product.slug}`} className="flex items-center justify-center w-full h-full p-2 sm:p-3">
          <img
            key={`primary-${product._id}-${firstUrl}`}
            src={primaryImg}
            alt={product.images?.[0]?.alt || `${product.name} - REDVEIN Unisex Streetwear`}
            loading="lazy"
            decoding="async"
            className={`max-w-full max-h-full w-auto h-auto object-contain object-center transition-all duration-500 ${
              hasSecondary ? 'group-hover:opacity-0' : 'group-hover:scale-[1.03]'
            }`}
          />
          {hasSecondary && hovered && (
            <img
              key={`secondary-${product._id}-${secondUrl}`}
              src={secondaryImg}
              alt={product.images?.[1]?.alt || `${product.name} alternate view`}
              decoding="async"
              className="w-full h-full object-contain object-center p-2 sm:p-3 absolute inset-0 opacity-0 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-500"
            />
          )}
        </Link>

        {/* Minimal Status Pill (bottom-left over photo, matching clean editorial look) */}
        {(isComingSoon || product.totalStock <= 0 || discountPct > 0) && (
          <span className="absolute bottom-2.5 left-2.5 bg-[#111111] text-white text-[11px] font-medium px-3 py-0.5 rounded-full leading-tight z-10 pointer-events-none">
            {isComingSoon ? 'Coming Soon' : product.totalStock <= 0 ? 'Sold Out' : 'Sale'}
          </span>
        )}

        {/* Minimal Wishlist Heart (subtle top-right) */}
        <button
          onClick={handleWishlist}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-2 right-2 p-1.5 rounded-full transition-all z-10 ${
            wishlisted
              ? 'bg-[#111111] text-white opacity-100'
              : 'bg-white/80 text-[#111111] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-[#111111] hover:text-white'
          }`}
        >
          <Heart className="w-3.5 h-3.5" style={wishlisted ? { fill: 'currentColor' } : undefined} />
        </button>

        {/* Quick Size Add Bar on Desktop Hover (hidden for Coming Soon drops) */}
        {!isComingSoon && uniqueSizes.length > 0 && (
          <div className="hidden lg:flex flex-col gap-1.5 absolute inset-x-2.5 bottom-2.5 bg-white/95 backdrop-blur-sm border border-black/15 p-2 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-200 z-20">
            <span className="text-[10px] uppercase tracking-widest text-[#111111] flex items-center gap-1">
              <ShoppingBag className="w-3 h-3" /> Quick Add Size
            </span>
            <div className="flex flex-wrap gap-1">
              {uniqueSizes.map((sz) => (
                <button
                  key={sz}
                  onClick={() => handleQuickAdd(sz)}
                  className="flex-1 min-w-[28px] py-1 rounded-full text-[11px] font-medium border border-black/20 text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pure White Minimal Typography Info */}
      <div className="pt-2.5 sm:pt-3 pb-1 flex flex-col gap-0.5 min-w-0">
        <h3 className="min-w-0">
          <Link
            to={`/product/${product.slug}`}
            className="text-[12px] sm:text-[13px] font-medium uppercase tracking-[0.06em] text-[#111111] leading-snug hover:underline line-clamp-1 block"
          >
            {product.name}
          </Link>
        </h3>

        <div className="flex flex-wrap items-baseline gap-2 text-[#111111] tabular-nums min-w-0">
          {discountPct > 0 && (
            <span className="text-[12px] sm:text-[13px] text-[#6B6B6B] line-through">
              {formatINR(product.price)}
            </span>
          )}
          <span className="text-[13px] sm:text-[15px] font-normal text-[#111111]">
            {formatINR(effectivePrice)}
          </span>
        </div>
      </div>
    </article>
  );
});

export default ProductCard;
