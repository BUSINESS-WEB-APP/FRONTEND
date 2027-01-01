import { cachedGet } from '../api/client';

let corePreloaded = false;
let adminPreloaded = false;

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

export const adminRouteLoaders = {
  '/admin': () => import('../pages/admin/AdminDashboardPage'),
  '/admin/products': () => import('../pages/admin/AdminProductsPage'),
  '/admin/orders': () => import('../pages/admin/AdminOrdersPage'),
  '/admin/exchanges': () => import('../pages/admin/AdminOrdersPage'),
  '/admin/customers': () => import('../pages/admin/AdminCustomersPage'),
  '/admin/categories': () => import('../pages/admin/AdminCategoriesPage'),
  '/admin/inventory': () => import('../pages/admin/AdminInventoryPage'),
  '/admin/banners': () => import('../pages/admin/AdminBannersPage'),
  '/admin/coupons': () => import('../pages/admin/AdminCouponsPage'),
  '/admin/offers': () => import('../pages/admin/AdminOffersPage'),
  '/admin/homepage': () => import('../pages/admin/AdminHomepagePage'),
  '/admin/reviews': () => import('../pages/admin/AdminReviewsPage'),
  '/admin/enquiries': () => import('../pages/admin/AdminEnquiriesPage'),
  '/admin/chatbot': () => import('../pages/admin/AdminChatbotPage'),
  '/admin/reports': () => import('../pages/admin/AdminReportsPage'),
  '/admin/settings': () => import('../pages/admin/AdminSettingsPage'),
};

const ADMIN_API_WARMERS = {
  '/admin': ['/admin/dashboard'],
  '/admin/products': ['/products?includeInactive=true&limit=500&search=', '/categories?all=true'],
  '/admin/orders': ['/orders?status=all&search=&page=1&limit=25'],
  '/admin/exchanges': ['/orders?status=exchange_requested&search=&page=1&limit=25'],
  '/admin/customers': ['/admin/customers?search='],
  '/admin/categories': ['/categories?all=true'],
  '/admin/inventory': ['/products?includeInactive=true&limit=500&search='],
  '/admin/banners': ['/banners?all=true'],
  '/admin/coupons': ['/coupons'],
  '/admin/offers': ['/offers?all=true'],
  '/admin/reviews': ['/reviews'],
  '/admin/enquiries': ['/enquiries'],
  '/admin/reports': ['/admin/reports'],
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

export function prefetchAdminRoutes() {
  if (adminPreloaded || typeof window === 'undefined') return;
  adminPreloaded = true;

  const run = () => {
    Object.values(adminRouteLoaders).forEach((load) => {
      load().catch(() => {});
    });
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 1200 });
  } else {
    setTimeout(run, 300);
  }
}

export function prefetchAdminRouteForPath(path = '') {
  const loader = adminRouteLoaders[path];
  if (loader) {
    loader().catch(() => {});
  }
  const endpoints = ADMIN_API_WARMERS[path];
  if (endpoints) {
    endpoints.forEach((url) => {
      cachedGet(url, { ttlMs: 30000 }).catch(() => {});
    });
  }
}

export function prefetchRouteForPath(path = '') {
  if (path.startsWith('/admin')) {
    prefetchAdminRouteForPath(path);
    return;
  }
  if (
    path.startsWith('/shop') ||
    path.startsWith('/men') ||
    path.startsWith('/women') ||
    path.startsWith('/unisex') ||
    path.startsWith('/new-arrivals') ||
    path.startsWith('/best-sellers') ||
    path.startsWith('/category/')
  ) {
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
  cachedGet('/products/filters', { ttlMs: 30000 }).catch(() => {});
}
