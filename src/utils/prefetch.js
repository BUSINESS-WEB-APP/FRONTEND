import { cachedGet } from '../api/client';

let corePreloaded = false;

export const routeLoaders = {
  catalog: () => import('../pages/CatalogPage'),
  product: () => import('../pages/ProductDetailPage'),
  cart: () => import('../pages/CartPage'),
  wishlist: () => import('../pages/WishlistPage'),
  checkout: () => import('../pages/CheckoutPage'),
  track: () => import('../pages/TrackOrderPage'),
  account: () => import('../pages/AccountPage'),
  info: () => import('../pages/InfoPages'),
};

export function prefetchCoreRoutes() {
  if (corePreloaded || typeof window === 'undefined') return;
  corePreloaded = true;

  const run = () => {
    routeLoaders.catalog().catch(() => {});
    routeLoaders.product().catch(() => {});
    routeLoaders.cart().catch(() => {});
    routeLoaders.account().catch(() => {});
    routeLoaders.track().catch(() => {});
    routeLoaders.info().catch(() => {});
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    setTimeout(run, 1200);
  }
}

export function prefetchRouteForPath(path = '') {
  if (path.startsWith('/shop') || path.startsWith('/new-arrivals') || path.startsWith('/best-sellers') || path.startsWith('/category/')) {
    routeLoaders.catalog().catch(() => {});
  } else if (path.startsWith('/product/')) {
    routeLoaders.product().catch(() => {});
  } else if (path.startsWith('/cart')) {
    routeLoaders.cart().catch(() => {});
  } else if (path.startsWith('/wishlist')) {
    routeLoaders.wishlist().catch(() => {});
  } else if (path.startsWith('/checkout')) {
    routeLoaders.checkout().catch(() => {});
  } else if (path.startsWith('/track-order')) {
    routeLoaders.track().catch(() => {});
  } else if (path.startsWith('/account') || path.startsWith('/login') || path.startsWith('/register')) {
    routeLoaders.account().catch(() => {});
  } else if (
    path.startsWith('/about') ||
    path.startsWith('/contact') ||
    path.startsWith('/privacy') ||
    path.startsWith('/terms') ||
    path.startsWith('/return') ||
    path.startsWith('/exchange')
  ) {
    routeLoaders.info().catch(() => {});
  }
}

export function prefetchProduct(slug) {
  if (!slug) return;
  routeLoaders.product().catch(() => {});
  cachedGet(`/products/${encodeURIComponent(slug)}`, { ttlMs: 45000 }).catch(() => {});
}

export function prefetchCatalog(queryString = 'sort=newest&page=1&limit=12') {
  routeLoaders.catalog().catch(() => {});
  cachedGet(`/products?${queryString}`, { ttlMs: 30000 }).catch(() => {});
}
