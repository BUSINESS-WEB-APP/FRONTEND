export const GA_MEASUREMENT_ID = 'G-FDX4J03YQ4';

function safeGtag(...args) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  window.gtag(...args);
}

function mapCatalogProductItem(product, variant, quantity = 1, unitPrice) {
  if (!product) return null;
  const price =
    Number(unitPrice) ||
    Number(variant?.priceOverride) ||
    (product.discountPrice && product.discountPrice > 0
      ? Number(product.discountPrice)
      : Number(product.price)) ||
    0;
  return {
    item_id: String(variant?.sku || product.sku || product._id || product.slug || ''),
    item_name: product.name || '',
    item_brand: 'REDVEIN',
    item_category: product.category?.name || product.categoryName || '',
    item_variant: [variant?.color, variant?.size].filter(Boolean).join(' / ') || undefined,
    price,
    quantity: Number(quantity) || 1,
  };
}

function mapCartItem(item) {
  if (!item) return null;
  return {
    item_id: String(item.sku || item.productId || item._id || item.slug || ''),
    item_name: item.name || '',
    item_brand: 'REDVEIN',
    item_variant: [item.color, item.size].filter(Boolean).join(' / ') || undefined,
    price: Number(item.price) || 0,
    quantity: Number(item.quantity) || 1,
  };
}

export function trackPageView(path, title) {
  if (typeof window === 'undefined') return;
  if (String(path || '').startsWith('/admin')) return;
  safeGtag('event', 'page_view', {
    page_path: path || window.location.pathname + window.location.search,
    page_location: window.location.href,
    page_title: title || document.title,
  });
}

export function trackViewItem(product) {
  const item = mapCatalogProductItem(product);
  if (!item) return;
  safeGtag('event', 'view_item', {
    currency: 'INR',
    value: item.price,
    items: [item],
  });
}

export function trackAddToCart(product, variant, quantity = 1, unitPrice) {
  const item = mapCatalogProductItem(product, variant, quantity, unitPrice);
  if (!item) return;
  safeGtag('event', 'add_to_cart', {
    currency: 'INR',
    value: item.price * item.quantity,
    items: [item],
  });
}

export function trackBeginCheckout(cartItems = [], value, couponCode) {
  const mapped = (cartItems || []).map(mapCartItem).filter(Boolean);
  if (mapped.length === 0) return;
  const computed = mapped.reduce((sum, i) => sum + i.price * i.quantity, 0);
  safeGtag('event', 'begin_checkout', {
    currency: 'INR',
    value: Number(value) || computed,
    coupon: couponCode || undefined,
    items: mapped,
  });
}

export function trackPurchase(order) {
  if (!order || !order.orderNumber) return;
  const mapped = (order.items || []).map(mapCartItem).filter(Boolean);
  safeGtag('event', 'purchase', {
    transaction_id: order.orderNumber,
    currency: 'INR',
    value: Number(order.totalAmount) || 0,
    shipping: Number(order.shippingFee) || 0,
    coupon: order.couponCode || undefined,
    items: mapped,
  });
}
