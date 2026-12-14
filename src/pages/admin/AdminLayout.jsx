import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { cachedGet, setPageSEO } from '../../api/client';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  FolderTree,
  Image as ImageIcon,
  Ticket,
  Percent,
  Boxes,
  LayoutTemplate,
  MessageSquareQuote,
  Mail,
  BarChart3,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Bell,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  Bot,
  Eye,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';
import { prefetchAdminRouteForPath, prefetchAdminRoutes } from '../../utils/prefetch';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/banners', label: 'Banners', icon: ImageIcon },
  { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { to: '/admin/offers', label: 'Offers', icon: Percent },
  { to: '/admin/homepage', label: 'Homepage CMS', icon: LayoutTemplate },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Mail },
  { to: '/admin/chatbot', label: 'Chatbot', icon: Bot },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings & Profile', icon: Settings },
];

function SidebarBrandLogo() {
  return (
    <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
      <rect width="40" height="40" fill="#171717" />
      <path
        d="M10 11h12c4.5 0 7 2.5 7 6.2 0 2.8-1.5 5-4.3 5.9L30 30h-5.6l-4.5-6h-4.4v6H10V11zm5.5 4.8v4h6.3c1.6 0 2.5-.8 2.5-2s-.9-2-2.5-2h-6.3z"
        fill="#F5F5F0"
      />
    </svg>
  );
}

