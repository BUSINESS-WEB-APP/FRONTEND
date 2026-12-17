import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';
import { trackAddToCart } from '../utils/analytics';

const CartContext = createContext(null);

export function mergeCartLists(baseList = [], extraList = []) {
  const result = (baseList || []).map((i) => ({ ...i }));
  for (const raw of extraList || []) {
    if (!raw || !raw.productId || !raw.size || !raw.color) continue;
    const idx = result.findIndex(
      (x) =>
        String(x.productId) === String(raw.productId) &&
        x.size === raw.size &&
        String(x.color).toLowerCase() === String(raw.color).toLowerCase()
    );
    const maxStock = Number(raw.maxStock) || 99;
    if (idx > -1) {
      result[idx] = {
        ...result[idx],
        quantity: Math.min(maxStock, (Number(result[idx].quantity) || 1) + (Number(raw.quantity) || 1)),
        maxStock,
        price: Number(raw.price) || result[idx].price,
      };
    } else {
      result.push({
        ...raw,
        quantity: Math.min(maxStock, Math.max(1, Number(raw.quantity) || 1)),
        maxStock,
      });
    }
  }
  return result;
}

export const CartProvider = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [coupon, setCoupon] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('redvein_coupon') || 'null');
    } catch {
      return null;
    }
  });

  const hydratedUserIdRef = useRef(null);

  const persistRemoteCart = useCallback(async (nextItems) => {
    if (!localStorage.getItem('redvein_token')) return;
    try {
      await api.put('/auth/cart', { items: nextItems });
    } catch {
      // Ignore network hiccups cleanly
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      hydratedUserIdRef.current = null;
      setItems([]);
      setDrawerOpen(false);
      localStorage.removeItem('redvein_cart');
      return;
    }
    if (hydratedUserIdRef.current !== user._id) {
      hydratedUserIdRef.current = user._id;
      const serverCart = Array.isArray(user.cart) ? user.cart : [];
      setItems(serverCart);
      localStorage.setItem('redvein_cart', JSON.stringify(serverCart));
    }
  }, [user, authLoading]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('redvein_cart', JSON.stringify(items));
    }
  }, [items, user]);

  useEffect(() => {
    if (coupon) localStorage.setItem('redvein_coupon', JSON.stringify(coupon));
    else localStorage.removeItem('redvein_coupon');
  }, [coupon]);

  const replaceAndSyncCart = useCallback(
    async (nextItems, { openDrawer = false } = {}) => {
      hydratedUserIdRef.current = user?._id || hydratedUserIdRef.current;
      setItems(nextItems);
      localStorage.setItem('redvein_cart', JSON.stringify(nextItems));
      if (openDrawer) setDrawerOpen(true);
      await persistRemoteCart(nextItems);
      return nextItems;
    },
    [user, persistRemoteCart]
  );

  const addCartItemDirect = useCallback(
    async (cartItem, { openDrawer = true, baseCart = null } = {}) => {
      const source = Array.isArray(baseCart) ? baseCart : items;
      const next = mergeCartLists(source, [cartItem]);
      return replaceAndSyncCart(next, { openDrawer });
    },
    [items, replaceAndSyncCart]
  );

  const addToCart = useCallback(
    (product, variant, quantity = 1) => {
      const unitPrice =
        variant.priceOverride && variant.priceOverride > 0
          ? variant.priceOverride
          : product.discountPrice && product.discountPrice > 0
          ? product.discountPrice
          : product.price;

      const cartItem = {
        productId: product._id,
        name: product.name,
        slug: product.slug,
        image: product.images?.[0]?.url || '',
        size: variant.size,
        color: variant.color,
        sku: variant.sku,
        price: unitPrice,
        mrp: product.price,
        quantity: Math.min(variant.stock, quantity),
        maxStock: variant.stock,
      };

      setItems((prev) => {
        const next = mergeCartLists(prev, [cartItem]);
        persistRemoteCart(next);
        return next;
      });
      trackAddToCart(product, variant, cartItem.quantity, unitPrice);
      setDrawerOpen(true);
    },
    [persistRemoteCart]
  );

  const removeItem = useCallback(
    (productId, size, color) => {
      setItems((prev) => {
        const next = prev.filter(
          (i) => !(String(i.productId) === String(productId) && i.size === size && i.color === color)
        );
        persistRemoteCart(next);
        return next;
      });
    },
    [persistRemoteCart]
  );

  const updateQuantity = useCallback(
    (productId, size, color, qty) => {
      if (qty <= 0) {
        removeItem(productId, size, color);
        return;
      }
      setItems((prev) => {
        const next = prev.map((i) =>
          String(i.productId) === String(productId) && i.size === size && i.color === color
            ? { ...i, quantity: Math.min(i.maxStock || 99, qty) }
            : i
        );
        persistRemoteCart(next);
        return next;
      });
    },
    [removeItem, persistRemoteCart]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setCoupon(null);
    localStorage.removeItem('redvein_cart');
    persistRemoteCart([]);
  }, [persistRemoteCart]);

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );
  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      drawerOpen,
      setDrawerOpen,
      coupon,
      setCoupon,
      addToCart,
      addCartItemDirect,
      replaceAndSyncCart,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      itemCount,
      subtotal,
      drawerOpen,
      coupon,
      addToCart,
      addCartItemDirect,
      replaceAndSyncCart,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => useContext(CartContext);
