import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('rawform_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [coupon, setCoupon] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('rawform_coupon') || 'null');
    } catch {
      return null;
    }
  });

  useEffect(() => {
    localStorage.setItem('rawform_cart', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (coupon) localStorage.setItem('rawform_coupon', JSON.stringify(coupon));
    else localStorage.removeItem('rawform_coupon');
  }, [coupon]);

  const addToCart = useCallback((product, variant, quantity = 1) => {
    const unitPrice =
      variant.priceOverride && variant.priceOverride > 0
        ? variant.priceOverride
        : product.discountPrice && product.discountPrice > 0
        ? product.discountPrice
        : product.price;

    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product._id && i.size === variant.size && i.color === variant.color
      );
      if (idx > -1) {
        const copy = [...prev];
        const nextQty = Math.min(variant.stock, copy[idx].quantity + quantity);
        copy[idx] = { ...copy[idx], quantity: nextQty, maxStock: variant.stock, price: unitPrice };
        return copy;
      }
      return [
        ...prev,
        {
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
        },
      ];
    });
    setDrawerOpen(true);
  }, []);

  const removeItem = useCallback((productId, size, color) => {
    setItems((prev) =>
      prev.filter((i) => !(i.productId === productId && i.size === size && i.color === color))
    );
  }, []);

  const updateQuantity = useCallback(
    (productId, size, color, qty) => {
      if (qty <= 0) {
        removeItem(productId, size, color);
        return;
      }
      setItems((prev) =>
        prev.map((i) =>
          i.productId === productId && i.size === size && i.color === color
            ? { ...i, quantity: Math.min(i.maxStock || 99, qty) }
            : i
        )
      );
    },
    [removeItem]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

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
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [items, itemCount, subtotal, drawerOpen, coupon, addToCart, updateQuantity, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => useContext(CartContext);
