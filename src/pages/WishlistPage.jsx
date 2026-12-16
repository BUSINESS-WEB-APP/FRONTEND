import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { setPageSEO } from '../api/client';
import { savePendingAction } from '../utils/pendingAuthAction';
import ProductCard from '../components/ProductCard';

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
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-12">
      <div className="border-b border-black/15 pb-5 mb-8">
        <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">
          SAVED ITEMS ({user ? wishlistItems.length : 0})
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight mt-1">
          Your Wishlist
        </h1>
      </div>

      {!loading && !user ? (
        <div className="bg-white rounded-2xl border border-black/15 p-10 sm:p-16 text-center max-w-xl mx-auto">
          <Lock className="w-10 h-10 mx-auto text-[#8B0E18] mb-4" />
          <p className="font-display text-2xl font-bold uppercase text-[#0E0E0E]">
            Sign In to View Your Wishlist
          </p>
          <p className="text-xs font-mono text-black/60 mt-2 mb-6">
            Save and manage your favourite drops under your REDVEIN account.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => goSignIn('login')}
              className="rounded-full bg-[#0E0E0E] text-white px-7 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-widest hover:bg-[#3A3A3A] transition-colors cursor-pointer"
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
        <div className="bg-white rounded-2xl border border-black/15 p-16 text-center">
          <Heart className="w-12 h-12 mx-auto text-black/20 mb-4" />
          <p className="font-display text-xl font-bold uppercase">Nothing saved yet</p>
          <p className="text-xs font-mono text-black/60 mt-2 mb-6">
            Tap the heart icon on any drop to save it here.
          </p>
          <Link
            to="/shop"
            className="inline-block rounded-full bg-[#0E0E0E] text-white px-7 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-widest hover:bg-[#3A3A3A] transition-colors"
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
