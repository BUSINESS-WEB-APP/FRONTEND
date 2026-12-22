import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { resolveImageUrl, setPageSEO } from '../../api/client';
import BrandLogo, { BrandWordmark } from '../../components/BrandLogo';

const LOOKBOOK_PREVIEWS = [
  { src: '/uploads/catalog/shirt-olive.jpg', alt: 'Olive Utility Overshirt' },
  { src: '/uploads/catalog/tee-cream.jpg', alt: 'Oversized Architectural Tee' },
  { src: '/uploads/catalog/tee-black.jpg', alt: 'Heavyweight Obsidian Tee' },
];

export default function AdminLoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setPageSEO('Admin Console Sign In | REDVEIN', 'Authorized REDVEIN operations access.', {
      noIndex: true,
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await login(email, password, true);
      showToast('Admin session authenticated');
      navigate('/admin');
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid administrator credentials';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#3A3A3A] flex flex-col justify-between px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Minimal Brand Utility Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <BrandLogo variant="dark" className="w-7 h-7" alt="REDVEIN" />
          <BrandWordmark name="REDVEIN" variant="dark" className="text-xs sm:text-sm tracking-[0.22em]" />
        </Link>
        <button
          type="button"
          onClick={() => {
            const idx = window.history.state?.idx;
            if (typeof idx === 'number' ? idx > 0 : window.history.length > 1) {
              navigate(-1);
            } else {
              navigate('/');
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0E0E0E] hover:border-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>
      </header>

      {/* Main Centered Executive Two-Column Card */}
      <main className="w-full max-w-5xl mx-auto my-6 sm:my-8">
        <div className="bg-white border border-black/10 shadow-[0_24px_60px_-24px_rgba(23,23,23,0.14)] grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Editorial Lookbook Image Column */}
          <aside className="lg:col-span-6 relative min-h-[280px] sm:min-h-[340px] lg:min-h-[560px] bg-[#0E0E0E] text-[#FAFAFA] overflow-hidden flex flex-col justify-between p-6 sm:p-9">
            <img
              src={resolveImageUrl('/hero/hero-unisex-4.jpg')}
              alt="Streetwear collection editorial lookbook"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E] via-[#0E0E0E]/55 to-[#0E0E0E]/35" />

            {/* Top Editorial Tag Bar */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 border border-white/20 bg-[#0E0E0E]/75 backdrop-blur-sm px-3 py-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#E04B56]" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E04B56]">
                  Operations Console
                </span>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80 bg-[#0E0E0E]/65 backdrop-blur-sm px-2.5 py-1 border border-white/15">
                Atelier // Studio
              </span>
            </div>

            {/* Bottom Lookbook Caption & Curated Studio Thumbnails */}
            <div className="relative z-10 mt-10">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight leading-[1.12] text-white">
                Command Center for Modern Streetwear.
              </h2>
              <p className="mt-2.5 text-xs sm:text-sm text-white/80 leading-relaxed max-w-md">
                Manage seasonal drops, SKU inventory, customer fulfillment, and storefront campaigns
                from one unified workspace.
              </p>

              {/* Visual Collection Strip */}
              <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {LOOKBOOK_PREVIEWS.map((img) => (
                    <div
                      key={img.src}
                      className="w-11 h-14 border border-white/25 overflow-hidden bg-[#262626] shrink-0"
                    >
                      <img
                        src={resolveImageUrl(img.src)}
                        alt={img.alt}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  ))}
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E04B56]">
                    Live Catalog Sync
                  </p>
                  <p className="text-[11px] text-white/75 mt-0.5">Role-Verified Access</p>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Bright Authentication Form Column */}
          <section className="lg:col-span-6 p-8 sm:p-11 lg:p-12 flex flex-col justify-between bg-white text-[#0E0E0E]">
            <div>
              <div className="mb-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#52525B] mb-1.5">
                  Authorized Personnel Only
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0E0E0E]">
                  Admin Sign In
                </h1>
                <p className="text-sm text-[#52525B] mt-1.5">
                  Authenticate with your administrator account to manage orders and catalog.
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#3A3A3A] mb-2"
                  >
                    Administrator Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="admin@redvein.in"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl bg-white border border-black/15 pl-10 pr-4 py-3 text-sm text-[#0E0E0E] placeholder:text-[#52525B]/60 focus:border-[#0E0E0E] focus:ring-1 focus:ring-[#0E0E0E] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#3A3A3A]"
                    >
                      Password
                    </label>
                    <span className="text-[11px] text-[#52525B]">Encrypted Session</span>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-password"
                      type={showPass ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl bg-white border border-black/15 pl-10 pr-11 py-3 text-sm text-[#0E0E0E] placeholder:text-[#52525B]/60 focus:border-[#0E0E0E] focus:ring-1 focus:ring-[#0E0E0E] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52525B] hover:text-[#0E0E0E] p-1 transition-colors rounded-full"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#0E0E0E] text-white py-3 px-6 text-xs font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2.5 hover:bg-[#2a2a2a] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-[#E04B56]" />
                  <span>{loading ? 'Authenticating Session...' : 'Sign In to Admin Console'}</span>
                  {!loading && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </form>
            </div>
          </section>
        </div>
      </main>

      {/* Subtle Footer Meta */}
      <footer className="w-full max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#52525B]">
        <span>
          © {new Date().getFullYear()}{' '}
          <BrandWordmark
            name="REDVEIN"
            variant="dark"
            className="text-[0.92em] tracking-[0.1em]"
          />{' '}
          Apparel India. All rights reserved.
        </span>
        <span>Protected administrative endpoint • Role-based access control enabled</span>
      </footer>
    </div>
  );
}
