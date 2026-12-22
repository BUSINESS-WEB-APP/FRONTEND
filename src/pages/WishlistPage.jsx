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
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <section className="rounded-2xl bg-[#0E0E0E] text-white border border-black/20 p-6 sm:p-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-[0_20px_50px_-28px_rgba(14,14,14,0.3)]">
        <div>
          <div className="inline-flex items-center gap-2.5 mb-2">
            <span className="w-5 h-[1.5px] bg-[#E04B56]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E04B56] font-bold">
              Saved Drops
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight">
            Your Wishlist
          </h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-[10px] font-mono uppercase tracking-widest text-white/85 shrink-0 self-start sm:self-auto">
          <Heart className="w-3.5 h-3.5 text-[#E04B56]" /> {user ? wishlistItems.length : 0} Saved
        </span>
      </section>

      {!loading && !user ? (
        <div className="bg-white rounded-2xl border border-black/10 p-10 sm:p-14 text-center max-w-xl mx-auto shadow-[0_20px_50px_-28px_rgba(14,14,14,0.08)]">
          <div className="w-14 h-14 rounded-full bg-[#0E0E0E] text-[#E04B56] flex items-center justify-center mx-auto mb-5">
            <Lock className="w-6 h-6" />
          </div>
          <p className="font-display text-2xl font-bold uppercase text-[#0E0E0E]">
            Sign In to View Your Wishlist
          </p>
          <p className="text-xs font-mono text-[#52525B] mt-2 mb-6 leading-relaxed">
            Save and manage your favourite drops under your{' '}
            <BrandWordmark
              name="REDVEIN"
              variant="dark"
              className="text-[0.92em] tracking-[0.1em]"
            />{' '}
            account.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => goSignIn('login')}
              className="rounded-full bg-[#0E0E0E] text-white px-7 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-widest hover:bg-[#8B0E18] transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => goSignIn('register')}
              className="rounded-full border border-black/25 bg-white text-[#0E0E0E] px-7 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-widest hover:border-[#0E0E0E] transition-colors cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
      ) : wishlistItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-black/10 p-12 sm:p-16 text-center shadow-[0_20px_50px_-28px_rgba(14,14,14,0.08)]">
          <div className="w-14 h-14 rounded-full bg-[#0E0E0E] text-[#E04B56] flex items-center justify-center mx-auto mb-5">
            <Heart className="w-6 h-6" />
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold uppercase text-[#0E0E0E]">
            Nothing saved yet
          </p>
          <p className="text-xs font-mono text-[#52525B] mt-2 mb-6">
            Tap the heart icon on any drop to save it here.
          </p>
          <Link
            to="/shop"
            className="inline-block rounded-full bg-[#0E0E0E] text-white px-7 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-widest hover:bg-[#8B0E18] transition-colors"
          >
            Explore Drops
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {wishlistItems.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
