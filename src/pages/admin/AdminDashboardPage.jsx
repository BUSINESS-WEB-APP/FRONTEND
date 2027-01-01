import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingCart,
  Users,
  Package,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  ArrowUpRight,
  Bell,
  Plus,
  BarChart3,
  Boxes,
  RefreshCw,
  Check,
  CheckCheck,
} from 'lucide-react';
import {
  cachedGet,
  formatINR,
  getCachedSnapshot,
  invalidateApiCache,
  resolveImageUrl,
  setPageSEO,
} from '../../api/client';
import {
  ADMIN_ALERTS_EVENT,
  ADMIN_ALERTS_REFRESH_EVENT,
  getReadAlertMap,
  isAlertRead,
  markAlertAsRead,
  markAllAlertsAsRead,
} from '../../utils/adminAlerts';

const DASHBOARD_URL = '/admin/dashboard';

export default function AdminDashboardPage() {
  const [data, setData] = useState(() => getCachedSnapshot(DASHBOARD_URL));
  const [loading, setLoading] = useState(() => !getCachedSnapshot(DASHBOARD_URL));
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [salesRange, setSalesRange] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
  const [activeBarKey, setActiveBarKey] = useState(null);
  const [activeCustKey, setActiveCustKey] = useState(null);
  const [readMap, setReadMap] = useState(() => getReadAlertMap());

  useEffect(() => {
    const syncRead = () => setReadMap(getReadAlertMap());
    window.addEventListener(ADMIN_ALERTS_EVENT, syncRead);
    window.addEventListener('storage', syncRead);
    return () => {
      window.removeEventListener(ADMIN_ALERTS_EVENT, syncRead);
      window.removeEventListener('storage', syncRead);
    };
  }, []);

  const loadDashboard = async (force = false) => {
    if (force) {
      setRefreshing(true);
      invalidateApiCache('/admin/dashboard');
    }
    setErrorMsg('');
    try {
      const resData = await cachedGet(DASHBOARD_URL, { ttlMs: 30000, force });
      setData(resData);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to load dashboard analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setPageSEO('Admin Dashboard | REDVEIN');
    loadDashboard(false);
    const onRefresh = () => loadDashboard(true);
    window.addEventListener(ADMIN_ALERTS_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(ADMIN_ALERTS_REFRESH_EVENT, onRefresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-5 sm:space-y-8 animate-pulse" aria-busy="true">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-3 w-32 bg-black/10 rounded" />
            <div className="h-8 w-64 bg-black/10 rounded" />
          </div>
          <div className="flex gap-2">
            <div className="h-10 w-28 bg-black/10" />
            <div className="h-10 w-28 bg-black/10" />
            <div className="h-10 w-24 bg-black/10" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-28 bg-white border border-black/10 p-5 space-y-3">
              <div className="h-3 w-24 bg-black/10 rounded" />
              <div className="h-7 w-28 bg-black/10 rounded" />
            </div>
          ))}
        </div>
        <div className="h-64 bg-white border border-black/10" />
      </div>
    );
  }

  if (errorMsg && !data) {
    return (
      <div className="bg-red-50 border border-red-200 p-6 flex flex-wrap items-center justify-between gap-4 text-xs text-red-900">
        <div>
          <p className="font-bold uppercase">Could not load dashboard metrics</p>
          <p className="mt-1 text-red-800">{errorMsg}</p>
        </div>
        <button
          type="button"
          onClick={() => loadDashboard(true)}
          className="inline-flex items-center gap-1.5 bg-[#0E0E0E] text-white px-4 py-2 font-semibold uppercase cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const series = data?.salesAnalytics?.[salesRange] || data?.revenueSeries || [];
  const maxRev = Math.max(1000, ...series.map((s) => Number(s.revenue) || 0));
  const periodRevenue = series.reduce((sum, s) => sum + (Number(s.revenue) || 0), 0);
  const periodOrders = series.reduce((sum, s) => sum + (Number(s.orders) || 0), 0);
  const activePoint =
    series.find((s) => s.key === activeBarKey) ||
    [...series].reverse().find((s) => Number(s.revenue) > 0) ||
    series[series.length - 1] ||
    null;

  const statusBreakdown = data?.statusBreakdown || [];
  const topCategories = data?.topCategories || [];
  const customerGrowth = data?.customerGrowth || [];
  const maxCust = Math.max(1, ...customerGrowth.map((c) => Number(c.customers) || 0));
  const activeCustPoint =
    customerGrowth.find((c) => c.key === activeCustKey) ||
    [...customerGrowth].reverse().find((c) => Number(c.customers) > 0) ||
    customerGrowth[customerGrowth.length - 1] ||
    null;
  const notifications = data?.notifications || [];
  const unreadAlerts = notifications.filter((n) => !isAlertRead(n, readMap)).length;

  const totalCategoryRev = Math.max(
    1,
    topCategories.reduce((sum, c) => sum + (Number(c.revenue) || 0), 0)
  );

  return (
    <div className="space-y-5 sm:space-y-8">
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 px-4 py-3 flex items-center justify-between gap-3 text-xs text-red-900">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            className="font-bold underline cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Header + Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">
            E-Commerce Overview
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E0E0E] mt-0.5">
            Dashboard &amp; Analytics
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="rounded-full inline-flex items-center justify-center gap-1.5 bg-white border border-black/15 text-[#0E0E0E] px-4 py-2 text-xs font-semibold hover:border-[#0E0E0E] hover:bg-[#FAFAFA] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>
          <Link
            to="/admin/products"
            className="rounded-full inline-flex items-center justify-center gap-1.5 bg-[#0E0E0E] text-white px-4 py-2 text-xs font-semibold hover:bg-[#3A3A3A] transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-[#E04B56] shrink-0" />
            <span>Add Product</span>
          </Link>
          <Link
            to="/admin/orders"
            className="rounded-full inline-flex items-center justify-center gap-1.5 bg-white border border-black/15 text-[#0E0E0E] px-4 py-2 text-xs font-semibold hover:border-[#0E0E0E] hover:bg-[#FAFAFA] transition-colors"
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
            <span>Manage Orders</span>
          </Link>
          <Link
            to="/admin/inventory"
            className="rounded-full inline-flex items-center justify-center gap-1.5 bg-white border border-black/15 text-[#0E0E0E] px-4 py-2 text-xs font-semibold hover:border-[#0E0E0E] hover:bg-[#FAFAFA] transition-colors"
          >
            <Boxes className="w-3.5 h-3.5 shrink-0" />
            <span>Stock</span>
          </Link>
          <Link
            to="/admin/reports"
            className="rounded-full inline-flex items-center justify-center gap-1.5 bg-white border border-black/15 text-[#0E0E0E] px-4 py-2 text-xs font-semibold hover:border-[#0E0E0E] hover:bg-[#FAFAFA] transition-colors"
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            <span>Reports</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid (8 Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Total Revenue',
            value: formatINR(kpis.totalSales),
            sub: `Avg Order: ${formatINR(kpis.avgOrderValue)}`,
            icon: IndianRupee,
            iconBg: 'bg-[#8B0E18] text-[#FAFAFA]',
          },
          {
            label: 'Total Orders',
            value: kpis.totalOrders || 0,
            sub: `${kpis.pendingOrders || 0} pending fulfillment`,
            icon: ShoppingCart,
            iconBg: 'bg-[#0E0E0E] text-white',
          },
          {
            label: 'Total Customers',
            value: kpis.totalCustomers || 0,
            sub: 'Registered accounts',
            icon: Users,
            iconBg: 'bg-[#FAFAFA] text-[#0E0E0E] border border-black/10',
          },
          {
            label: 'Total Products',
            value: kpis.totalProducts || 0,
            sub: `${kpis.lowStockCount || 0} low stock items`,
            icon: Package,
            iconBg: 'bg-[#FAFAFA] text-[#0E0E0E] border border-black/10',
          },
          {
            label: 'Pending Orders',
            value: kpis.pendingOrders || 0,
            sub: 'Awaiting dispatch / delivery',
            icon: Clock,
            iconBg: 'bg-[#8B0E18]/30 text-[#0E0E0E]',
          },
          {
            label: 'Completed Orders',
            value: kpis.completedOrders || 0,
            sub: 'Delivered & fulfilled',
            icon: CheckCircle2,
            iconBg: 'bg-emerald-50 text-emerald-700',
          },
          {
            label: 'Low Stock Alerts',
            value: kpis.lowStockCount || 0,
            sub: 'Products ≤ 15 units',
            icon: AlertTriangle,
            iconBg: 'bg-red-50 text-red-700',
          },
          {
            label: 'Average Order Value',
            value: formatINR(kpis.avgOrderValue),
            sub: 'Across non-cancelled orders',
            icon: TrendingUp,
            iconBg: 'bg-[#0E0E0E] text-white',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white border border-black/10 p-4 sm:p-5 flex items-start justify-between gap-3 hover:border-black/25 transition-colors min-w-0"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
                {card.label}
              </p>
              <p className="font-display text-xl sm:text-2xl xl:text-3xl font-extrabold text-[#0E0E0E] mt-1 tabular-nums break-words">
                {card.value}
              </p>
              <p className="text-[11px] text-[#52525B] mt-1 truncate">{card.sub}</p>
            </div>
            <div className={`w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center shrink-0 ${card.iconBg}`}>
              <card.icon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Revenue Analytics (Daily / Weekly / Monthly) + Notifications Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-8 bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0E0E0E] flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#0E0E0E] shrink-0" /> Revenue &amp; Sales Analytics
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">
                Live database sales aggregated by{' '}
                {salesRange === 'daily' ? 'last 14 days' : salesRange === 'weekly' ? 'last 8 weeks' : 'last 6 months'}
              </p>
            </div>

            <div className="flex sm:inline-flex w-full sm:w-auto rounded-full bg-[#FAFAFA] p-1 border border-black/10 text-xs font-semibold shrink-0">
              {[
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSalesRange(tab.id);
                    setActiveBarKey(null);
                  }}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 transition-colors cursor-pointer ${
                    salesRange === tab.id
                      ? 'bg-[#0E0E0E] text-white'
                      : 'text-[#52525B] hover:text-[#0E0E0E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {series.length > 0 && (
            <div className="mb-4 px-3 py-2 bg-[#FAFAFA] border border-black/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#555555]">
                Period Total:{' '}
                <strong className="text-[#0E0E0E] tabular-nums">{formatINR(periodRevenue)}</strong>{' '}
                ({periodOrders} {periodOrders === 1 ? 'order' : 'orders'})
              </span>
              {activePoint && (
                <span className="font-semibold text-[#0E0E0E] tabular-nums">
                  {activePoint.label}: {formatINR(activePoint.revenue)} • {activePoint.orders}{' '}
                  {activePoint.orders === 1 ? 'ord' : 'ords'}
                </span>
              )}
            </div>
          )}

          {series.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-[#52525B]">
              No sales data recorded for this period yet.
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[440px] sm:min-w-0">
                {/* Bounded Bar Track */}
                <div className="h-44 sm:h-48 flex items-end gap-1.5 sm:gap-2.5 border-b border-black/15 pt-4">
                  {series.map((pt) => {
                    const rev = Number(pt.revenue) || 0;
                    const pct = rev > 0 ? Math.max(8, Math.round((rev / maxRev) * 100)) : 4;
                    const isActive = activePoint?.key === pt.key;
                    return (
                      <button
                        key={pt.key}
                        type="button"
                        onMouseEnter={() => setActiveBarKey(pt.key)}
                        onFocus={() => setActiveBarKey(pt.key)}
                        onClick={() => setActiveBarKey(pt.key)}
                        aria-label={`${pt.label}: ${formatINR(rev)}, ${pt.orders} orders`}
                        className="flex-1 h-full flex flex-col items-center justify-end group cursor-pointer focus:outline-none min-w-0"
                      >
                        <span className="text-[9px] font-bold text-[#0E0E0E] mb-1 tabular-nums truncate max-w-full">
                          {rev > 0 ? formatINR(rev) : ''}
                        </span>
                        <div
                          className={`w-full transition-colors duration-200 ${
                            rev > 0
                              ? isActive
                                ? 'bg-[#8B0E18] border border-[#0E0E0E]'
                                : 'bg-[#0E0E0E] group-hover:bg-[#8B0E18]'
                              : isActive
                              ? 'bg-[#8B0E18]/40'
                              : 'bg-[#FAFAFA]'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </button>
                    );
                  })}
                </div>
                {/* X-Axis Labels cleanly below baseline */}
                <div className="flex gap-1.5 sm:gap-2.5 pt-2">
                  {series.map((pt) => {
                    const isActive = activePoint?.key === pt.key;
                    return (
                      <span
                        key={pt.key}
                        className={`flex-1 text-center text-[10px] truncate ${
                          isActive ? 'font-bold text-[#0E0E0E]' : 'text-[#52525B]'
                        }`}
                      >
                        {pt.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Notifications & Alerts Panel */}
        <div className="lg:col-span-4 bg-white border border-black/10 p-4 sm:p-6 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0E0E0E] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#0E0E0E] shrink-0" /> Action Alerts
            </h2>
            <div className="flex items-center gap-2 shrink-0">
              {unreadAlerts > 0 && (
                <button
                  type="button"
                  onClick={() => setReadMap(markAllAlertsAsRead(notifications))}
                  className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8B0E18] hover:text-[#0E0E0E] cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                </button>
              )}
              <span className="text-[11px] font-semibold bg-[#FAFAFA] px-2.5 py-0.5 text-[#3A3A3A] shrink-0">
                {unreadAlerts} Unread
              </span>
            </div>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 bg-[#FAFAFA] text-xs text-[#52525B]">
                No pending operational alerts.
              </div>
            ) : (
              notifications.map((n) => {
                const isRead = isAlertRead(n, readMap);
                return (
                  <div
                    key={n.id}
                    className={`p-3.5 border transition-colors ${
                      isRead
                        ? 'border-black/10 bg-white opacity-65'
                        : 'border-black/15 bg-[#FAFAFA]/70 hover:border-[#0E0E0E]'
                    }`}
                  >
                    <Link
                      to={n.link}
                      onClick={() => setReadMap(markAlertAsRead(n))}
                      className="block"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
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
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
                      </div>
                      <p className="text-[11px] text-[#52525B] mt-1">{n.detail}</p>
                    </Link>
                    <div className="mt-2.5 pt-2 border-t border-black/10 flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-wider text-[#52525B]">
                        {isRead ? 'Read' : 'Unread alert'}
                      </span>
                      {!isRead && (
                        <button
                          type="button"
                          onClick={() => setReadMap(markAlertAsRead(n))}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold border border-black/15 bg-white px-2 py-0.5 text-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Top Categories + Order Statistics + Customer Growth */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {/* Top Performing Categories */}
        <div className="bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <h2 className="font-display text-base font-bold text-[#0E0E0E] mb-4">
            Top-Performing Categories
          </h2>
          <div className="space-y-4">
            {topCategories.length === 0 ? (
              <p className="text-xs text-[#52525B]">No category sales recorded yet.</p>
            ) : (
              topCategories.map((cat) => {
                const pct = Math.round((cat.revenue / totalCategoryRev) * 100);
                return (
                  <div key={cat._id} className="space-y-1.5">
                    <div className="flex justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#0E0E0E] truncate">{cat._id}</span>
                      <span className="font-semibold text-[#3A3A3A] tabular-nums shrink-0">
                        {formatINR(cat.revenue)} ({cat.units}u)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#FAFAFA]">
                      <div className="h-full bg-[#0E0E0E]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Order Status Statistics */}
        <div className="bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <h2 className="font-display text-base font-bold text-[#0E0E0E] mb-4">
            Order Statistics
          </h2>
          {statusBreakdown.length === 0 ? (
            <p className="text-xs text-[#52525B]">No orders recorded yet.</p>
          ) : (
            <div className="divide-y divide-black/10 text-xs">
              {statusBreakdown.map((st) => (
                <div key={st._id} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="uppercase font-medium text-[#3A3A3A] truncate">
                    {st._id.replace(/_/g, ' ')}
                  </span>
                  <div className="flex items-center gap-2 sm:gap-3 tabular-nums shrink-0">
                    <span className="bg-[#FAFAFA] px-2 py-0.5 font-semibold text-[#0E0E0E]">
                      {st.count}
                    </span>
                    <span className="text-[#52525B] text-right whitespace-nowrap">
                      {formatINR(st.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Customer Growth Analytics */}
        <div className="bg-white border border-black/10 p-4 sm:p-6 flex flex-col md:col-span-2 lg:col-span-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#0E0E0E]">
                Customer Growth (6 Months)
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">New registered customers per month</p>
            </div>
            {activeCustPoint && (
              <span className="text-[11px] font-semibold bg-[#FAFAFA] px-2 py-0.5 text-[#0E0E0E] shrink-0 tabular-nums">
                {activeCustPoint.label}: {activeCustPoint.customers}
              </span>
            )}
          </div>
          <div className="overflow-x-auto pb-1 flex-1 flex flex-col justify-end">
            <div className="min-w-[260px]">
              <div className="h-32 flex items-end gap-2.5 border-b border-black/15 pt-4">
                {customerGrowth.map((m) => {
                  const cust = Number(m.customers) || 0;
                  const pct = cust > 0 ? Math.max(10, Math.round((cust / maxCust) * 100)) : 5;
                  const isActive = activeCustPoint?.key === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onMouseEnter={() => setActiveCustKey(m.key)}
                      onFocus={() => setActiveCustKey(m.key)}
                      onClick={() => setActiveCustKey(m.key)}
                      aria-label={`${m.label}: ${cust} new customers`}
                      className="flex-1 h-full flex flex-col items-center justify-end group cursor-pointer focus:outline-none min-w-0"
                    >
                      <span className="text-[10px] font-bold text-[#0E0E0E] mb-1 tabular-nums">
                        {cust}
                      </span>
                      <div
                        className={`w-full transition-colors ${
                          cust > 0
                            ? isActive
                              ? 'bg-[#0E0E0E]'
                              : 'bg-[#8B0E18] group-hover:bg-[#0E0E0E]'
                            : 'bg-[#FAFAFA]'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2.5 pt-2">
                {customerGrowth.map((m) => (
                  <span
                    key={m.key}
                    className={`flex-1 text-center text-[10px] truncate ${
                      activeCustPoint?.key === m.key ? 'font-bold text-[#0E0E0E]' : 'text-[#52525B]'
                    }`}
                  >
                    {m.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions & Orders + Best Selling + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-7 bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0E0E0E]">
              Recent Transactions &amp; Orders
            </h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-[#0E0E0E] underline shrink-0">
              View All
            </Link>
          </div>

          {(data?.recentOrders || []).length === 0 ? (
            <p className="text-xs text-[#52525B] py-4">No orders placed yet.</p>
          ) : (
            <>
              {/* Mobile Card List (< 640px) */}
              <div className="sm:hidden divide-y divide-black/10 text-xs">
                {data.recentOrders.map((o) => (
                  <div key={o._id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0E0E0E]">{o.orderNumber}</span>
                      <span className="font-bold text-[#0E0E0E] tabular-nums">
                        {formatINR(o.totalAmount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#52525B]">
                      <span className="truncate">{o.customerName}</span>
                      <span className="uppercase shrink-0">
                        {o.paymentMethod} •{' '}
                        <span className={o.paymentStatus === 'paid' ? 'text-emerald-700 font-semibold' : ''}>
                          {o.paymentStatus}
                        </span>
                      </span>
                    </div>
                    <div>
                      <span className="inline-block bg-[#FAFAFA] border border-[#8B0E18]/40 text-[#0E0E0E] px-2 py-0.5 text-[10px] font-semibold uppercase">
                        {o.orderStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tablet/Desktop Table (>= 640px) */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#FAFAFA] border-y border-black/10 text-[#52525B] uppercase">
                    <tr>
                      <th className="p-2.5 text-left font-semibold">Order #</th>
                      <th className="p-2.5 text-left font-semibold">Customer</th>
                      <th className="p-2.5 text-left font-semibold">Payment</th>
                      <th className="p-2.5 text-left font-semibold">Status</th>
                      <th className="p-2.5 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10">
                    {data.recentOrders.map((o) => (
                      <tr key={o._id} className="hover:bg-[#FAFAFA]/50">
                        <td className="p-2.5 font-bold text-[#0E0E0E] whitespace-nowrap">{o.orderNumber}</td>
                        <td className="p-2.5 text-[#3A3A3A]">{o.customerName}</td>
                        <td className="p-2.5 uppercase text-[11px] text-[#52525B] whitespace-nowrap">
                          {o.paymentMethod} •{' '}
                          <span className={o.paymentStatus === 'paid' ? 'text-emerald-700 font-semibold' : ''}>
                            {o.paymentStatus}
                          </span>
                        </td>
                        <td className="p-2.5 uppercase whitespace-nowrap">
                          <span className="bg-[#FAFAFA] border border-[#8B0E18]/40 text-[#0E0E0E] px-2 py-0.5 text-[10px] font-semibold">
                            {o.orderStatus.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="p-2.5 text-right font-bold text-[#0E0E0E] tabular-nums whitespace-nowrap">
                          {formatINR(o.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-5 space-y-5 sm:space-y-6 min-w-0">
          {/* Best-Selling Products */}
          <div className="bg-white border border-black/10 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0E0E0E]">
                Best-Selling Products
              </h2>
              <Link to="/admin/products" className="text-xs font-semibold underline shrink-0">
                Catalog
              </Link>
            </div>
            {(data?.bestSellingProducts || []).length === 0 ? (
              <p className="text-xs text-[#52525B] py-2">No products recorded yet.</p>
            ) : (
              <div className="divide-y divide-black/10">
                {data.bestSellingProducts.slice(0, 5).map((p) => (
                  <div key={p._id} className="py-2.5 flex items-center gap-3">
                    <img
                      src={resolveImageUrl(p.images?.[0]?.url)}
                      alt={p.name}
                      className="w-10 h-12 object-cover bg-[#FAFAFA] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#0E0E0E] truncate">{p.name}</p>
                      <p className="text-[11px] text-[#52525B] truncate">
                        {formatINR(p.discountPrice || p.price)} • Stock: {p.totalStock}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#0E0E0E] tabular-nums shrink-0">
                      {p.soldCount} sold
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Low Stock Products */}
          <div className="bg-white border border-black/10 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0E0E0E] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" /> Low-Stock Products
              </h2>
              <Link to="/admin/inventory" className="text-xs font-semibold underline shrink-0">
                Restock
              </Link>
            </div>
            <div className="divide-y divide-black/10 max-h-52 overflow-y-auto">
              {(data?.lowStockProducts || []).length === 0 ? (
                <p className="text-xs text-[#52525B] py-2">All products well stocked.</p>
              ) : (
                data.lowStockProducts.map((p) => (
                  <div key={p._id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0E0E0E] truncate">{p.name}</p>
                      <p className="text-[10px] text-[#52525B]">SKU: {p.sku}</p>
                    </div>
                    <span className="font-bold bg-red-50 text-red-700 px-2 py-0.5 shrink-0 tabular-nums">
                      {p.totalStock} left
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