function SidebarNav({ compact = false, isMobileDrawer = false, user, logout, onCloseMobile }) {
  return (
    <div className="flex flex-col h-full overflow-hidden bg-white text-[#333333] border-r border-black/10">
      {/* Aligned Brand Header matching Topbar h-14 */}
      <div
        className={`h-14 border-b border-black/10 flex items-center shrink-0 ${
          compact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <Link
          to="/admin"
          onClick={() => isMobileDrawer && onCloseMobile?.()}
          onMouseEnter={() => prefetchAdminRouteForPath('/admin')}
          onFocus={() => prefetchAdminRouteForPath('/admin')}
          className="flex items-center gap-2.5 min-w-0"
          title="RAWFORM Admin Console"
        >
          <SidebarBrandLogo />
          {!compact && (
            <div className="min-w-0">
              <span className="font-display font-extrabold text-sm tracking-tight uppercase text-[#171717] block leading-none truncate">
                RAWFORM®
              </span>
              <span className="text-[10px] font-medium text-[#777777] tracking-wider uppercase block">
                Admin Console
              </span>
            </div>
          )}
        </Link>

        {isMobileDrawer && (
          <button
            type="button"
            onClick={() => onCloseMobile?.()}
            className="text-[#777777] hover:text-[#171717] p-2 -mr-1 min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Viewport-Adaptive Navigation (Scrolls cleanly inside middle area on mobile/short screens) */}
      <nav
        aria-label="Admin Navigation"
        className={`flex-1 flex flex-col min-h-0 ${
          compact ? 'px-1.5 py-2' : 'px-3 py-2'
        }`}
      >
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col md:justify-evenly gap-0.5 pr-0.5">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={compact ? item.label : undefined}
              onMouseEnter={() => prefetchAdminRouteForPath(item.to)}
              onFocus={() => prefetchAdminRouteForPath(item.to)}
              onTouchStart={() => prefetchAdminRouteForPath(item.to)}
              onClick={() => isMobileDrawer && onCloseMobile?.()}
              className={({ isActive }) =>
                `shrink-0 py-2.5 md:py-0 md:flex-1 md:min-h-[32px] max-h-11 flex items-center rounded-none transition-colors ${
                  compact ? 'justify-center px-0' : 'gap-3 px-3.5'
                } text-[13px] font-medium ${
                  isActive
                    ? 'bg-[#171717] text-white font-semibold'
                    : 'text-[#333333] hover:bg-[#F5F5F0] hover:text-[#171717]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C6B69A]' : 'text-[#777777]'}`}
                  />
                  {!compact && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </div>

        {/* Bottom Storefront & Session Footer */}
        <div className="pt-2.5 mt-2 border-t border-black/10 shrink-0 space-y-2 bg-white">
          {!compact && (
            <div className="px-2.5 py-1.5 bg-[#F5F5F0]/80 border border-black/5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#171717] truncate">{user.name}</p>
                <p className="text-[10px] text-[#777777] truncate">{user.email}</p>
              </div>
              <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 bg-[#171717] text-[#C6B69A] shrink-0">
                Admin
              </span>
            </div>
          )}

          {compact ? (
            <div className="flex flex-col gap-1.5">
              <Link
                to="/"
                title="View Storefront"
                aria-label="View Storefront"
                className="flex items-center justify-center border border-black/15 bg-white py-2 text-[#171717] hover:bg-[#171717] hover:text-white transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={logout}
                title="Logout"
                aria-label="Logout"
                className="flex items-center justify-center border border-red-200 bg-red-50 py-2 text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <Link
                to="/"
                className="flex items-center justify-center gap-1.5 border border-black/15 bg-white py-2 px-2 text-xs font-semibold text-[#171717] hover:bg-[#171717] hover:text-white transition-colors"
              >
                Store <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex items-center justify-center gap-1.5 border border-red-200 bg-red-50 py-2 px-2 text-xs font-semibold text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}

const PREVIEW_ROUTE_MAP = {
  '/admin/products': '/shop',
  '/admin/categories': '/shop',
  '/admin/banners': '/',
  '/admin/offers': '/',
  '/admin/homepage': '/',
  '/admin/reviews': '/best-sellers',
  '/admin/enquiries': '/contact',
  '/admin/chatbot': '/',
  '/admin/settings': '/contact',
};

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Collapsible sidebar state for Tablet/Desktop (auto-compact on 768px–1023px tablets, expanded on >=1024px)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerWidth < 1024 : false
  );
  const [notifOpen, setNotifOpen] = useState(false);
  const [sitePreviewOpen, setSitePreviewOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifRef = useRef(null);

  const defaultPreviewPath = PREVIEW_ROUTE_MAP[location.pathname] || '/';

  useEffect(() => {
    setPageSEO('Admin Console | RAWFORM®', 'RAWFORM internal administration dashboard.', {
      noIndex: true,
    });
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      prefetchAdminRoutes();
      cachedGet('/admin/dashboard', { ttlMs: 30000 })
        .then((res) => setNotifications(res.notifications || []))
        .catch(() => {});
    }
  }, [user]);

  // Lock background scroll when mobile slide-out drawer is open and support Escape close
  useEffect(() => {
    if (!sidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [sidebarOpen]);

  // Close notification popover on outside click / Escape
  useEffect(() => {
    if (!notifOpen) return;
    const onPointerDown = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [notifOpen]);

  // Keep tablet/desktop default responsive when crossing 1024px breakpoint
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setSidebarCollapsed(true);
      } else if (window.innerWidth >= 1024) {
        setSidebarCollapsed(false);
      }
      if (window.innerWidth >= 768) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F0] text-[#171717] flex items-center justify-center text-xs uppercase tracking-widest">
        Loading Admin Console...
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#333333] flex">
      {/* Tablet & Desktop Collapsible Sidebar (>= 768px) */}
      <aside
        className={`hidden md:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        <SidebarNav compact={sidebarCollapsed} user={user} logout={logout} />
      </aside>

      {/* Mobile Hamburger Slide-Out Drawer (< 768px) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-[80] md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-[min(82vw,18rem)] h-full overflow-hidden shadow-2xl">
            <SidebarNav
              isMobileDrawer
              user={user}
              logout={logout}
              onCloseMobile={() => setSidebarOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-black/10 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden min-w-[40px] min-h-[40px] -ml-1 flex items-center justify-center text-[#171717] hover:bg-[#F5F5F0] transition-colors cursor-pointer"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Tablet/Desktop Collapse Toggle */}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden md:inline-flex min-w-[36px] min-h-[36px] items-center justify-center border border-black/10 text-[#333333] hover:text-[#171717] hover:bg-[#F5F5F0] transition-colors cursor-pointer"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            {/* Mobile Header Brand */}
            <Link to="/admin" className="md:hidden flex items-center gap-2 min-w-0">
              <SidebarBrandLogo />
              <span className="font-display font-extrabold text-xs tracking-tight uppercase text-[#171717] truncate">
                RAWFORM® Admin
              </span>
            </Link>

            <div className="hidden lg:block truncate">
              <span className="text-xs text-[#777777]">Signed in as </span>
              <strong className="text-xs text-[#171717] font-semibold">{user.name}</strong>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <Link
              to="/admin/products"
              className="hidden sm:inline-flex items-center gap-1.5 bg-[#171717] text-white px-3 py-2 text-xs font-semibold hover:bg-[#333333] transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#C6B69A]" /> Product
            </Link>

            {/* Admin Notifications Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative min-w-[40px] min-h-[40px] flex items-center justify-center border border-black/10 hover:bg-[#F5F5F0] transition-colors cursor-pointer"
                aria-label="Admin Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="w-4 h-4 text-[#171717]" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#171717] text-[#C6B69A] text-[10px] font-bold flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-full sm:mt-2 sm:w-80 bg-white border border-black/15 shadow-xl z-50">
                  <div className="p-3 border-b border-black/10 flex items-center justify-between bg-[#F5F5F0] text-[#171717]">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Store Alerts ({notifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Close alerts"
                      className="p-1 text-[#777777] hover:text-[#171717] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="divide-y divide-black/10 max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[#777777]">All systems caught up.</p>
                    ) : (
                      notifications.map((n) => (
                        <Link
                          key={n.id}
                          to={n.link}
                          onClick={() => setNotifOpen(false)}
                          className="block p-3.5 hover:bg-[#F5F5F0] transition-colors"
                        >
                          <p className="text-xs font-bold text-[#171717]">{n.title}</p>
                          <p className="text-[11px] text-[#777777] mt-0.5">{n.detail}</p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSitePreviewOpen(true)}
              aria-label="Preview Website"
              className="min-h-[40px] text-xs font-semibold text-[#171717] border border-black/15 bg-white px-2.5 sm:px-3 py-1.5 flex items-center gap-1.5 hover:bg-[#171717] hover:text-white transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Preview Site</span>
            </button>

            <Link
              to="/"
              aria-label="View Store"
              className="min-h-[40px] text-xs font-semibold text-[#171717] border border-black/15 px-2.5 sm:px-3 py-1.5 flex items-center gap-1.5 hover:bg-[#F5F5F0] transition-colors"
            >
              <span className="hidden sm:inline">View Store</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Suspense
            fallback={
              <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Loading section">
                <div className="space-y-2">
                  <div className="h-3 w-24 bg-black/10 rounded" />
                  <div className="h-8 w-64 bg-black/10 rounded" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="h-28 bg-white border border-black/10" />
                  <div className="h-28 bg-white border border-black/10" />
                  <div className="h-28 bg-white border border-black/10" />
                </div>
                <div className="h-64 bg-white border border-black/10" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>

      {sitePreviewOpen && (
        <WebsitePreviewModal
          open={sitePreviewOpen}
          onClose={() => setSitePreviewOpen(false)}
          title="Live Website Preview"
          subtitle="Browse how your published changes appear across Desktop, Tablet & Mobile"
          iframePath={defaultPreviewPath}
        />
      )}
    </div>
  );
}
