import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { cachedGet, setPageSEO } from '../../api/client';
import BrandLogo, { BrandWordmark } from '../../components/BrandLogo';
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
  PanelLeftClose,
  PanelLeftOpen,
  Bot,
  Eye,
  Check,
  CheckCheck,
  Megaphone,
  Store,
  ChevronDown,
  FileSpreadsheet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';
import BackNavigation from '../../components/BackNavigation';
import { prefetchAdminRouteForPath, prefetchAdminRoutes } from '../../utils/prefetch';
import {
  ADMIN_ALERTS_EVENT,
  ADMIN_ALERTS_REFRESH_EVENT,
  getReadAlertMap,
  isAlertRead,
  markAlertAsRead,
  markAllAlertsAsRead,
} from '../../utils/adminAlerts';

const GOOGLE_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1Qdkm6oUBogbfyH2eaXWGmtcIr0TFTKdWIi3kCCwXHQ0/edit?gid=1106791542';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  {
    id: 'marketing',
    label: 'Marketing',
    icon: Megaphone,
    children: [
      { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
      { to: '/admin/offers', label: 'Offers', icon: Percent },
    ],
  },
  {
    id: 'storefront',
    label: 'Storefront',
    icon: Store,
    children: [
      { to: '/admin/homepage', label: 'Homepage CMS', icon: LayoutTemplate },
      { to: '/admin/banners', label: 'Banners', icon: ImageIcon },
    ],
  },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Mail },
  { to: '/admin/chatbot', label: 'Chatbot', icon: Bot },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { href: GOOGLE_SHEET_URL, label: 'Google Sheets', icon: FileSpreadsheet },
  { to: '/admin/settings', label: 'Settings & Profile', icon: Settings },
];

function isChildPathActive(pathname, targetPath) {
  return pathname === targetPath || pathname.startsWith(`${targetPath}/`);
}

function SidebarBrandLogo() {
  return <BrandLogo variant="light" className="w-7 h-7" alt="REDVEIN" />;
}

