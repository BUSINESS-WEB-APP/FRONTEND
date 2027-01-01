import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Outlet, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { StoreProvider } from './context/StoreContext';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import ChatWidget from './components/ChatWidget';
import ScrollToTop from './components/ScrollToTop';
import BackNavigation from './components/BackNavigation';
import AnalyticsTracker from './components/AnalyticsTracker';

import HomePage from './pages/HomePage';

const CatalogPage = lazy(() => import('./pages/CatalogPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const OrderConfirmationPage = lazy(() => import('./pages/OrderConfirmationPage'));
const TrackOrderPage = lazy(() => import('./pages/TrackOrderPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));
const AboutPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.ContactPage })));
const PolicyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PolicyPage })));

const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'));
const AdminInventoryPage = lazy(() => import('./pages/admin/AdminInventoryPage'));
const AdminBannersPage = lazy(() => import('./pages/admin/AdminBannersPage'));
const AdminCouponsPage = lazy(() => import('./pages/admin/AdminCouponsPage'));
const AdminOffersPage = lazy(() => import('./pages/admin/AdminOffersPage'));
const AdminHomepagePage = lazy(() => import('./pages/admin/AdminHomepagePage'));
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage'));
const AdminEnquiriesPage = lazy(() => import('./pages/admin/AdminEnquiriesPage'));
const AdminChatbotPage = lazy(() => import('./pages/admin/AdminChatbotPage'));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

function PageLoader() {
  return (
    <div className="min-h-[55vh] flex items-center justify-center font-mono text-xs uppercase tracking-widest text-black/60">
      Loading...
    </div>
  );
}

function StorefrontLayout() {
  return (
    <div className="min-h-screen flex flex-col w-full">
      <Navbar />
      <CartDrawer />
      <main className="flex-1 w-full min-w-0">
        <BackNavigation
          excludePaths={['/']}
          className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 -mb-2 sm:-mb-3"
        />
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AnalyticsTracker />
      <ToastProvider>
        <AuthProvider>
          <StoreProvider>
            <CartProvider>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* Customer Storefront Routes */}
                  <Route element={<StorefrontLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/shop" element={<CatalogPage mode="all" />} />
                    <Route path="/men" element={<CatalogPage mode="men" />} />
                    <Route path="/men/:slug" element={<CatalogPage mode="men" />} />
                    <Route path="/women" element={<CatalogPage mode="women" />} />
                    <Route path="/women/:slug" element={<CatalogPage mode="women" />} />
                    <Route path="/unisex" element={<CatalogPage mode="unisex" />} />
                    <Route path="/unisex/:slug" element={<CatalogPage mode="unisex" />} />
                    <Route path="/new-arrivals" element={<CatalogPage mode="new" />} />
                    <Route path="/best-sellers" element={<CatalogPage mode="bestsellers" />} />
                    <Route path="/category/:slug" element={<CatalogPage mode="category" />} />
                    <Route path="/product/:slug" element={<ProductDetailPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/wishlist" element={<WishlistPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
                    <Route path="/track-order" element={<TrackOrderPage />} />
                    <Route path="/account" element={<AccountPage />} />
                    <Route path="/login" element={<AccountPage defaultAuthMode="login" />} />
                    <Route path="/register" element={<AccountPage defaultAuthMode="register" />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
                    <Route path="/terms-conditions" element={<PolicyPage type="terms" />} />
                    <Route path="/return-refund-policy" element={<PolicyPage type="returns" />} />
                    <Route path="/exchange-policy" element={<PolicyPage type="returns" />} />
                  </Route>

                  {/* Admin Panel Routes */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminDashboardPage />} />
                    <Route path="products" element={<AdminProductsPage />} />
                    <Route path="orders" element={<AdminOrdersPage />} />
                    <Route path="exchanges" element={<Navigate to="/admin/orders?status=exchange_requested" replace />} />
                    <Route path="customers" element={<AdminCustomersPage />} />
                    <Route path="categories" element={<AdminCategoriesPage />} />
                    <Route path="inventory" element={<AdminInventoryPage />} />
                    <Route path="banners" element={<AdminBannersPage />} />
                    <Route path="coupons" element={<AdminCouponsPage />} />
                    <Route path="offers" element={<AdminOffersPage />} />
                    <Route path="homepage" element={<AdminHomepagePage />} />
                    <Route path="reviews" element={<AdminReviewsPage />} />
                    <Route path="enquiries" element={<AdminEnquiriesPage />} />
                    <Route path="chatbot" element={<AdminChatbotPage />} />
                    <Route path="reports" element={<AdminReportsPage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </CartProvider>
          </StoreProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
