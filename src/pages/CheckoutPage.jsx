import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, CreditCard, Lock, Tag, CheckCircle2, X, Ban } from 'lucide-react';
import api, { formatINR, invalidateApiCache, resolveImageUrl, setPageSEO } from '../api/client';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { savePendingAction } from '../utils/pendingAuthAction';
import { trackBeginCheckout, trackPurchase } from '../utils/analytics';
import ExchangePolicyNotice from '../components/ExchangePolicyNotice';
import { BrandWordmark } from '../components/BrandLogo';

function loadRazorpayScript() {
  if (typeof window === 'undefined' || window.Razorpay) return Promise.resolve(true);
  const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
  if (existing) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { items, coupon, setCoupon, clearCart } = useCart();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { settings } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const redirectedRef = useRef(false);
  const trackedCheckoutRef = useRef(false);
  const finalizingRef = useRef(false);

  useEffect(() => {
    if (!authLoading && !user && !redirectedRef.current) {
      redirectedRef.current = true;
      savePendingAction({ type: 'checkout', legacyItems: items, returnTo: '/checkout' });
      showToast('Please sign in or create an account to complete checkout', 'info');
      navigate('/account?mode=login&reason=checkout', { replace: true });
    }
  }, [authLoading, user, items, navigate, showToast]);

  const [quote, setQuote] = useState(null);
  const [couponInput, setCouponInput] = useState(coupon?.code || '');
  const [placing, setPlacing] = useState(false);

  // Built-in Razorpay Test Sandbox Modal (used when backend runs in demoMode)
  const [demoModal, setDemoModal] = useState(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
  });

  useEffect(() => {
    setPageSEO('Checkout | REDVEIN', 'Complete your REDVEIN order securely via Razorpay.', {
      noIndex: true,
    });
    loadRazorpayScript();
  }, []);

  useEffect(() => {
    if (user) {
      const def = user.addresses?.find((a) => a.isDefault) || user.addresses?.[0];
      setForm((prev) => ({
        ...prev,
        fullName: def?.fullName || user.name || prev.fullName,
        email: user.email || prev.email,
        phone: def?.phone || user.phone || prev.phone,
        line1: def?.line1 || prev.line1,
        line2: def?.line2 || prev.line2,
        city: def?.city || prev.city,
        state: def?.state || prev.state,
        pincode: def?.pincode || prev.pincode,
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && user && items.length > 0 && !trackedCheckoutRef.current) {
      trackedCheckoutRef.current = true;
      trackBeginCheckout(
        items,
        quote?.totalAmount,
        coupon?.code
      );
    }
  }, [authLoading, user, items, quote?.totalAmount, coupon?.code]);

  useEffect(() => {
    if (items.length === 0) return;
    const fetchQuote = async () => {
      try {
        const { data } = await api.post('/orders/checkout-quote', {
          items,
          couponCode: coupon?.code || '',
        });
        setQuote(data);
      } catch (err) {
        if (coupon) {
          setCoupon(null);
          showToast(err.response?.data?.message || 'Coupon removed', 'error');
        }
      }
    };
    fetchQuote();
  }, [items, coupon, setCoupon, showToast]);

  const handleSelectSavedAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 || '',
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
    }));
  };

  const applyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    try {
      const { data } = await api.post('/coupons/validate', {
        code: couponInput.trim(),
        subtotal: quote?.subtotal || items.reduce((s, i) => s + i.price * i.quantity, 0),
      });
      setCoupon({ code: data.coupon.code, discountAmount: data.discountAmount });
      showToast(`Applied ${data.coupon.code}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid coupon', 'error');
    }
  };

  const validateForm = () => {
    if (!form.fullName || !form.email || !form.phone || !form.line1 || !form.city || !form.state || !form.pincode) {
      showToast('Please fill all required shipping details', 'error');
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      showToast('Please enter a valid email address', 'error');
      return false;
    }
    if (form.pincode.trim().length < 5) {
      showToast('Please enter a valid pincode', 'error');
      return false;
    }
    return true;
  };

  const finalizeVerifiedOrder = async (payload) => {
    if (finalizingRef.current) return;
    finalizingRef.current = true;
    setPlacing(true);
    try {
      const { data } = await api.post('/orders/razorpay/verify', payload);
      if (!data.duplicate) {
        trackPurchase(data.order);
      }
      invalidateApiCache('/products');
      clearCart();
      if (user) refreshUser();
      showToast('Order placed successfully!');
      navigate(`/order-confirmation/${data.order.orderNumber}`, { state: { order: data.order } });
    } catch (err) {
      showToast(err.response?.data?.message || 'Payment verification failed', 'error');
    } finally {
      finalizingRef.current = false;
      setPlacing(false);
      setDemoModal(null);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setPlacing(true);

    const shippingAddress = {
      fullName: form.fullName,
      phone: form.phone,
      line1: form.line1,
      line2: form.line2,
      city: form.city,
      state: form.state,
      pincode: form.pincode,
      country: form.country,
    };

    try {
      const { data } = await api.post('/orders/razorpay/create-order', {
        items,
        couponCode: coupon?.code || '',
      });

      if (data.demoMode || !window.Razorpay) {
        setDemoModal({
          razorpayOrder: data.razorpayOrder,
          summary: data.summary,
          shippingAddress,
        });
        setPlacing(false);
        return;
      }

      const options = {
        key: data.keyId,
        amount: data.razorpayOrder.amount,
        currency: 'INR',
        name: settings?.storeName || 'REDVEIN',
        description: 'Streetwear Order Payment',
        order_id: data.razorpayOrder.id,
        prefill: {
          name: form.fullName,
          email: form.email,
          contact: form.phone,
        },
        theme: { color: '#0E0E0E' },
        handler: async (response) => {
          await finalizeVerifiedOrder({
            items,
            couponCode: coupon?.code || '',
            shippingAddress,
            customerName: form.fullName,
            customerEmail: form.email,
            customerPhone: form.phone,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
            demoMode: false,
          });
        },
        modal: {
          ondismiss: () => {
            setPlacing(false);
            showToast('Payment cancelled', 'info');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      showToast(err.response?.data?.message || 'Checkout failed', 'error');
      setPlacing(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="max-w-xl mx-auto py-24 text-center px-4 text-xs font-mono uppercase tracking-widest text-[#52525B]">
        Verifying your account for checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-24 text-center px-4">
        <h1 className="font-display text-3xl font-extrabold uppercase">Your Bag Is Empty</h1>
        <Link to="/shop" className="mt-6 inline-block rounded-full bg-[#0E0E0E] text-white px-7 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-wider hover:bg-[#3A3A3A] transition-colors">
          Shop Drops
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/15 pb-5 mb-8">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">
            VERIFIED ACCOUNT • {user.email}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase">Secure Checkout</h1>
        </div>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Shipping + Payment */}
        <div className="lg:col-span-7 space-y-6">
          {user?.addresses?.length > 0 && (
            <div className="bg-white rounded-2xl border border-black/15 p-5">
              <h2 className="text-xs font-mono font-bold uppercase tracking-widest mb-3">
                Saved Addresses
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {user.addresses.map((addr) => (
                  <button
                    type="button"
                    key={addr._id}
                    onClick={() => handleSelectSavedAddress(addr)}
                    className="rounded-xl text-left bg-white border border-black/20 p-3.5 hover:border-[#0E0E0E] hover:bg-[#FAFAFA] text-xs font-mono transition-colors cursor-pointer"
                  >
                    <p className="font-bold uppercase">{addr.label} — {addr.fullName}</p>
                    <p className="text-black/70 mt-1">
                      {addr.line1}, {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Shipping Form */}
          <div className="bg-white rounded-2xl border border-black/15 p-6 space-y-4">
            <h2 className="font-display text-lg font-extrabold uppercase">Contact &amp; Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
              <div>
                <label className="block uppercase font-semibold mb-1">Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block uppercase font-semibold mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block uppercase font-semibold mb-1">Phone Number *</label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block uppercase font-semibold mb-1">Pincode *</label>
                <input
                  required
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
            </div>

            <div className="text-xs font-mono space-y-4">
              <div>
                <label className="block uppercase font-semibold mb-1">Address Line 1 *</label>
                <input
                  required
                  value={form.line1}
                  onChange={(e) => setForm({ ...form, line1: e.target.value })}
                  placeholder="House / Flat No., Building, Street"
                  className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block uppercase font-semibold mb-1">Address Line 2 (Optional)</label>
                <input
                  value={form.line2}
                  onChange={(e) => setForm({ ...form, line2: e.target.value })}
                  placeholder="Landmark, Area"
                  className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase font-semibold mb-1">City *</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block uppercase font-semibold mb-1">State *</label>
                  <input
                    required
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Payment Method: Online Prepaid Only (COD Removed) */}
          <div className="bg-white rounded-2xl border border-black/15 p-6 space-y-3">
            <h2 className="font-display text-lg font-extrabold uppercase mb-2">Payment Method</h2>

            <div className="flex items-start gap-3 p-4 rounded-xl border border-[#0E0E0E] bg-[#FAFAFA]">
              <CreditCard className="w-5 h-5 mt-0.5 text-[#0E0E0E] shrink-0" />
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold uppercase">
                    Razorpay Online Payment (UPI / Cards / Netbanking)
                  </span>
                  <span className="bg-[#0E0E0E] text-white text-[10px] font-mono font-bold px-2 py-0.5">
                    PREPAID ONLY
                  </span>
                </div>
                <p className="text-xs text-black/65 mt-1">
                  Instant encrypted checkout via Google Pay, PhonePe, Paytm, Visa, Mastercard, and Netbanking.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3.5 border border-black/15 bg-[#F3F1EC] text-xs font-mono">
              <Ban className="w-4 h-4 text-[#8B0E18] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold uppercase text-[#0E0E0E]">Cash on Delivery Not Available</p>
                <p className="text-black/70 mt-0.5 font-sans">
                  All{' '}
                  <BrandWordmark
                    name="REDVEIN"
                    variant="dark"
                    className="text-[0.92em] tracking-[0.1em]"
                  />{' '}
                  orders require prepaid online payment at checkout.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-black/15 p-6 sticky top-28 space-y-5">
            <h2 className="font-display text-xl font-extrabold uppercase">Order Review ({items.length})</h2>

            <div className="max-h-64 overflow-y-auto divide-y divide-black/10 pr-1">
              {items.map((item) => (
                <div key={`${item.productId}-${item.size}-${item.color}`} className="py-3 flex gap-3">
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="w-14 h-16 rounded-lg object-contain object-center p-0.5 bg-[#FAFAFA] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold uppercase truncate">{item.name}</p>
                    <p className="text-[11px] font-mono text-black/60">
                      {item.size} / {item.color} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <div className="bright-field-wrap flex-1 flex items-center px-3">
                <Tag className="w-3.5 h-3.5 text-black/55 mr-2 shrink-0" />
                <input
                  type="text"
                  placeholder="PROMO CODE"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  className="w-full py-2.5 text-xs font-mono uppercase bg-transparent focus:outline-none min-w-0"
                />
              </div>
              <button
                type="button"
                onClick={applyCoupon}
                className="rounded-full bg-[#0E0E0E] text-white px-5 py-2 text-[11px] font-mono font-semibold uppercase tracking-wider shrink-0 hover:bg-[#3A3A3A] transition-colors"
              >
                Apply
              </button>
            </div>

            {quote && (
              <div className="space-y-2 text-xs font-mono border-t border-black/15 pt-4">
                <div className="flex justify-between">
                  <span className="text-black/70">SUBTOTAL</span>
                  <span>{formatINR(quote.subtotal)}</span>
                </div>
                {quote.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>DISCOUNT ({quote.appliedCoupon})</span>
                    <span>-{formatINR(quote.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-black/70">SHIPPING</span>
                  <span>{quote.shippingFee === 0 ? 'FREE' : formatINR(quote.shippingFee)}</span>
                </div>
                <div className="flex justify-between text-base font-bold border-t border-black/15 pt-3">
                  <span>TOTAL PAYABLE</span>
                  <span>{formatINR(quote.totalAmount)}</span>
                </div>
              </div>
            )}

            <ExchangePolicyNotice />

            <button
              type="submit"
              disabled={placing}
              className="w-full rounded-full bg-[#0E0E0E] text-white py-3 text-[11px] font-mono font-semibold uppercase tracking-widest hover:bg-[#3A3A3A] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              {placing ? 'Processing...' : `Pay ${formatINR(quote?.totalAmount || 0)} Online`}
            </button>

            <p className="text-[11px] font-mono text-black/55 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> 256-Bit SSL Encrypted Checkout via Razorpay
            </p>
          </div>
        </div>
      </form>

      {/* Razorpay Sandbox Checkout Modal when using Demo Key */}
      {demoModal && (
        <div className="fixed inset-0 z-[95] bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-black/20 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#0E0E0E] text-white p-5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-white/60 uppercase tracking-widest">
                  RAZORPAY TEST GATEWAY
                </span>
                <h3 className="font-display text-lg font-bold">
                  <BrandWordmark
                    name={settings?.storeName || 'REDVEIN'}
                    variant="light"
                    className="text-sm tracking-[0.16em]"
                  />
                </h3>
              </div>
              <button onClick={() => setDemoModal(null)} aria-label="Close payment gateway">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-[#FAFAFA] p-4 border border-black/15 flex items-center justify-between font-mono">
                <span className="text-xs text-black/70">ORDER AMOUNT</span>
                <span className="text-xl font-bold">{formatINR(demoModal.summary.totalAmount)}</span>
              </div>
              <p className="text-xs font-mono text-black/70">
                Running in local Razorpay Test Sandbox mode. Authorize instant UPI / Card payment
                to verify signature and place your prepaid order.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={placing}
                  onClick={() => {
                    setDemoModal(null);
                    showToast('Payment aborted', 'info');
                  }}
                  className="rounded-full border border-black/25 py-2.5 text-[11px] font-mono font-semibold uppercase hover:border-[#0E0E0E] hover:bg-black/5 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={placing}
                  onClick={() =>
                    finalizeVerifiedOrder({
                      items,
                      couponCode: coupon?.code || '',
                      shippingAddress: demoModal.shippingAddress,
                      customerName: form.fullName,
                      customerEmail: form.email,
                      customerPhone: form.phone,
                      razorpayOrderId: demoModal.razorpayOrder.id,
                      razorpayPaymentId: `pay_test_${demoModal.razorpayOrder.id}`,
                      razorpaySignature: 'demo_verified_sig',
                      demoMode: true,
                    })
                  }
                  className="rounded-full bg-[#0E0E0E] text-white py-2.5 text-[11px] font-mono font-semibold uppercase flex items-center justify-center gap-1.5 hover:bg-[#3A3A3A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {placing ? 'Processing...' : 'Authorize Pay'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
