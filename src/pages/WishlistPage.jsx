import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { setPageSEO } from '../api/client';
import { savePendingAction } from '../utils/pendingAuthAction';
import ProductCard from '../components/ProductCard';
import { BrandWordmark } from '../components/BrandLogo';

export default function WishlistPage() {
  const { user, loading, wishlistItems } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setPageSEO('Wishlist | REDVEIN', 'Your saved REDVEIN streetwear items.', { noIndex: true });
  }, []);

  const goSignIn = (mode = 'login') => {
    savePendingAction({ type: 'wishlist-page', returnTo: '/wishlist' });
    navigate(`/account?mode=${mode}&reason=wishlist`);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
      {/* Compact Dark Header Box (matches About Us) */}
      <section className="rounded-2xl bg-[#0E0E0E] text-white border border-black/20 px-6 py-5 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_16px_40px_-24px_rgba(14,14,14,0.3)]">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[1.5px] bg-[#E04B56]" />
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#E04B56] font-bold">
              Saved Drops
            </span>
          </div>
          <h1 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide leading-tight text-white">
            Your Wishlist
          </h1>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/5 px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-white/85 shrink-0 self-start sm:self-auto">
          <Heart className="w-3 h-3 text-[#E04B56]" /> {user ? wishlistItems.length : 0} Saved
        </span>
      </section>

      {!loading && !user ? (
        <div className="bg-white rounded-2xl border border-black/10 p-8 sm:p-12 text-center shadow-[0_16px_40px_-24px_rgba(14,14,14,0.08)]">
          <div className="w-12 h-12 rounded-full bg-[#0E0E0E] text-[#E04B56] flex items-center justify-center mx-auto mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <p className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[#0E0E0E]">
            Sign In to View Your Wishlist
          </p>
          <p className="text-xs sm:text-sm text-[#71717A] mt-1.5 mb-6 leading-relaxed max-w-md mx-auto">
            Save and manage your favourite drops under your{' '}
            <BrandWordmark
              name="REDVEIN"
              variant="dark"
              className="text-[0.92em] tracking-[0.1em]"
            />{' '}
            account.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => goSignIn('login')}
              className="rounded-full bg-[#0E0E0E] text-white px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-[#8B0E18] transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => goSignIn('register')}
              className="rounded-full border border-black/20 bg-white text-[#0E0E0E] px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] hover:border-[#0E0E0E] transition-colors cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
      ) : wishlistItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-black/10 p-8 sm:p-12 text-center shadow-[0_16px_40px_-24px_rgba(14,14,14,0.08)]">
          <div className="w-12 h-12 rounded-full bg-[#0E0E0E] text-[#E04B56] flex items-center justify-center mx-auto mb-4">
            <Heart className="w-5 h-5" />
          </div>
          <p className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[#0E0E0E]">
            Nothing saved yet
          </p>
          <p className="text-xs sm:text-sm text-[#71717A] mt-1.5 mb-6">
            Tap the heart icon on any drop to save it here.
          </p>
          <Link
            to="/shop"
            className="inline-block rounded-full bg-[#0E0E0E] text-white px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-[#8B0E18] transition-colors"
          >
            Explore Drops
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {wishlistItems.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
