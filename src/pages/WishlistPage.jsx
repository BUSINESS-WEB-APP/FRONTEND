import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { setPageSEO } from '../api/client';
import ProductCard from '../components/ProductCard';

export default function WishlistPage() {
  const { wishlistItems } = useAuth();

  useEffect(() => {
    setPageSEO('Wishlist | RAWFORM®', 'Your saved RAWFORM streetwear items.', { noIndex: true });
  }, []);

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-12">
      <div className="border-b border-black/15 pb-5 mb-8">
        <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">
          SAVED ITEMS ({wishlistItems.length})
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight mt-1">
          Your Wishlist
        </h1>
      </div>

      {wishlistItems.length === 0 ? (
        <div className="bg-white border border-black/15 p-16 text-center">
          <Heart className="w-12 h-12 mx-auto text-black/20 mb-4" />
          <p className="font-display text-xl font-bold uppercase">Nothing saved yet</p>
          <p className="text-xs font-mono text-black/60 mt-2 mb-6">
            Tap the heart icon on any drop to save it here.
          </p>
          <Link
            to="/shop"
            className="inline-block bg-[#111111] text-white px-7 py-3.5 text-xs font-mono font-bold uppercase tracking-widest"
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
