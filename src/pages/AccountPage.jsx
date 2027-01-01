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
  ArrowRight,
  Clock,
  ShieldCheck,
  Sparkles,
  KeyRound,
  FileText,
  Download,
} from 'lucide-react';
import api, { formatINR, resolveImageUrl, setPageSEO } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { mergeCartLists, useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { consumePendingAction, peekPendingAction } from '../utils/pendingAuthAction';
import ConfirmDialog from '../components/ConfirmDialog';
import InvoiceModal, { downloadInvoicePdf } from '../components/InvoiceModal';
import { BrandWordmark, renderBrandText } from '../components/BrandLogo';
import StateCitySelect from '../components/StateCitySelect';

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
  const [invoiceOrderId, setInvoiceOrderId] = useState('');
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState('');
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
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
    const { name, phone, currentPassword, newPassword, confirmNewPassword } = profileForm;

    if (currentPassword && !newPassword) {
      showToast('Please enter a new password', 'error');
      return;
    }
    if (newPassword) {
      if (!currentPassword) {
        showToast('Enter your current password to change it', 'error');
        return;
      }
      if (newPassword.length < 6) {
        showToast('New password must be at least 6 characters', 'error');
        return;
      }
      if (confirmNewPassword !== newPassword) {
        showToast('New passwords do not match', 'error');
        return;
      }
    }

    setProfileSaving(true);
    try {
      const { data } = await api.put('/auth/profile', {
        name,
        phone,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      await refreshUser();
      setProfileForm((p) => ({
        ...p,
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      }));
      setShowCurrentPwd(false);
      setShowNewPwd(false);
      showToast(data?.message || 'Profile updated');
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    } finally {
      setProfileSaving(false);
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

  const handleCustomerDownloadInvoice = async (ord) => {
    setDownloadingInvoiceId(ord._id);
    try {
      await downloadInvoicePdf(ord._id, ord.invoiceNumber || ord.orderNumber);
      showToast(`Downloaded invoice for #${ord.orderNumber}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to download invoice PDF', 'error');
    } finally {
      setDownloadingInvoiceId('');
    }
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
      <div className="px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 bg-white">
        <div className="w-full max-w-[430px] lg:max-w-[920px] mx-auto">
          <div className="bg-white rounded-2xl overflow-hidden border border-black/15 shadow-[0_18px_50px_-30px_rgba(14,14,14,0.2)] lg:shadow-sm lg:grid lg:grid-cols-12">
            {/* Mobile Dark Brand Header Band (matches Razorpay modal theme; mobile only) */}
            <div className="lg:hidden bg-[#0E0E0E] text-white px-6 py-5">
              <span className="block text-[10px] font-mono text-white/60 uppercase tracking-[0.2em]">
                {authTab === 'login'
                  ? 'Member Sign In'
                  : authTab === 'register'
                  ? 'New Member Account'
                  : 'Account Recovery'}
              </span>
              <div className="mt-1.5 flex items-center justify-between gap-3">
                <BrandWordmark
                  name="REDVEIN"
                  variant="light"
                  className="text-sm tracking-[0.18em]"
                />
                <span className="w-2 h-2 rounded-full bg-[#8B0E18] shrink-0" aria-hidden="true" />
              </div>
              {authTab !== 'forgot' && (
                <p className="text-[11px] text-white/65 mt-2 leading-relaxed">
                  {authTab === 'login'
                    ? 'Sign in to manage orders, addresses, and wishlist.'
                    : 'Create your account for faster checkout and tracking.'}
                </p>
              )}
            </div>

            {/* Desktop Split Editorial Left Column */}
            <div className="hidden lg:flex lg:col-span-6 bg-[#0E0E0E] text-white relative flex-col justify-between p-10">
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
                  Track your orders in real time, manage saved delivery addresses, curate your
                  wishlist, and request effortless size exchanges.
                </p>
              </div>
              <div className="relative z-10 pt-8 border-t border-white/15">
                <BrandWordmark
                  name="REDVEIN"
                  variant="light"
                  className="text-xs tracking-[0.26em] opacity-80"
                />
              </div>
            </div>

            {/* Auth Form Column (current minimal design on mobile, right panel on desktop) */}
            <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10">
              {authTab !== 'forgot' ? (
                <>
                  <div className="hidden lg:block mb-6">
                    <p className="text-[11px] uppercase tracking-widest text-[#71717A] font-semibold">
                      Customer Portal
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0E0E0E] mt-1">
                      {authTab === 'login' ? 'Sign In to Your Account' : 'Create Your Account'}
                    </h2>
                  </div>
                {(pendingPreview || authReason) && (
                  <div className="mb-5 rounded-xl bg-[#FAFAFA] border border-black/10 px-4 py-3 text-xs text-[#3A3A3A]">
                    <p className="font-semibold text-[#0E0E0E]">
                      {pendingPreview?.type === 'checkout' || authReason === 'checkout'
                        ? 'Sign in required to checkout'
                        : pendingPreview?.type === 'bag' || authReason === 'bag'
                        ? 'Sign in to add this item to your bag'
                        : 'Sign in to save items to your wishlist'}
                    </p>
                    <p className="text-[11px] text-[#71717A] mt-0.5 leading-relaxed">
                      {pendingPreview?.productName
                        ? `Selected: ${pendingPreview.productName}${pendingPreview.item ? ` (${pendingPreview.item.size} / ${pendingPreview.item.color} × ${pendingPreview.item.quantity})` : ''}.`
                        : 'Your selected items will resume automatically.'}
                    </p>
                  </div>
                )}

                {/* Tabs: minimal underline on mobile, original pill segmented bar on desktop */}
                <div className="grid grid-cols-2 border-b border-black/10 mb-6 lg:rounded-full lg:bg-[#FAFAFA] lg:p-1.5 lg:border lg:border-black/15 lg:mb-7">
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`pb-3 lg:pb-0 lg:py-3 lg:rounded-full text-xs font-semibold uppercase tracking-[0.12em] lg:tracking-wider border-b-2 lg:border-b-0 -mb-px lg:mb-0 transition-all cursor-pointer ${
                      authTab === 'login'
                        ? 'border-[#0E0E0E] text-[#0E0E0E] lg:bg-[#0E0E0E] lg:text-white lg:shadow-sm'
                        : 'border-transparent text-[#71717A] lg:text-[#52525B] hover:text-[#0E0E0E]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('register')}
                    className={`pb-3 lg:pb-0 lg:py-3 lg:rounded-full text-xs font-semibold uppercase tracking-[0.12em] lg:tracking-wider border-b-2 lg:border-b-0 -mb-px lg:mb-0 transition-all cursor-pointer ${
                      authTab === 'register'
                        ? 'border-[#0E0E0E] text-[#0E0E0E] lg:bg-[#0E0E0E] lg:text-white lg:shadow-sm'
                        : 'border-transparent text-[#71717A] lg:text-[#52525B] hover:text-[#0E0E0E]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit} className="space-y-4 text-sm">
                  {authTab === 'register' && (
                    <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4">
                      <div>
                        <label className="block text-[10px] lg:text-xs font-semibold uppercase tracking-[0.12em] lg:tracking-wider text-[#52525B] lg:text-[#3A3A3A] mb-1.5">
                          Full Name *
                        </label>
                        <input
                          required
                          autoComplete="name"
                          placeholder="Arjun Mehta"
                          value={authForm.name}
                          onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                          className="w-full h-11 lg:h-auto rounded-lg lg:rounded-xl bg-[#FAFAFA] lg:bg-white border border-black/15 px-3.5 lg:py-2.5 text-base sm:text-sm text-[#0E0E0E] placeholder:text-[#A1A1AA] focus:bg-white focus:border-[#0E0E0E] focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] lg:text-xs font-semibold uppercase tracking-[0.12em] lg:tracking-wider text-[#52525B] lg:text-[#3A3A3A] mb-1.5">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          autoComplete="tel"
                          placeholder="+91 98XXXXXXXX"
                          value={authForm.phone}
                          onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                          className="w-full h-11 lg:h-auto rounded-lg lg:rounded-xl bg-[#FAFAFA] lg:bg-white border border-black/15 px-3.5 lg:py-2.5 text-base sm:text-sm text-[#0E0E0E] placeholder:text-[#A1A1AA] focus:bg-white focus:border-[#0E0E0E] focus:outline-none transition-colors"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] lg:text-xs font-semibold uppercase tracking-[0.12em] lg:tracking-wider text-[#52525B] lg:text-[#3A3A3A] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      className="w-full h-11 lg:h-auto rounded-lg lg:rounded-xl bg-[#FAFAFA] lg:bg-white border border-black/15 px-3.5 lg:py-2.5 text-base sm:text-sm text-[#0E0E0E] placeholder:text-[#A1A1AA] focus:bg-white focus:border-[#0E0E0E] focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[10px] lg:text-xs font-semibold uppercase tracking-[0.12em] lg:tracking-wider text-[#52525B] lg:text-[#3A3A3A]">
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
                          className="text-[11px] lg:text-xs font-medium text-[#71717A] lg:text-[#52525B] hover:text-[#0E0E0E] transition-colors cursor-pointer"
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
                        className="w-full h-11 lg:h-auto rounded-lg lg:rounded-xl bg-[#FAFAFA] lg:bg-white border border-black/15 px-3.5 lg:py-2.5 pr-11 text-base sm:text-sm text-[#0E0E0E] placeholder:text-[#A1A1AA] focus:bg-white focus:border-[#0E0E0E] focus:outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#0E0E0E] p-1.5 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full h-11 rounded-lg lg:rounded-full bg-[#0E0E0E] text-white text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#8B0E18] lg:hover:bg-[#3A3A3A] active:scale-[0.99] disabled:opacity-50 transition-all mt-2 cursor-pointer"
                  >
                    {authSubmitting
                      ? 'Please wait...'
                      : authTab === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                  </button>

                  <p className="text-center text-xs text-[#71717A] pt-2">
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
                          className="font-semibold text-[#0E0E0E] hover:text-[#8B0E18] transition-colors cursor-pointer"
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
                          className="font-semibold text-[#0E0E0E] hover:text-[#8B0E18] transition-colors cursor-pointer"
                        >
                          Sign in
                        </button>
                      </>
                    )}
                  </p>
                </form>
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
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#71717A] hover:text-[#0E0E0E] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </button>

                <div className="space-y-1">
                  <div className="w-10 h-10 rounded-lg bg-[#FAFAFA] border border-black/10 flex items-center justify-center mb-3">
                    <KeyRound className="w-4 h-4 text-[#0E0E0E]" />
                  </div>
                  <h2 className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-[#0E0E0E]">
                    Reset Password
                  </h2>
                  <p className="text-xs text-[#71717A] leading-relaxed">
                    {forgotStep === 1
                      ? 'Enter your registered email to receive a 6-digit verification code.'
                      : `Enter the 6-digit code sent to ${forgotEmail} and choose a new password.`}
                  </p>
                </div>

                {forgotStep === 1 ? (
                  <form onSubmit={handleRequestResetCode} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#52525B] mb-1.5">
                        Registered Email *
                      </label>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full h-11 rounded-lg bg-[#FAFAFA] border border-black/15 px-3.5 text-base sm:text-sm text-[#0E0E0E] placeholder:text-[#A1A1AA] focus:bg-white focus:border-[#0E0E0E] focus:outline-none transition-colors"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full h-11 rounded-lg bg-[#0E0E0E] text-white text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#8B0E18] transition-colors cursor-pointer"
                    >
                      {authSubmitting ? 'Sending Code...' : 'Send Reset Code'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmResetPassword} className="space-y-4">
                    {devResetHint && (
                      <div className="rounded-lg bg-[#FAFAFA] border border-[#8B0E18]/25 p-3 text-xs text-[#3A3A3A]">
                        <span className="font-semibold">Verification Code: </span>
                        <span className="font-bold tracking-widest text-[#0E0E0E]">{devResetHint}</span>
                      </div>
                    )}
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#52525B] mb-1.5">
                        6-Digit Reset Code *
                      </label>
                      <input
                        required
                        inputMode="numeric"
                        placeholder="123456"
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        className="w-full h-11 rounded-lg bg-[#FAFAFA] border border-black/15 px-3.5 text-base sm:text-sm text-[#0E0E0E] tracking-widest placeholder:text-[#A1A1AA] focus:bg-white focus:border-[#0E0E0E] focus:outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#52525B] mb-1.5">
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
                          className="w-full h-11 rounded-lg bg-[#FAFAFA] border border-black/15 px-3.5 pr-11 text-base sm:text-sm text-[#0E0E0E] placeholder:text-[#A1A1AA] focus:bg-white focus:border-[#0E0E0E] focus:outline-none transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewForgotPassword((s) => !s)}
                          aria-label={showNewForgotPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#0E0E0E] p-1.5 cursor-pointer"
                        >
                          {showNewForgotPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full h-11 rounded-lg bg-[#0E0E0E] text-white text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#8B0E18] transition-colors cursor-pointer"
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
      </div>
    );
  }

  const unreadNotifs = (user.notifications || []).filter((n) => !n.isRead).length;

  const userInitial = String(user.name || user.email || 'M').trim().charAt(0).toUpperCase();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
      {/* Compact Dark Member Header Card */}
      <section className="rounded-2xl bg-[#0E0E0E] text-white px-5 py-5 sm:px-7 sm:py-6 flex items-center justify-between gap-4 shadow-[0_16px_40px_-24px_rgba(14,14,14,0.3)]">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#8B0E18] text-white font-display font-bold text-base sm:text-lg flex items-center justify-center shrink-0">
            {userInitial}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#E04B56] font-bold">
              Member Account
            </p>
            <h1 className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-white truncate mt-1">
              {user.name}
            </h1>
            <p className="text-[11px] text-white/65 truncate">{user.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="rounded-full flex items-center gap-1.5 border border-white/25 bg-white/10 text-white px-4 py-2 text-[10.5px] font-semibold uppercase tracking-wider hover:bg-white hover:text-[#0E0E0E] transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </section>

      {/* 4-Tile Bento Quick Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { id: 'orders', label: 'Orders', meta: `${orders.length} total`, icon: Package },
          { id: 'addresses', label: 'Addresses', meta: `${(user.addresses || []).length} saved`, icon: MapPin },
          { id: 'profile', label: 'Profile', meta: 'Password & Info', icon: UserIcon },
          { id: 'notifications', label: 'Alerts', meta: `${unreadNotifs} unread`, icon: Bell },
        ].map((tile) => {
          const active = activeTab === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => setActiveTab(tile.id)}
              className={`rounded-2xl p-4 text-left border transition-all cursor-pointer ${
                active
                  ? 'bg-[#0E0E0E] text-white border-[#0E0E0E] shadow-[0_12px_28px_-14px_rgba(14,14,14,0.45)]'
                  : 'bg-white text-[#0E0E0E] border-black/10 hover:border-[#0E0E0E]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    active ? 'bg-white/15 text-[#E04B56]' : 'bg-[#F4F4F5] text-[#0E0E0E]'
                  }`}
                >
                  <tile.icon className="w-4 h-4" />
                </span>
                {tile.id === 'notifications' && unreadNotifs > 0 && !active && (
                  <span className="w-2 h-2 rounded-full bg-[#8B0E18]" />
                )}
              </div>
              <p className="text-xs font-bold uppercase tracking-wider">{tile.label}</p>
              <p className={`text-[11px] mt-0.5 ${active ? 'text-white/70' : 'text-[#71717A]'}`}>
                {tile.meta}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Section Panel */}
      <div>
        <div>
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-[#0E0E0E]">
                  Your Orders <span className="text-[#71717A] font-semibold">({orders.length})</span>
                </h2>
                <span className="rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#FAFAFA] border border-black/10 px-3 py-1 text-[#52525B]">
                  7-Day Size Exchange
                </span>
              </div>
              {orders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-black/10 p-10 text-center text-xs text-[#71717A]">
                  No orders yet.{' '}
                  <Link to="/shop" className="font-semibold text-[#0E0E0E] hover:text-[#8B0E18] transition-colors">
                    Start Shopping
                  </Link>
                </div>
              ) : (
                orders.map((ord) => {
                  const isCancelled = ['cancelled', 'returned'].includes(ord.orderStatus);
                  const isDelivered = ord.orderStatus === 'delivered';
                  const hasInvoiceAccess = Boolean(
                    ord.invoiceNumber || (ord.paymentStatus === 'paid' && !isCancelled)
                  );
                  return (
                    <div
                      key={ord._id}
                      className="bg-white rounded-2xl border border-black/10 shadow-[0_6px_24px_-18px_rgba(14,14,14,0.12)] p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-1">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs">
                          <span className="font-bold text-[#0E0E0E] tracking-tight">#{ord.orderNumber}</span>
                          {ord.invoiceNumber && (
                            <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FAFAFA] border border-black/10 text-[#3A3A3A]">
                              {ord.invoiceNumber}
                            </span>
                          )}
                          <span className="text-[#71717A] text-[11px]">
                            {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-wider">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${
                              isCancelled
                                ? 'bg-red-50 text-[#8B0E18]'
                                : isDelivered
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-[#0E0E0E] text-white'
                            }`}
                          >
                            {ord.orderStatus.replace(/_/g, ' ')}
                          </span>
                          <span className="rounded-full bg-[#F4F4F5] px-2.5 py-0.5 font-medium text-[#52525B]">
                            {ord.paymentMethod} • {ord.paymentStatus}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex items-center gap-3.5">
                            <img
                              src={resolveImageUrl(it.image)}
                              alt={it.name}
                              className="w-14 h-16 rounded-lg object-contain object-center p-1 bg-[#FAFAFA] border border-black/[0.06] shrink-0"
                            />
                            <div className="flex-1 min-w-0 text-xs">
                              <p className="font-semibold uppercase text-[#0E0E0E] leading-snug line-clamp-2">
                                {it.name}
                              </p>
                              <p className="text-[11px] text-[#71717A] mt-0.5">
                                {it.size} • {it.color} • Qty {it.quantity}
                              </p>
                            </div>
                            <span className="text-xs font-semibold text-[#0E0E0E] tabular-nums shrink-0">
                              {formatINR(it.price * it.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div>
                          <p className="text-[10px] font-medium uppercase tracking-wider text-[#71717A] leading-none">
                            Order Total
                          </p>
                          <p className="text-sm font-bold text-[#0E0E0E] tabular-nums mt-0.5">
                            {formatINR(ord.totalAmount)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/track-order?orderNumber=${ord.orderNumber}&email=${encodeURIComponent(ord.customerEmail)}`}
                            className="rounded-full bg-[#0E0E0E] text-white px-4 py-1.5 text-[10.5px] uppercase tracking-wider font-semibold hover:bg-[#3A3A3A] transition-colors"
                          >
                            Track Order
                          </Link>
                          {hasInvoiceAccess && (
                            <>
                              <button
                                type="button"
                                onClick={() => setInvoiceOrderId(ord._id)}
                                className="rounded-full border border-black/15 bg-white text-[#0E0E0E] px-3.5 py-1.5 text-[10.5px] uppercase tracking-wider font-semibold inline-flex items-center gap-1 hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-colors cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" /> View Invoice
                              </button>
                              <button
                                type="button"
                                disabled={downloadingInvoiceId === ord._id}
                                onClick={() => handleCustomerDownloadInvoice(ord)}
                                className="rounded-full bg-[#8B0E18] text-white px-3.5 py-1.5 text-[10.5px] uppercase tracking-wider font-semibold inline-flex items-center gap-1 hover:bg-[#a61420] transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <Download className="w-3.5 h-3.5" />
                                {downloadingInvoiceId === ord._id ? 'Downloading...' : 'Download Invoice'}
                              </button>
                            </>
                          )}
                          {['placed', 'confirmed', 'packed'].includes(ord.orderStatus) && (
                            <button
                              onClick={() => handleCancelOrder(ord._id)}
                              className="rounded-full border border-red-200 bg-red-50/70 text-[#8B0E18] px-3.5 py-1.5 text-[10.5px] uppercase tracking-wider font-semibold inline-flex items-center gap-1 hover:bg-[#8B0E18] hover:text-white hover:border-[#8B0E18] transition-colors cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Cancel
                            </button>
                          )}
                          {ord.orderStatus === 'delivered' && (
                            <button
                              onClick={() => handleRequestExchange(ord._id)}
                              className="rounded-full border border-black/15 bg-white text-[#0E0E0E] px-3.5 py-1.5 text-[10.5px] uppercase tracking-wider font-semibold inline-flex items-center gap-1 hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Exchange
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'addresses' && (() => {
            const savedList = user.addresses || [];
            const hasSaved = savedList.length > 0;
            return (
              <div
                className={
                  hasSaved
                    ? 'max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-start'
                    : 'max-w-lg mx-auto space-y-4'
                }
              >
                <div className="space-y-3">
                  <h2
                    className={`font-brand text-xs font-bold uppercase tracking-[0.1em] text-[#0E0E0E] ${
                      hasSaved ? '' : 'text-center'
                    }`}
                  >
                    Saved Addresses{' '}
                    <span className="text-[#71717A] font-semibold">({savedList.length})</span>
                  </h2>
                  {hasSaved ? (
                    savedList.map((a) => (
                      <div
                        key={a._id}
                        className="bg-white rounded-2xl border border-black/10 shadow-[0_6px_24px_-18px_rgba(14,14,14,0.12)] p-4 text-xs relative"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold uppercase text-[#0E0E0E]">
                            {a.label}{' '}
                            {a.isDefault && (
                              <span className="rounded-full bg-[#FAFAFA] border border-[#8B0E18]/40 px-2 py-0.5 ml-1 text-[10px] text-[#8B0E18]">
                                DEFAULT
                              </span>
                            )}
                          </span>
                          <button
                            onClick={() => handleDeleteAddress(a._id)}
                            className="text-[#52525B] hover:text-red-700 cursor-pointer"
                            aria-label="Delete address"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="font-semibold text-[#3A3A3A]">
                          {a.fullName} • {a.phone}
                        </p>
                        <p className="text-[#52525B] mt-1">
                          {a.line1}
                          {a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} - {a.pincode}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-xs text-[#71717A]">
                      No saved addresses yet. Addresses used at checkout are saved automatically.
                    </p>
                  )}
                </div>

                <form
                  onSubmit={handleAddAddress}
                  className="bg-white rounded-2xl border border-black/10 shadow-[0_6px_24px_-18px_rgba(14,14,14,0.12)] p-5 sm:p-6 space-y-3 text-xs"
                >
                  <h3 className="font-bold uppercase tracking-wider flex items-center gap-1.5 text-[#0E0E0E]">
                    <Plus className="w-4 h-4 text-[#8B0E18]" /> Add New Address
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      placeholder="Label (Home/Work)"
                      value={addrForm.label}
                      onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                      className="rounded-xl bg-white border border-black/15 px-3 py-2.5 focus:border-[#0E0E0E] focus:outline-none transition-colors"
                    />
                    <input
                      required
                      placeholder="Full Name *"
                      value={addrForm.fullName}
                      onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                      className="rounded-xl bg-white border border-black/15 px-3 py-2.5 focus:border-[#0E0E0E] focus:outline-none transition-colors"
                    />
                  </div>
                  <input
                    required
                    placeholder="Phone *"
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                    className="w-full rounded-xl bg-white border border-black/15 px-3 py-2.5 focus:border-[#0E0E0E] focus:outline-none transition-colors"
                  />
                  <input
                    required
                    placeholder="Address Line 1 *"
                    value={addrForm.line1}
                    onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                    className="w-full rounded-xl bg-white border border-black/15 px-3 py-2.5 focus:border-[#0E0E0E] focus:outline-none transition-colors"
                  />
                  <div className="space-y-2.5">
                    <StateCitySelect
                      stateValue={addrForm.state}
                      cityValue={addrForm.city}
                      showLabels={false}
                      onChange={({ state, city }) =>
                        setAddrForm((prev) => ({ ...prev, state, city }))
                      }
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                      fieldClassName="w-full rounded-xl bg-white border border-black/15 px-3 py-2.5 focus:border-[#0E0E0E] focus:outline-none transition-colors"
                    />
                    <input
                      required
                      placeholder="Pincode *"
                      value={addrForm.pincode}
                      onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                      className="w-full rounded-xl bg-white border border-black/15 px-3 py-2.5 focus:border-[#0E0E0E] focus:outline-none transition-colors"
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
            );
          })()}

          {activeTab === 'profile' && (
            <div className="space-y-4 max-w-lg mx-auto">
              <h2 className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-[#0E0E0E] text-center">
                Profile &amp; Password
              </h2>
              <form
                onSubmit={handleProfileUpdate}
                className="bg-white rounded-2xl border border-black/10 shadow-[0_6px_24px_-18px_rgba(14,14,14,0.12)] p-5 sm:p-6 space-y-4 text-xs"
              >
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10.5px] uppercase tracking-wider font-semibold text-[#52525B] mb-1.5">
                      Full Name
                    </label>
                    <input
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full rounded-xl bg-white border border-black/15 px-3.5 py-2.5 text-xs text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] uppercase tracking-wider font-semibold text-[#52525B] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full rounded-xl bg-white border border-black/15 px-3.5 py-2.5 text-xs text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-black/[0.08] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0E0E0E] flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#8B0E18]" /> Change Password
                    </p>
                    <span className="text-[10px] text-[#71717A]">Optional</span>
                  </div>
                  <div className="relative">
                    <input
                      type={showCurrentPwd ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Current Password"
                      value={profileForm.currentPassword}
                      onChange={(e) => setProfileForm({ ...profileForm, currentPassword: e.target.value })}
                      className="w-full rounded-xl bg-white border border-black/15 px-3.5 py-2.5 pr-10 text-xs text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPwd((v) => !v)}
                      aria-label={showCurrentPwd ? 'Hide current password' : 'Show current password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#0E0E0E] cursor-pointer"
                    >
                      {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showNewPwd ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="New Password (min 6 chars)"
                      value={profileForm.newPassword}
                      onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                      className="w-full rounded-xl bg-white border border-black/15 px-3.5 py-2.5 pr-10 text-xs text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd((v) => !v)}
                      aria-label={showNewPwd ? 'Hide new password' : 'Show new password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#0E0E0E] cursor-pointer"
                    >
                      {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <input
                    type={showNewPwd ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Confirm New Password"
                    value={profileForm.confirmNewPassword}
                    onChange={(e) => setProfileForm({ ...profileForm, confirmNewPassword: e.target.value })}
                    className="w-full rounded-xl bg-white border border-black/15 px-3.5 py-2.5 text-xs text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  disabled={profileSaving}
                  className="w-full rounded-full bg-[#0E0E0E] text-white px-6 py-2.5 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#3A3A3A] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {profileSaving ? 'Saving...' : 'Update Profile'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <h2 className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-[#0E0E0E]">
                  Notifications{' '}
                  <span className="text-[#71717A] font-semibold">
                    ({(user.notifications || []).length})
                  </span>
                </h2>
                {unreadNotifs > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkNotificationsRead}
                    className="rounded-full border border-[#0E0E0E] bg-[#0E0E0E] text-white px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider hover:bg-[#8B0E18] hover:border-[#8B0E18] transition-colors cursor-pointer"
                  >
                    Mark All Read ({unreadNotifs})
                  </button>
                )}
              </div>
              {(user.notifications || []).length === 0 ? (
                <div className="bg-white rounded-2xl border border-black/10 p-10 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-[#F4F4F5] text-[#71717A] flex items-center justify-center mx-auto">
                    <Bell className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-semibold text-[#0E0E0E]">You&apos;re all caught up</p>
                  <p className="text-[11px] text-[#71717A]">
                    Order updates and drop alerts will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {user.notifications.map((n, idx) => {
                    const isOrder = n.type === 'order';
                    const isPromo = n.type === 'promo';
                    const NotifIcon = isOrder ? Package : isPromo ? Sparkles : Bell;
                    return (
                      <div
                        key={n._id || idx}
                        className={`relative bg-white rounded-2xl border shadow-[0_6px_24px_-18px_rgba(14,14,14,0.12)] p-4 sm:p-5 transition-colors overflow-hidden ${
                          n.isRead
                            ? 'border-black/10 hover:border-black/20'
                            : 'border-[#8B0E18]/30'
                        }`}
                      >
                        {!n.isRead && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-0 bottom-0 w-1 bg-[#8B0E18]"
                          />
                        )}
                        <div className="flex items-start gap-3.5">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                              n.isRead
                                ? 'bg-[#F4F4F5] text-[#52525B]'
                                : 'bg-[#8B0E18]/10 text-[#8B0E18]'
                            }`}
                          >
                            <NotifIcon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2.5">
                              <p className="text-xs sm:text-[13px] font-bold text-[#0E0E0E] leading-snug">
                                {renderBrandText(n.title, {
                                  variant: 'dark',
                                  className: 'text-[0.9em] tracking-[0.06em]',
                                })}
                              </p>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider shrink-0 ${
                                  n.isRead
                                    ? 'bg-[#F4F4F5] text-[#71717A]'
                                    : 'bg-red-50 text-[#8B0E18]'
                                }`}
                              >
                                {!n.isRead && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#8B0E18]" />
                                )}
                                {n.isRead ? 'Read' : 'New'}
                              </span>
                            </div>
                            <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                              {renderBrandText(n.message, {
                                variant: 'dark',
                                className: 'text-[0.88em] tracking-[0.06em]',
                              })}
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                              <span className="inline-flex items-center gap-1 text-[10.5px] text-[#71717A]">
                                <Clock className="w-3 h-3" />
                                {new Date(n.createdAt).toLocaleString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })}
                              </span>
                              {n.link && (
                                <Link
                                  to={n.link}
                                  className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#0E0E0E] hover:text-[#8B0E18] transition-colors"
                                >
                                  {isOrder ? 'Track Order' : 'View'}
                                  <ArrowRight className="w-3 h-3" />
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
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

      <InvoiceModal
        open={Boolean(invoiceOrderId)}
        orderId={invoiceOrderId}
        onClose={() => setInvoiceOrderId('')}
        onToast={showToast}
        onLoaded={(inv) => {
          setOrders((prev) =>
            prev.map((o) =>
              o._id === invoiceOrderId
                ? {
                    ...o,
                    invoice: inv._id,
                    invoiceNumber: inv.invoiceNumber,
                    invoiceStatus: inv.status,
                    invoiceIssuedAt: inv.issuedAt,
                  }
                : o
            )
          );
        }}
      />
    </div>
  );
}
