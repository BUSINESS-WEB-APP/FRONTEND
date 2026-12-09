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

const LOOKBOOK_PREVIEWS = [
  { src: '/uploads/catalog/shirt-olive.jpg', alt: 'Olive Utility Overshirt' },
  { src: '/uploads/catalog/tee-cream.jpg', alt: 'Oversized Architectural Tee' },
  { src: '/uploads/catalog/tee-black.jpg', alt: 'Heavyweight Obsidian Tee' },
];

export default function AdminLoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@rawform.in');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setPageSEO('Admin Console Sign In | RAWFORM®', 'Authorized RAWFORM operations access.', {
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

  const handleFillDemo = () => {
    setEmail('admin@rawform.in');
    setPassword('Admin@123');
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#333333] flex flex-col justify-between px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Minimal Brand Utility Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
            <rect width="40" height="40" fill="#171717" />
            <path
              d="M10 11h12c4.5 0 7 2.5 7 6.2 0 2.8-1.5 5-4.3 5.9L30 30h-5.6l-4.5-6h-4.4v6H10V11zm5.5 4.8v4h6.3c1.6 0 2.5-.8 2.5-2s-.9-2-2.5-2h-6.3z"
              fill="#F5F5F0"
            />
          </svg>
          <span className="font-display font-extrabold text-sm tracking-tight uppercase text-[#171717]">
            RAWFORM®
          </span>
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777777] hover:text-[#171717] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Storefront
        </Link>
      </header>

      {/* Main Centered Executive Two-Column Card */}
      <main className="w-full max-w-5xl mx-auto my-6 sm:my-8">
        <div className="bg-white border border-black/10 shadow-[0_24px_60px_-24px_rgba(23,23,23,0.14)] grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Editorial Lookbook Image Column */}
          <aside className="lg:col-span-6 relative min-h-[280px] sm:min-h-[340px] lg:min-h-[560px] bg-[#171717] text-[#F5F5F0] overflow-hidden flex flex-col justify-between p-6 sm:p-9">
            <img
              src={resolveImageUrl('/uploads/catalog/hero-2.jpg')}
              alt="Streetwear collection editorial lookbook"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#171717] via-[#171717]/55 to-[#171717]/35" />

            {/* Top Editorial Tag Bar */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 border border-white/20 bg-[#171717]/75 backdrop-blur-sm px-3 py-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C6B69A]" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C6B69A]">
                  Operations Console
                </span>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80 bg-[#171717]/65 backdrop-blur-sm px-2.5 py-1 border border-white/15">
                Atelier // Studio
              </span>
            </div>

            {/* Bottom Lookbook Caption & Curated Studio Thumbnails */}
            <div className="relative z-10 mt-10">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight leading-[1.12] text-white">
                Command Center for Modern Menswear.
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
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C6B69A]">
                    Live Catalog Sync
                  </p>
                  <p className="text-[11px] text-white/75 mt-0.5">Role-Verified Access</p>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Clean Authentication Form Column */}
          <section className="lg:col-span-6 p-8 sm:p-11 lg:p-12 flex flex-col justify-between bg-white">
            <div>
              <div className="mb-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#777777] mb-1.5">
                  Authorized Personnel Only
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171717]">
                  Admin Sign In
                </h1>
                <p className="text-sm text-[#777777] mt-1.5">
                  Authenticate with your administrator account to manage orders and catalog.
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 flex items-center gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#333333] mb-2"
                  >
                    Administrator Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="admin@rawform.in"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white border border-black/15 pl-10 pr-4 py-3 text-sm text-[#171717] placeholder:text-[#777777]/60 focus:border-[#171717] focus:ring-1 focus:ring-[#171717] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#333333]"
                    >
                      Password
                    </label>
                    <span className="text-[11px] text-[#777777]">Encrypted Session</span>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-password"
                      type={showPass ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-white border border-black/15 pl-10 pr-11 py-3 text-sm text-[#171717] placeholder:text-[#777777]/60 focus:border-[#171717] focus:ring-1 focus:ring-[#171717] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#171717] p-1 transition-colors"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#171717] text-white py-3.5 px-6 text-xs font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2.5 hover:bg-[#2a2a2a] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-[#C6B69A]" />
                  <span>{loading ? 'Authenticating Session...' : 'Sign In to Admin Console'}</span>
                  {!loading && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </form>
            </div>

            {/* Bottom Structured Sandbox Helper */}
            <div className="mt-8 pt-5 border-t border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#777777]">
                <span className="font-semibold text-[#333333]">Sandbox Access:</span>{' '}
                <span>admin@rawform.in</span>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="inline-flex items-center justify-center border border-black/15 bg-[#F5F5F0] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#171717] hover:bg-[#171717] hover:text-white transition-colors cursor-pointer shrink-0"
              >
                Auto-Fill Demo Access
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Subtle Footer Meta */}
      <footer className="w-full max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#777777]">
        <span>© {new Date().getFullYear()} RAWFORM® Apparel India. All rights reserved.</span>
        <span>Protected administrative endpoint • Role-based access control enabled</span>
      </footer>
    </div>
  );
}