function SidebarNav({ compact = false, isMobileDrawer = false, user, logout, onCloseMobile }) {
  const { pathname } = useLocation();
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [openGroups, setOpenGroups] = useState(() => ({
    marketing: ['/admin/coupons', '/admin/offers'].some((p) => isChildPathActive(pathname, p)),
    storefront: ['/admin/homepage', '/admin/banners'].some((p) => isChildPathActive(pathname, p)),
  }));

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    const activeGroup = NAV_ITEMS.find((item) =>
      item.children?.some((child) => isChildPathActive(pathname, child.to))
    );
    if (activeGroup && !openGroups[activeGroup.id]) {
      setOpenGroups((prev) => ({ ...prev, [activeGroup.id]: true }));
    }
  }

  const toggleGroup = (groupId) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#0E0E0E] text-white/80 border-r border-white/10">
      {/* Aligned Brand Header matching Topbar h-14 */}
      <div
        className={`h-14 border-b border-white/10 flex items-center shrink-0 ${
          compact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <Link
          to="/admin"
          onClick={() => isMobileDrawer && onCloseMobile?.()}
          onMouseEnter={() => prefetchAdminRouteForPath('/admin')}
          onFocus={() => prefetchAdminRouteForPath('/admin')}
          className="flex items-center gap-2.5 min-w-0"
          title="REDVEIN Admin Console"
        >
          <SidebarBrandLogo />
          {!compact && (
            <div className="min-w-0">
              <BrandWordmark
                name="REDVEIN"
                variant="light"
                className="text-xs tracking-[0.18em] block"
              />
              <span className="text-[10px] font-medium text-white/55 tracking-wider uppercase block mt-0.5">
                Admin Console
              </span>
            </div>
          )}
        </Link>

        {isMobileDrawer && (
          <button
            type="button"
            onClick={() => onCloseMobile?.()}
            className="text-white/70 hover:text-white p-2 -mr-1 min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Viewport-Adaptive Navigation (fits all items cleanly without desktop scrollbar) */}
      <nav
        aria-label="Admin Navigation"
        className={`flex-1 flex flex-col min-h-0 ${
          compact ? 'px-1.5 py-2' : 'px-3 py-2'
        }`}
      >
        <div className="flex-1 min-h-0 overflow-y-auto md:overflow-visible overscroll-contain flex flex-col md:justify-evenly gap-0.5 pr-0.5">
          {NAV_ITEMS.map((item) => {
            if (item.href) {
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={compact ? `${item.label} (Opens in new tab)` : undefined}
                  onClick={() => isMobileDrawer && onCloseMobile?.()}
                  className={`group shrink-0 py-2 md:py-0 md:flex-1 md:min-h-[28px] md:max-h-9 flex items-center rounded-none transition-colors ${
                    compact ? 'justify-center px-0' : 'justify-between gap-2 px-3.5'
                  } text-[13px] font-medium text-white/75 hover:bg-white/10 hover:text-white`}
                >
                  <span className={`flex items-center min-w-0 ${compact ? 'justify-center' : 'gap-3'}`}>
                    <item.icon className="w-4 h-4 shrink-0 text-white/55 group-hover:text-white" />
                    {!compact && <span className="truncate">{item.label}</span>}
                  </span>
                  {!compact && (
                    <ExternalLink className="w-3 h-3 shrink-0 text-white/40 group-hover:text-[#E04B56]" />
                  )}
                </a>
              );
            }

            if (item.children) {
              const isOpen = Boolean(openGroups[item.id]);
              const hasActiveChild = item.children.some((child) =>
                isChildPathActive(pathname, child.to)
              );

              return (
                <div key={item.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.id)}
                    onMouseEnter={() =>
                      item.children.forEach((child) => prefetchAdminRouteForPath(child.to))
                    }
                    title={compact ? item.label : undefined}
                    aria-expanded={isOpen}
                    aria-controls={`admin-nav-group-${item.id}`}
                    className={`group w-full py-2 md:py-1.5 md:min-h-[30px] flex items-center rounded-none transition-colors cursor-pointer ${
                      compact ? 'justify-center px-0' : 'justify-between gap-2 px-3.5'
                    } text-[13px] font-medium ${
                      hasActiveChild
                        ? 'text-white bg-white/[0.06] font-semibold'
                        : isOpen
                        ? 'text-white bg-white/[0.04]'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className={`flex items-center min-w-0 ${compact ? 'justify-center' : 'gap-3'}`}>
                      <item.icon
                        className={`w-4 h-4 shrink-0 ${
                          hasActiveChild
                            ? 'text-[#E04B56]'
                            : isOpen
                            ? 'text-white'
                            : 'text-white/55 group-hover:text-white'
                        }`}
                      />
                      {!compact && <span className="truncate">{item.label}</span>}
                    </span>
                    {!compact && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 shrink-0 text-white/55 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-white' : 'group-hover:text-white'
                        }`}
                      />
                    )}
                  </button>

                  {isOpen && (
                    <div
                      id={`admin-nav-group-${item.id}`}
                      className={
                        compact
                          ? 'mt-0.5 space-y-0.5'
                          : 'mt-0.5 ml-5 pl-2.5 border-l border-white/15 space-y-0.5'
                      }
                    >
                      {item.children.map((child) => (
                        <NavLink
                          key={child.to}
                          to={child.to}
                          title={compact ? child.label : undefined}
                          onMouseEnter={() => prefetchAdminRouteForPath(child.to)}
                          onFocus={() => prefetchAdminRouteForPath(child.to)}
                          onTouchStart={() => prefetchAdminRouteForPath(child.to)}
                          onClick={() => isMobileDrawer && onCloseMobile?.()}
                          className={({ isActive }) =>
                            `group py-1.5 min-h-[28px] flex items-center rounded-none transition-colors ${
                              compact ? 'justify-center px-0' : 'gap-2.5 px-3'
                            } text-[12.5px] font-medium ${
                              isActive
                                ? 'bg-[#8B0E18] text-white font-semibold'
                                : 'text-white/70 hover:bg-white/10 hover:text-white'
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              <child.icon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isActive ? 'text-white' : 'text-white/50 group-hover:text-white'
                                }`}
                              />
                              {!compact && <span className="truncate">{child.label}</span>}
                            </>
                          )}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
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
                  `group shrink-0 py-2 md:py-0 md:flex-1 md:min-h-[28px] md:max-h-9 flex items-center rounded-none transition-colors ${
                    compact ? 'justify-center px-0' : 'gap-3 px-3.5'
                  } text-[13px] font-medium ${
                    isActive
                      ? 'bg-[#8B0E18] text-white font-semibold'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-white/55 group-hover:text-white'
                      }`}
                    />
                    {!compact && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Bottom Storefront & Session Footer */}
        <div className="pt-2.5 mt-2 border-t border-white/10 shrink-0 space-y-2 bg-[#0E0E0E]">
          {!compact && (
            <div className="px-2.5 py-1.5 bg-white/5 border border-white/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-white truncate">{user.name}</p>
                <p className="text-[10px] text-white/55 truncate">{user.email}</p>
              </div>
              <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 bg-[#8B0E18] text-[#FAFAFA] shrink-0">
                Admin
              </span>
            </div>
          )}

          {compact ? (
            <button
              type="button"
              onClick={logout}
              title="Logout"
              aria-label="Logout"
              className="w-full flex items-center justify-center border border-[#8B0E18]/70 bg-[#8B0E18]/20 py-2 text-[#FCA5A5] hover:bg-[#8B0E18] hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center justify-center gap-1.5 border border-[#8B0E18]/70 bg-[#8B0E18]/20 py-2 px-2 text-xs font-semibold text-[#FCA5A5] hover:bg-[#8B0E18] hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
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
  const [readMap, setReadMap] = useState(() => getReadAlertMap());
  const notifRef = useRef(null);

  const defaultPreviewPath = PREVIEW_ROUTE_MAP[location.pathname] || '/';
  const unreadCount = notifications.filter((n) => !isAlertRead(n, readMap)).length;

  useEffect(() => {
    const syncRead = () => setReadMap(getReadAlertMap());
    window.addEventListener(ADMIN_ALERTS_EVENT, syncRead);
    window.addEventListener('storage', syncRead);
    return () => {
      window.removeEventListener(ADMIN_ALERTS_EVENT, syncRead);
      window.removeEventListener('storage', syncRead);
    };
  }, []);

  useEffect(() => {
    setPageSEO('Admin Console | REDVEIN', 'REDVEIN internal administration dashboard.', {
      noIndex: true,
    });
  }, []);

  useEffect(() => {
    if (user?.role !== 'admin') return undefined;
    prefetchAdminRoutes();
    let active = true;
    const fetchAlerts = (force = false) => {
      cachedGet('/admin/dashboard', { ttlMs: 15000, force })
        .then((res) => {
          if (active) setNotifications(res.notifications || []);
        })
        .catch(() => {});
    };
    const onRefresh = () => fetchAlerts(true);
    const onFocus = () => fetchAlerts(true);
    fetchAlerts(true);
    const interval = setInterval(() => fetchAlerts(true), 15000);
    window.addEventListener(ADMIN_ALERTS_REFRESH_EVENT, onRefresh);
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener(ADMIN_ALERTS_REFRESH_EVENT, onRefresh);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, location.pathname]);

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
      <div className="min-h-screen bg-[#FAFAFA] text-[#0E0E0E] flex items-center justify-center text-xs uppercase tracking-widest">
        Loading Admin Console...
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="admin-shell min-h-screen bg-[#FAFAFA] text-[#3A3A3A] flex">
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
              className="md:hidden min-w-[40px] min-h-[40px] -ml-1 flex items-center justify-center text-[#0E0E0E] hover:bg-[#FAFAFA] transition-colors cursor-pointer"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Tablet/Desktop Collapse Toggle */}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden md:inline-flex min-w-[36px] min-h-[36px] items-center justify-center border border-black/10 text-[#3A3A3A] hover:text-[#0E0E0E] hover:bg-[#FAFAFA] transition-colors cursor-pointer"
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
              <BrandWordmark name="REDVEIN" variant="dark" className="text-[11px] tracking-[0.16em]" />
            </Link>

            <div className="hidden lg:block truncate">
              <span className="text-xs text-[#52525B]">Signed in as </span>
              <strong className="text-xs text-[#0E0E0E] font-semibold">{user.name}</strong>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Admin Notifications Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  const nextOpen = !notifOpen;
                  setNotifOpen(nextOpen);
                  if (nextOpen) {
                    window.dispatchEvent(new Event(ADMIN_ALERTS_REFRESH_EVENT));
                  }
                }}
                className="relative min-w-[40px] min-h-[40px] flex items-center justify-center border border-black/10 hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                aria-label="Admin Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="w-4 h-4 text-[#0E0E0E]" />
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#8B0E18] text-[#FAFAFA] text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-full sm:mt-2 sm:w-80 bg-white border border-black/15 shadow-xl z-50">
                  <div className="p-3 border-b border-black/10 flex items-center justify-between gap-2 bg-[#FAFAFA] text-[#0E0E0E]">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Store Alerts ({unreadCount})
                    </span>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setReadMap(markAllAlertsAsRead(notifications))}
                          className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8B0E18] hover:text-[#0E0E0E] cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label="Close alerts"
                        className="p-1 text-[#52525B] hover:text-[#0E0E0E] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="divide-y divide-black/10 max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[#52525B]">All systems caught up.</p>
                    ) : (
                      notifications.map((n) => {
                        const isRead = isAlertRead(n, readMap);
                        return (
                          <div
                            key={n.id}
                            className={`p-3.5 transition-colors flex items-start justify-between gap-2.5 ${
                              isRead ? 'bg-white opacity-65' : 'bg-[#FAFAFA]/80 hover:bg-[#FAFAFA]'
                            }`}
                          >
                            <Link
                              to={n.link}
                              onClick={() => {
                                setReadMap(markAlertAsRead(n));
                                setNotifOpen(false);
                              }}
                              className="min-w-0 flex-1"
                            >
                              <div className="flex flex-wrap items-center gap-1.5">
                                {!isRead && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#8B0E18] shrink-0" />
                                )}
                                {n.type && (
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider shrink-0 ${
                                      n.type === 'exchange'
                                        ? 'bg-[#8B0E18] text-white'
                                        : 'bg-black/5 text-[#3A3A3A]'
                                    }`}
                                  >
                                    {n.type}
                                  </span>
                                )}
                                <p className="text-xs font-bold text-[#0E0E0E]">{n.title}</p>
                              </div>
                              <p className="text-[11px] text-[#52525B] mt-0.5">{n.detail}</p>
                            </Link>
                            {!isRead ? (
                              <button
                                type="button"
                                onClick={() => setReadMap(markAlertAsRead(n))}
                                title="Mark as read"
                                aria-label={`Mark ${n.title} as read`}
                                className="shrink-0 inline-flex items-center gap-1 border border-black/15 bg-white px-2 py-1 text-[10px] font-semibold text-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                              >
                                <Check className="w-3 h-3" /> Read
                              </button>
                            ) : (
                              <span className="shrink-0 text-[10px] font-medium text-[#52525B] px-1.5 py-0.5">
                                Read
                              </span>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSitePreviewOpen(true)}
              aria-label="Preview Website"
              className="min-h-[40px] text-xs font-semibold text-[#0E0E0E] border border-black/15 bg-white px-2.5 sm:px-3 py-1.5 flex items-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Preview Site</span>
            </button>

            <Link
              to="/"
              aria-label="View Store"
              className="min-h-[40px] text-xs font-semibold text-[#0E0E0E] border border-black/15 px-2.5 sm:px-3 py-1.5 flex items-center gap-1.5 hover:bg-[#FAFAFA] transition-colors"
            >
              <span className="hidden sm:inline">View Store</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <BackNavigation excludePaths={['/admin', '/admin/']} fallbackTo="/admin" className="mb-4" />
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
