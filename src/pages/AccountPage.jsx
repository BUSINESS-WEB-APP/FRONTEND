import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Package,
  MapPin,
  User as UserIcon,
  Bell,
  LogOut,
  Plus,
  Trash2,
  XCircle,
  RotateCcw,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  KeyRound,
} from 'lucide-react';
import api, { formatINR, resolveImageUrl, setPageSEO } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { mergeCartLists, useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { consumePendingAction, peekPendingAction } from '../utils/pendingAuthAction';
import ConfirmDialog from '../components/ConfirmDialog';
import { BrandWordmark } from '../components/BrandLogo';

export default function AccountPage({ defaultAuthMode = 'login' }) {
  const { user, loading, login, register, logout, refreshUser, ensureWishlistItem } = useAuth();
  const { addCartItemDirect, replaceAndSyncCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialMode = searchParams.get('mode') === 'register' ? 'register' : defaultAuthMode;
  const authReason = searchParams.get('reason') || '';
  const pendingPreview = peekPendingAction();

  // Auth modes: 'login' | 'register' | 'forgot'
  const [authTab, setAuthTab] = useState(initialMode);
  const [authForm, setAuthForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Forgot password state
  const [forgotStep, setForgotStep] = useState(1); // 1 = email, 2 = code + new password
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newForgotPassword, setNewForgotPassword] = useState('');
  const [showNewForgotPassword, setShowNewForgotPassword] = useState(false);
  const [devResetHint, setDevResetHint] = useState('');

  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [orderActionDialog, setOrderActionDialog] = useState(null); // { type: 'cancel' | 'exchange', orderId }
  const [orderActionBusy, setOrderActionBusy] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', currentPassword: '', newPassword: '' });
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: true,
  });

  useEffect(() => {
    setPageSEO('My Account | REDVEIN', 'Sign in or manage your REDVEIN orders, addresses, and profile.', {
      noIndex: true,
    });
  }, []);

  useEffect(() => {
    const m = searchParams.get('mode');
    if (m === 'register' || m === 'login') {
      setAuthTab(m);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      setProfileForm((p) => ({ ...p, name: user.name || '', phone: user.phone || '' }));
      api.get('/orders/my').then((r) => setOrders(r.data.orders || [])).catch(() => {});
    }
  }, [user]);

  const completePendingAfterAuth = async (loggedInUser) => {
    const pending = consumePendingAction();
    if (!pending) return;
    if (pending.type === 'bag' && pending.item) {
      await addCartItemDirect(pending.item, {
        openDrawer: !pending.redirectCheckout,
        baseCart: loggedInUser.cart || [],
      });
      showToast(`Added ${pending.productName || pending.item.name} (${pending.item.size}) to bag`);
      navigate(pending.redirectCheckout ? '/checkout' : pending.returnTo || '/shop', {
        replace: true,
      });
      return;
    }
    if (pending.type === 'checkout') {
      if (Array.isArray(pending.legacyItems) && pending.legacyItems.length > 0) {
        const merged = mergeCartLists(loggedInUser.cart || [], pending.legacyItems);
        await replaceAndSyncCart(merged);
      }
      navigate('/checkout', { replace: true });
      return;
    }
    if (pending.type === 'wishlist' && pending.productId) {
      const res = await ensureWishlistItem(pending.productId, loggedInUser);
      showToast(res.alreadySaved ? 'Item is already in your wishlist' : 'Saved to wishlist', 'info');
      navigate(pending.returnTo || '/wishlist', { replace: true });
      return;
    }
    if (pending.type === 'wishlist-page') {
      navigate('/wishlist', { replace: true });
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      let loggedInUser;
      if (authTab === 'login') {
        loggedInUser = await login(authForm.email, authForm.password);
        showToast('Welcome back to REDVEIN!');
      } else {
        loggedInUser = await register(authForm);
        showToast('Account created successfully!');
      }
      await completePendingAfterAuth(loggedInUser);
    } catch (err) {
      const status = err.response?.status;
      const msg = err.response?.data?.message || 'Authentication failed';
      if (authTab === 'register' && status === 409) {
        showToast('Account already exists for this email — please sign in', 'info');
        setAuthTab('login');
        setAuthForm((p) => ({ ...p, password: '' }));
      } else {
        showToast(msg, 'error');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRequestResetCode = async (e) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: forgotEmail });
      setDevResetHint(data.devResetCode || '');
      setForgotStep(2);
      showToast('6-digit reset code generated');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not initiate password reset', 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleConfirmResetPassword = async (e) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      await api.post('/auth/reset-password', {
        email: forgotEmail,
        code: resetCode,
        newPassword: newForgotPassword,
      });
      showToast('Password updated! Please sign in with your new password.');
      setAuthTab('login');
      setAuthForm((p) => ({ ...p, email: forgotEmail, password: '' }));
      setForgotStep(1);
      setResetCode('');
      setNewForgotPassword('');
      setDevResetHint('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid or expired code', 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', profileForm);
      await refreshUser();
      setProfileForm((p) => ({ ...p, currentPassword: '', newPassword: '' }));
      showToast('Profile updated');
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/addresses', addrForm);
      await refreshUser();
      setAddrForm({
        label: 'Home',
        fullName: '',
        phone: '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        pincode: '',
        isDefault: false,
      });
      showToast('Address saved');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save address', 'error');
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/auth/addresses/${id}`);
      await refreshUser();
      showToast('Address removed', 'info');
    } catch {
      showToast('Failed to delete address', 'error');
    }
  };

  const handleCancelOrder = (orderId) => {
    setOrderActionDialog({ type: 'cancel', orderId });
  };

  const handleRequestExchange = (orderId) => {
    setOrderActionDialog({ type: 'exchange', orderId });
  };

  const confirmOrderAction = async (reasonInput) => {
    if (!orderActionDialog) return;
    setOrderActionBusy(true);
    const { type, orderId } = orderActionDialog;
    try {
      if (type === 'cancel') {
        const { data } = await api.post(`/orders/${orderId}/cancel`, {
          reason: reasonInput || 'Changed my mind',
        });
        setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
        showToast('Order cancelled & stock restored');
      } else {
        const { data } = await api.post(`/orders/${orderId}/exchange`, {
          reason: reasonInput || 'Size exchange',
        });
        setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
        showToast('Exchange request submitted');
      }
      setOrderActionDialog(null);
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          (type === 'cancel' ? 'Could not cancel order' : 'Could not submit exchange request'),
        'error'
      );
    } finally {
      setOrderActionBusy(false);
    }
  };

  const handleMarkNotificationsRead = async () => {
    await api.put('/auth/notifications/read');
    await refreshUser();
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-xs uppercase tracking-widest text-[#52525B]">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 lg:py-16">
        <div className="bg-white rounded-2xl border-2 border-[#0E0E0E]/15 shadow-[0_20px_50px_-28px_rgba(14,14,14,0.16)] grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Mobile Editorial Brand Header */}
          <div className="lg:hidden bg-[#F7F7F8] border-b-2 border-[#0E0E0E]/10 px-5 py-6 text-center space-y-2">
            <div className="flex items-center justify-center">
              <BrandWordmark name="REDVEIN" variant="dark" className="text-base tracking-[0.26em]" />
            </div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.22em] text-[#8B0E18]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8B0E18]" />
              Member Access
            </p>
            <p className="text-xs text-[#52525B] max-w-xs mx-auto leading-relaxed">
              Track orders, manage addresses, save your wishlist, and get early drop access.
            </p>
          </div>

          {/* Editorial Left Column (Desktop) */}
          <div className="hidden lg:flex lg:col-span-5 bg-[#0E0E0E] text-white relative flex-col justify-between p-10">
            <img
              src={resolveImageUrl('/uploads/catalog/hero-2.jpg')}
              alt="REDVEIN Member Archive"
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div className="relative z-10">
              <span className="inline-block bg-[#8B0E18] text-[#FAFAFA] text-[10px] font-bold uppercase tracking-widest px-2.5 py-1">
                Member Access
              </span>
              <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight mt-4 leading-tight">
                Welcome To The{' '}
                <BrandWordmark
                  name="REDVEIN"
                  variant="light"
                  className="text-[0.86em] tracking-[0.12em]"
                />{' '}
                Archive
              </h1>
              <p className="text-sm text-white/75 mt-3 leading-relaxed">
                Track your orders in real time, manage saved delivery addresses, curate your wishlist,
                and request effortless size exchanges.
              </p>
            </div>

            <div className="relative z-10 space-y-3 pt-8 border-t border-white/15 text-xs text-white/80">
              <p className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#E04B56] shrink-0" />
                Early access to limited small-batch streetwear drops
              </p>
              <p className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#E04B56] shrink-0" />
                100% secure Razorpay prepaid checkout &amp; order history
              </p>
            </div>
          </div>

          {/* Auth Form Right Column */}
          <div className="lg:col-span-7 p-5 sm:p-10 lg:p-12">
            {authTab !== 'forgot' ? (
              <>
                <div className="mb-5 sm:mb-6">
                  <p className="hidden lg:block text-[11px] uppercase tracking-widest text-[#52525B] font-semibold">
                    Customer Portal
                  </p>
                  <h2 className="font-display text-xl sm:text-3xl font-bold text-[#0E0E0E] lg:mt-1 text-center lg:text-left">
                    {authTab === 'login' ? 'Sign In to Your Account' : 'Create Your Account'}
                  </h2>
                </div>

                {(pendingPreview || authReason) && (
                  <div className="mb-5 rounded-xl border-2 border-[#8B0E18]/25 bg-[#F7F7F8] px-4 py-3 text-xs text-[#3A3A3A]">
                    <p className="font-semibold text-[#0E0E0E]">
                      {pendingPreview?.type === 'checkout' || authReason === 'checkout'
                        ? 'Account verification required for checkout'
                        : pendingPreview?.type === 'bag' || authReason === 'bag'
                        ? 'Sign in or create an account to add this item to your bag'
                        : 'Sign in or create an account to save items to your wishlist'}
                    </p>
                    <p className="text-[11px] text-[#52525B] mt-0.5 leading-relaxed">
                      {pendingPreview?.productName
                        ? `Selected: ${pendingPreview.productName}${pendingPreview.item ? ` (${pendingPreview.item.size} / ${pendingPreview.item.color} × ${pendingPreview.item.quantity})` : ''}. We will complete this automatically right after you sign in.`
                        : 'Your selected items will stay preserved and resume right where you left off.'}
                    </p>
                  </div>
                )}

                {/* Segmented Tabs */}
                <div className="grid grid-cols-2 rounded-full bg-[#F7F7F8] p-1 border-2 border-[#0E0E0E]/15 mb-6 sm:mb-7">
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`h-10 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      authTab === 'login'
                        ? 'bg-[#0E0E0E] text-white shadow-sm'
                        : 'text-[#52525B] hover:text-[#0E0E0E]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('register')}
                    className={`h-10 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      authTab === 'register'
                        ? 'bg-[#0E0E0E] text-white shadow-sm'
                        : 'text-[#52525B] hover:text-[#0E0E0E]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit} className="space-y-4 text-sm">
                  {authTab === 'register' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3A3A3A] mb-1.5">
                          Full Name *
                        </label>
                        <input
                          required
                          autoComplete="name"
                          placeholder="Arjun Mehta"
                          value={authForm.name}
                          onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                          className="w-full h-12 rounded-xl bg-white border-2 border-[#0E0E0E]/20 px-4 text-base sm:text-sm text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3A3A3A] mb-1.5">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          autoComplete="tel"
                          placeholder="+91 98XXXXXXXX"
                          value={authForm.phone}
                          onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                          className="w-full h-12 rounded-xl bg-white border-2 border-[#0E0E0E]/20 px-4 text-base sm:text-sm text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none transition-colors"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3A3A3A] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      className="w-full h-12 rounded-xl bg-white border-2 border-[#0E0E0E]/20 px-4 text-base sm:text-sm text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[#3A3A3A]">
                        Password *
                      </label>
                      {authTab === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthTab('forgot');
                            setForgotEmail(authForm.email);
                            setForgotStep(1);
                          }}
                          className="text-xs font-semibold text-[#52525B] hover:text-[#0E0E0E] underline underline-offset-2"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                        placeholder="Minimum 6 characters"
                        value={authForm.password}
                        onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                        className="w-full h-12 rounded-xl bg-white border-2 border-[#0E0E0E]/20 px-4 pr-12 text-base sm:text-sm text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52525B] hover:text-[#0E0E0E] p-1.5"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full h-12 rounded-full bg-[#0E0E0E] text-white text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#3A3A3A] active:scale-[0.99] disabled:opacity-50 transition-all mt-2 cursor-pointer"
                  >
                    {authSubmitting
                      ? 'Please wait...'
                      : authTab === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                  </button>

                  <p className="text-center text-xs text-[#52525B] pt-2">
                    {authTab === 'login' ? (
                      <>
                        New to{' '}
                        <BrandWordmark
                          name="REDVEIN"
                          variant="dark"
                          className="text-[0.95em] tracking-[0.1em]"
                        />
                        ?{' '}
                        <button
                          type="button"
                          onClick={() => setAuthTab('register')}
                          className="font-bold text-[#0E0E0E] underline underline-offset-2 cursor-pointer"
                        >
                          Create an account
                        </button>
                      </>
                    ) : (
                      <>
                        Already have an account?{' '}
                        <button
                          type="button"
                          onClick={() => setAuthTab('login')}
                          className="font-bold text-[#0E0E0E] underline underline-offset-2 cursor-pointer"
                        >
                          Sign in
                        </button>
                      </>
                    )}
                  </p>
                </form>

                {/* Mobile Trust Reassurance Strip */}
                <div className="lg:hidden mt-6 pt-5 border-t-2 border-[#0E0E0E]/10 space-y-2.5 text-[11px] text-[#52525B]">
                  <p className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#0E0E0E] shrink-0" strokeWidth={2.2} />
                    100% secure Razorpay prepaid checkout &amp; order tracking
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#0E0E0E] shrink-0" strokeWidth={2.2} />
                    Early access to drops &amp; easy 7-day size exchanges
                  </p>
                </div>
              </>
            ) : (
              /* Forgot Password Flow */
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setForgotStep(1);
                    setDevResetHint('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525B] hover:text-[#0E0E0E]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </button>

                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#F7F7F8] border-2 border-[#0E0E0E]/15 flex items-center justify-center mb-3">
                    <KeyRound className="w-5 h-5 text-[#0E0E0E]" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#0E0E0E]">
                    Reset Your Password
                  </h2>
                  <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                    {forgotStep === 1
                      ? 'Enter your registered email address to receive a 6-digit verification code.'
                      : `Enter the 6-digit code generated for ${forgotEmail} and choose a new password.`}
                  </p>
                </div>

                {forgotStep === 1 ? (
                  <form onSubmit={handleRequestResetCode} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3A3A3A] mb-1.5">
                        Registered Email *
                      </label>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full h-12 rounded-xl bg-white border-2 border-[#0E0E0E]/20 px-4 text-base sm:text-sm text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full h-12 rounded-full bg-[#0E0E0E] text-white text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#3A3A3A] transition-colors cursor-pointer"
                    >
                      {authSubmitting ? 'Sending Code...' : 'Send Reset Code'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmResetPassword} className="space-y-4">
                    {devResetHint && (
                      <div className="rounded-xl bg-[#F7F7F8] border-2 border-[#8B0E18]/30 p-3.5 text-xs text-[#3A3A3A]">
                        <span className="font-semibold">Verification Code: </span>
                        <span className="font-bold tracking-widest text-[#0E0E0E]">{devResetHint}</span>
                      </div>
                    )}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3A3A3A] mb-1.5">
                        6-Digit Reset Code *
                      </label>
                      <input
                        required
                        inputMode="numeric"
                        placeholder="123456"
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        className="w-full h-12 rounded-xl bg-white border-2 border-[#0E0E0E]/20 px-4 text-base sm:text-sm text-[#0E0E0E] tracking-widest focus:border-[#0E0E0E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3A3A3A] mb-1.5">
                        New Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showNewForgotPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          placeholder="Minimum 6 characters"
                          value={newForgotPassword}
                          onChange={(e) => setNewForgotPassword(e.target.value)}
                          className="w-full h-12 rounded-xl bg-white border-2 border-[#0E0E0E]/20 px-4 pr-12 text-base sm:text-sm text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewForgotPassword((s) => !s)}
                          aria-label={showNewForgotPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52525B] hover:text-[#0E0E0E] p-1.5"
                        >
                          {showNewForgotPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full h-12 rounded-full bg-[#0E0E0E] text-white text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#3A3A3A] transition-colors cursor-pointer"
                    >
                      {authSubmitting ? 'Updating...' : 'Reset Password'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const unreadNotifs = (user.notifications || []).filter((n) => !n.isRead).length;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5 mb-8">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-[#52525B] font-semibold">
            MEMBER ARCHIVE • {user.email}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase mt-1 text-[#0E0E0E]">
            Hello, {user.name}
          </h1>
        </div>
        <button
          onClick={logout}
          className="rounded-full flex items-center gap-2 border border-black/20 bg-white px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3 space-y-2 text-xs">
          {[
            { id: 'orders', label: 'Order History', icon: Package },
            { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
            { id: 'profile', label: 'Profile & Security', icon: UserIcon },
            { id: 'notifications', label: `Notifications (${unreadNotifs})`, icon: Bell },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full rounded-full flex items-center gap-3 px-4 py-2.5 border uppercase font-semibold text-left transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                  : 'bg-white text-[#3A3A3A] border-black/15 hover:border-[#0E0E0E]'
              }`}
            >
              <tab.icon className="w-4 h-4" /> {tab.label}
            </button>
          ))}
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9">
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-extrabold uppercase text-[#0E0E0E]">
                  Your Orders ({orders.length})
                </h2>
                <span className="text-[11px] font-semibold bg-[#FAFAFA] border border-[#8B0E18]/40 px-3 py-1 text-[#3A3A3A]">
                  7-DAY SIZE EXCHANGE POLICY
                </span>
              </div>
              {orders.length === 0 ? (
                <div className="bg-white border border-black/10 p-10 text-center text-xs text-[#52525B]">
                  No orders yet.{' '}
                  <Link to="/shop" className="underline font-semibold text-[#0E0E0E]">
                    Start Shopping
                  </Link>
                </div>
              ) : (
                orders.map((ord) => (
                  <div key={ord._id} className="bg-white border border-black/10 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-3">
                      <div className="text-xs">
                        <span className="font-bold text-[#0E0E0E]">#{ord.orderNumber}</span>
                        <span className="text-[#52525B] ml-3">
                          {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] uppercase">
                        <span className="bg-[#0E0E0E] text-white px-2.5 py-0.5 font-bold">
                          {ord.orderStatus.replace(/_/g, ' ')}
                        </span>
                        <span className="border border-black/15 px-2.5 py-0.5 text-[#3A3A3A]">
                          {ord.paymentMethod} • {ord.paymentStatus}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {ord.items.map((it, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(it.image)}
                            alt={it.name}
                            className="w-12 h-14 object-contain object-center p-0.5 bg-[#FAFAFA]"
                          />
                          <div className="flex-1 text-xs">
                            <p className="font-bold uppercase text-[#0E0E0E]">{it.name}</p>
                            <p className="text-[11px] text-[#52525B]">
                              {it.size} / {it.color} × {it.quantity}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-[#0E0E0E]">
                            {formatINR(it.price * it.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-3 text-xs">
                      <span className="font-bold text-sm text-[#0E0E0E]">
                        TOTAL: {formatINR(ord.totalAmount)}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/track-order?orderNumber=${ord.orderNumber}&email=${encodeURIComponent(ord.customerEmail)}`}
                          className="rounded-full border border-black/20 px-3.5 py-1.5 text-[11px] uppercase font-semibold hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-colors"
                        >
                          Track Order
                        </Link>
                        {['placed', 'confirmed', 'packed'].includes(ord.orderStatus) && (
                          <button
                            onClick={() => handleCancelOrder(ord._id)}
                            className="rounded-full border border-red-700/70 text-red-700 px-3.5 py-1.5 text-[11px] uppercase font-semibold flex items-center gap-1 hover:bg-red-700 hover:text-white transition-colors"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Cancel
                          </button>
                        )}
                        {ord.orderStatus === 'delivered' && (
                          <button
                            onClick={() => handleRequestExchange(ord._id)}
                            className="rounded-full border border-black/20 px-3.5 py-1.5 text-[11px] uppercase font-semibold flex items-center gap-1 hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Request Exchange
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h2 className="font-display text-xl font-extrabold uppercase text-[#0E0E0E]">
                  Saved Addresses
                </h2>
                {(user.addresses || []).map((a) => (
                  <div key={a._id} className="bg-white border border-black/10 p-4 text-xs relative">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold uppercase text-[#0E0E0E]">
                        {a.label}{' '}
                        {a.isDefault && (
                          <span className="bg-[#FAFAFA] border border-[#8B0E18]/40 px-1.5 py-0.5 ml-1 text-[10px]">
                            DEFAULT
                          </span>
                        )}
                      </span>
                      <button
                        onClick={() => handleDeleteAddress(a._id)}
                        className="text-[#52525B] hover:text-red-700"
                        aria-label="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="font-semibold text-[#3A3A3A]">{a.fullName} • {a.phone}</p>
                    <p className="text-[#52525B] mt-1">
                      {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} - {a.pincode}
                    </p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddAddress} className="bg-white rounded-2xl border border-black/15 p-5 space-y-3 text-xs">
                <h3 className="font-bold uppercase tracking-wider flex items-center gap-1.5 text-[#0E0E0E]">
                  <Plus className="w-4 h-4" /> Add New Address
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    placeholder="Label (Home/Work)"
                    value={addrForm.label}
                    onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                    className="rounded-xl bg-white border border-black/20 px-3 py-2 focus:border-[#0E0E0E] focus:outline-none"
                  />
                  <input
                    required
                    placeholder="Full Name *"
                    value={addrForm.fullName}
                    onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                    className="rounded-xl bg-white border border-black/20 px-3 py-2 focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>
                <input
                  required
                  placeholder="Phone *"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="w-full rounded-xl bg-white border border-black/20 px-3 py-2 focus:border-[#0E0E0E] focus:outline-none"
                />
                <input
                  required
                  placeholder="Address Line 1 *"
                  value={addrForm.line1}
                  onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                  className="w-full rounded-xl bg-white border border-black/20 px-3 py-2 focus:border-[#0E0E0E] focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    placeholder="City *"
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="rounded-xl bg-white border border-black/20 px-3 py-2 focus:border-[#0E0E0E] focus:outline-none"
                  />
                  <input
                    required
                    placeholder="State *"
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    className="rounded-xl bg-white border border-black/20 px-3 py-2 focus:border-[#0E0E0E] focus:outline-none"
                  />
                  <input
                    required
                    placeholder="Pincode *"
                    value={addrForm.pincode}
                    onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                    className="rounded-xl bg-white border border-black/20 px-3 py-2 focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-full bg-[#0E0E0E] text-white py-2.5 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#3A3A3A] transition-colors cursor-pointer"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {activeTab === 'profile' && (
            <form onSubmit={handleProfileUpdate} className="bg-white rounded-2xl border border-black/15 p-6 max-w-lg space-y-4 text-xs">
              <h2 className="font-display text-xl font-extrabold uppercase text-[#0E0E0E]">
                Profile &amp; Password
              </h2>
              <div>
                <label className="block uppercase font-bold mb-1">Name</label>
                <input
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full rounded-xl bg-white border border-black/20 px-3 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block uppercase font-bold mb-1">Phone</label>
                <input
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full rounded-xl bg-white border border-black/20 px-3 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div className="pt-2 border-t border-black/10">
                <p className="font-bold uppercase mb-2">Change Password (Optional)</p>
                <input
                  type="password"
                  placeholder="Current Password"
                  value={profileForm.currentPassword}
                  onChange={(e) => setProfileForm({ ...profileForm, currentPassword: e.target.value })}
                  className="w-full rounded-xl bg-white border border-black/20 px-3 py-2.5 mb-2.5 focus:border-[#0E0E0E] focus:outline-none"
                />
                <input
                  type="password"
                  placeholder="New Password (min 6 chars)"
                  value={profileForm.newPassword}
                  onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                  className="w-full rounded-xl bg-white border border-black/20 px-3 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#0E0E0E] text-white px-6 py-2.5 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#3A3A3A] transition-colors cursor-pointer"
              >
                Update Profile
              </button>
            </form>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-extrabold uppercase text-[#0E0E0E]">
                  Notifications
                </h2>
                {unreadNotifs > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkNotificationsRead}
                    className="rounded-full border border-[#0E0E0E] bg-[#0E0E0E] text-white px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#8B0E18] hover:border-[#8B0E18] transition-colors cursor-pointer"
                  >
                    Mark All as Read ({unreadNotifs})
                  </button>
                )}
              </div>
              {(user.notifications || []).length === 0 ? (
                <div className="bg-white border border-black/10 p-8 text-xs text-[#52525B]">
                  No notifications yet.
                </div>
              ) : (
                user.notifications.map((n, idx) => (
                  <div
                    key={idx}
                    className={`bg-white border p-4 text-xs ${
                      n.isRead ? 'border-black/10 opacity-75' : 'border-[#8B0E18]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold uppercase text-[#0E0E0E]">{n.title}</p>
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider ${
                          n.isRead ? 'text-[#52525B]' : 'text-[#8B0E18]'
                        }`}
                      >
                        {n.isRead ? 'Read' : 'Unread'}
                      </span>
                    </div>
                    <p className="text-[#3A3A3A] mt-1">{n.message}</p>
                    <p className="text-[10px] text-[#52525B] mt-1.5">
                      {new Date(n.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(orderActionDialog)}
        variant={orderActionDialog?.type === 'cancel' ? 'danger' : 'primary'}
        title={orderActionDialog?.type === 'cancel' ? 'Cancel Order' : 'Request Size Exchange'}
        message={
          orderActionDialog?.type === 'cancel'
            ? 'Are you sure you want to cancel this order? Reserved inventory will be restored automatically.'
            : 'Tell us your preferred replacement size or exchange reason below.'
        }
        confirmLabel={orderActionDialog?.type === 'cancel' ? 'Cancel Order' : 'Submit Exchange'}
        inputConfig={
          orderActionDialog
            ? {
                label:
                  orderActionDialog.type === 'cancel'
                    ? 'Reason for Cancellation (Optional)'
                    : 'Exchange Reason *',
                placeholder:
                  orderActionDialog.type === 'cancel'
                    ? 'e.g. Changed my mind / Ordered wrong size'
                    : 'e.g. Need Size L instead of Size M',
                defaultValue: orderActionDialog.type === 'cancel' ? 'Changed my mind' : 'Size exchange',
                required: orderActionDialog.type === 'exchange',
              }
            : null
        }
        loading={orderActionBusy}
        onCancel={() => setOrderActionDialog(null)}
        onConfirm={confirmOrderAction}
      />
    </div>
  );
}
