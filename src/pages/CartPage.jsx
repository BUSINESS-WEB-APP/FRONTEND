import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, Tag, ArrowRight, ShoppingBag, Ban } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import ExchangePolicyNotice from '../components/ExchangePolicyNotice';
import api, { formatINR, resolveImageUrl, setPageSEO } from '../api/client';
import { savePendingAction } from '../utils/pendingAuthAction';

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, coupon, setCoupon } = useCart();
  const { user } = useAuth();
  const { settings } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState(coupon?.code || '');
  const [applying, setApplying] = useState(false);

  const handleCheckout = () => {
    if (!user) {
      savePendingAction({ type: 'checkout', legacyItems: items, returnTo: '/checkout' });
      showToast('Please sign in or create an account to proceed to checkout', 'info');
      navigate('/account?mode=login&reason=checkout');
      return;
    }
    navigate('/checkout');
  };

  useEffect(() => {
    setPageSEO('Shopping Bag | REDVEIN', 'Review your streetwear bag and apply promo codes.', {
      noIndex: true,
    });
  }, []);

  const freeThreshold = settings?.shippingConfig?.freeShippingThreshold ?? 1999;
  const standardFee = settings?.shippingConfig?.standardShippingFee ?? 99;
  const discountAmount = coupon?.discountAmount || 0;
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee = afterDiscount >= freeThreshold || afterDiscount === 0 ? 0 : standardFee;
  const total = afterDiscount + shippingFee;

  const applyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    try {
      const { data } = await api.post('/coupons/validate', {
        code: couponInput.trim(),
        subtotal,
      });
      setCoupon({ code: data.coupon.code, discountAmount: data.discountAmount });
      showToast(`Coupon ${data.coupon.code} applied (-${formatINR(data.discountAmount)})`);
    } catch (err) {
      setCoupon(null);
      showToast(err.response?.data?.message || 'Invalid coupon', 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <section className="rounded-2xl bg-[#0E0E0E] text-white border border-black/20 p-6 sm:p-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-[0_20px_50px_-28px_rgba(14,14,14,0.3)]">
        <div>
          <div className="inline-flex items-center gap-2.5 mb-2">
            <span className="w-5 h-[1.5px] bg-[#E04B56]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E04B56] font-bold">
              Your Order Review
            </span>
          </div>
          <h1 className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-white">
            Shopping Bag
          </h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-[10px] font-mono uppercase tracking-widest text-white/85 shrink-0 self-start sm:self-auto">
          <ShoppingBag className="w-3.5 h-3.5 text-[#E04B56]" /> {items.length}{' '}
          {items.length === 1 ? 'Item' : 'Items'}
        </span>
      </section>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-black/10 p-12 sm:p-16 text-center shadow-[0_20px_50px_-28px_rgba(14,14,14,0.08)]">
          <div className="w-14 h-14 rounded-full bg-[#0E0E0E] text-[#E04B56] flex items-center justify-center mx-auto mb-5">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <p className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-[#0E0E0E]">
            Your bag is empty
          </p>
          <p className="text-xs font-mono text-[#52525B] mt-2 mb-6">
            Add heavyweight streetwear essentials to your bag to get started.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-[#0E0E0E] text-white px-7 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-widest hover:bg-[#8B0E18] transition-colors"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex gap-4 sm:gap-6 bg-white rounded-2xl border border-black/10 p-4 sm:p-5 shadow-[0_14px_38px_-26px_rgba(14,14,14,0.12)]"
              >
                <Link
                  to={`/product/${item.slug}`}
                  className="w-24 sm:w-28 aspect-[3/4] rounded-xl overflow-hidden bg-neutral-100 shrink-0"
                >
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="w-full h-full object-contain object-center p-0.5 bg-[#FAFAFA]"
                  />
                </Link>
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div className="flex justify-between gap-4">
                    <div className="min-w-0">
                      <Link
                        to={`/product/${item.slug}`}
                        className="font-bold text-sm sm:text-base uppercase hover:underline block truncate"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs font-mono text-black/60 mt-1">
                        SIZE: {item.size} • COLOR: {item.color} • SKU: {item.sku}
                      </p>
                    </div>
                    <button
                      onClick={() => removeItem(item.productId, item.size, item.color)}
                      className="text-black/40 hover:text-[#8B0E18] p-1 shrink-0"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center rounded-full border border-black/25 overflow-hidden">
                      <button
                        onClick={() =>
                          updateQuantity(item.productId, item.size, item.color, item.quantity - 1)
                        }
                        className="px-3 py-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-mono font-bold">{item.quantity}</span>
                      <button
                        onClick={() =>
                          updateQuantity(item.productId, item.size, item.color, item.quantity + 1)
                        }
                        className="px-3 py-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="font-mono font-bold text-base">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-2xl border border-black/15 p-6 sticky top-28 space-y-5">
              <h2 className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-[#0E0E0E]">Order Summary</h2>

              <form onSubmit={applyCoupon} className="flex gap-2">
                <div className="bright-field-wrap flex-1 flex items-center px-3">
                  <Tag className="w-3.5 h-3.5 text-black/55 mr-2 shrink-0" />
                  <input
                    type="text"
                    placeholder="COUPON (E.G. RV10)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="w-full py-2.5 text-xs font-mono uppercase bg-transparent focus:outline-none min-w-0"
                  />
                </div>
                <button
                  type="submit"
                  disabled={applying}
                  className="rounded-full bg-[#0E0E0E] text-white px-5 py-2 text-[11px] font-mono font-semibold uppercase tracking-wider shrink-0 hover:bg-[#3A3A3A] transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </form>

              {coupon && (
                <div className="flex items-center justify-between bg-[#EFEFF1] border border-black/20 px-3 py-2 text-xs font-mono">
                  <span>Applied: {coupon.code}</span>
                  <button
                    onClick={() => {
                      setCoupon(null);
                      setCouponInput('');
                    }}
                    className="underline font-bold"
                  >
                    Remove
                  </button>
                </div>
              )}

              <div className="space-y-2.5 text-xs font-mono border-t border-black/15 pt-4">
                <div className="flex justify-between">
                  <span className="text-black/70">SUBTOTAL</span>
                  <span className="font-bold">{formatINR(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>COUPON DISCOUNT</span>
                    <span className="font-bold">-{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-black/70">SHIPPING</span>
                  <span className="font-bold">{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</span>
                </div>
                <div className="flex justify-between text-base border-t border-black/15 pt-3">
                  <span className="font-bold">TOTAL</span>
                  <span className="font-bold">{formatINR(total)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 border border-black/15 bg-[#FAFAFA] px-3 py-2 text-[11px] font-mono">
                <Ban className="w-3.5 h-3.5 text-[#8B0E18] shrink-0" />
                <span>Cash on Delivery Not Available • Online Payment Only</span>
              </div>

              <ExchangePolicyNotice />

              <button
                type="button"
                onClick={handleCheckout}
                className="w-full rounded-full bg-[#0E0E0E] text-white py-3 text-[11px] font-mono font-semibold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-[#8B0E18] transition-colors cursor-pointer"
              >
                Proceed To Checkout <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
