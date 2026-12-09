import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatINR, resolveImageUrl } from '../api/client';

export default function CartDrawer() {
  const { items, subtotal, drawerOpen, setDrawerOpen, updateQuantity, removeItem } = useCart();
  const { settings } = useStore();

  useEffect(() => {
    if (drawerOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [drawerOpen]);

  if (!drawerOpen) return null;

  const freeThreshold = settings?.shippingConfig?.freeShippingThreshold ?? 1999;
  const remaining = Math.max(0, freeThreshold - subtotal);
  const progress = Math.min(100, Math.round((subtotal / freeThreshold) * 100));

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <div className="fixed inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} />

      <aside className="relative z-10 w-full max-w-md bg-[#FAF9F6] h-full flex flex-col border-l border-black/20 shadow-2xl">
        {/* Header */}
        <div className="p-5 border-b border-black/15 flex items-center justify-between bg-[#111111] text-white">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-white" />
            <span className="font-mono text-xs uppercase tracking-widest font-semibold">
              Your Bag ({items.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </div>
          <button
            onClick={() => setDrawerOpen(false)}
            className="p-1 text-white/80 hover:text-white transition-colors"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        <div className="px-5 py-3 bg-white border-b border-black/10">
          <p className="text-[11px] font-mono uppercase tracking-wider mb-1.5">
            {remaining === 0
              ? 'UNLOCKED: FREE EXPRESS SHIPPING ACROSS INDIA'
              : `ADD ${formatINR(remaining)} MORE FOR FREE EXPRESS SHIPPING`}
          </p>
          <div className="w-full h-1.5 bg-neutral-200 overflow-hidden">
            <div
              className="h-full bg-[#111111] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-12 h-12 text-black/20 mb-3" />
              <p className="font-display font-bold text-lg uppercase mb-1">Your bag is empty</p>
              <p className="text-xs font-mono text-black/60 mb-6">
                Explore Drop 04 heavyweight tees, hoodies &amp; cargos.
              </p>
              <Link
                to="/shop"
                onClick={() => setDrawerOpen(false)}
                className="bg-[#111111] text-white px-6 py-3 text-xs font-mono uppercase tracking-widest hover:bg-black/85"
              >
                Shop All Drops
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex gap-3.5 bg-white p-3 border border-black/10"
              >
                <Link
                  to={`/product/${item.slug}`}
                  onClick={() => setDrawerOpen(false)}
                  className="w-20 h-24 bg-neutral-100 shrink-0 overflow-hidden"
                >
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="text-xs font-bold uppercase leading-snug line-clamp-2 hover:underline"
                      >
                        {item.name}
                      </Link>
                      <button
                        onClick={() => removeItem(item.productId, item.size, item.color)}
                        className="text-black/40 hover:text-[#991B1B]"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] font-mono text-black/60 mt-1">
                      SIZE: {item.size} • {item.color}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center border border-black/25">
                      <button
                        onClick={() =>
                          updateQuantity(item.productId, item.size, item.color, item.quantity - 1)
                        }
                        className="p-1.5 hover:bg-[#111111] hover:text-white transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-mono font-semibold">{item.quantity}</span>
                      <button
                        onClick={() =>
                          updateQuantity(item.productId, item.size, item.color, item.quantity + 1)
                        }
                        className="p-1.5 hover:bg-[#111111] hover:text-white transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-xs font-mono font-bold">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 bg-white border-t border-black/15 space-y-3">
            <div className="flex items-center justify-between text-sm font-mono">
              <span className="text-black/70 uppercase">Subtotal</span>
              <span className="font-bold text-base">{formatINR(subtotal)}</span>
            </div>
            <p className="text-[10px] font-mono text-black/60 uppercase">
              Cash on Delivery Not Available • No Returns – Only Exchange
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                to="/cart"
                onClick={() => setDrawerOpen(false)}
                className="border border-black py-3 text-center text-xs font-mono font-semibold uppercase tracking-wider hover:bg-black/5"
              >
                View Bag
              </Link>
              <Link
                to="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="bg-[#111111] text-white py-3 text-center text-xs font-mono font-semibold uppercase tracking-wider hover:bg-black/85 flex items-center justify-center gap-1.5"
              >
                Checkout <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
