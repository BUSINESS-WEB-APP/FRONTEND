import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingCart,
  Users,
  Package,
  AlertTriangle,
  TrendingUp,
  ArrowUpRight,
  Bell,
  RefreshCw,
  Check,
  CheckCheck,
} from 'lucide-react';
import {
  cachedGet,
  formatINR,
  getCachedSnapshot,
  invalidateApiCache,
  setPageSEO,
} from '../../api/client';
import {
  ADMIN_ALERTS_EVENT,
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
  const [salesRange, setSalesRange] = useState('daily');
  const [activeBarKey, setActiveBarKey] = useState(null);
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
      setErrorMsg(err.response?.data?.message || 'Failed to load dashboard overview');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setPageSEO('Admin Dashboard | REDVEIN');
    loadDashboard(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-5 sm:space-y-6 animate-pulse" aria-busy="true">
        <div className="h-9 w-56 bg-black/10 rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {[...Array(4)].map((_, i) => (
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
          <p className="font-bold uppercase">Could not load dashboard</p>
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

  const notifications = data?.notifications || [];
  const unreadAlerts = notifications.filter((n) => !isAlertRead(n, readMap)).length;

  return (
    <div className="space-y-5 sm:space-y-6">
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

      {/* Simple Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">
            Store Overview
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E0E0E] mt-0.5">
            Dashboard
          </h1>
        </div>

        <button
          type="button"
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-1.5 bg-white border border-black/15 text-[#0E0E0E] px-3.5 py-2 text-xs font-semibold hover:bg-[#FAFAFA] transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* Essential 4 KPI Cards */}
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
            label: 'Orders',
            value: kpis.totalOrders || 0,
            sub: `${kpis.pendingOrders || 0} pending • ${kpis.completedOrders || 0} completed`,
            icon: ShoppingCart,
            iconBg: 'bg-[#0E0E0E] text-white',
          },
          {
            label: 'Customers',
            value: kpis.totalCustomers || 0,
            sub: 'Registered accounts',
            icon: Users,
            iconBg: 'bg-[#FAFAFA] text-[#0E0E0E] border border-black/10',
          },
          {
            label: 'Products',
            value: kpis.totalProducts || 0,
            sub: `${kpis.lowStockCount || 0} low stock alerts`,
            icon: Package,
            iconBg: 'bg-[#FAFAFA] text-[#0E0E0E] border border-black/10',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white border border-black/10 p-4 sm:p-5 flex items-start justify-between gap-3 min-w-0"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
                {card.label}
              </p>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#0E0E0E] mt-1 tabular-nums break-words">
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

      {/* Notifications & Revenue Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        {/* Notifications & Action Alerts */}
        <div className="lg:col-span-5 bg-white border border-black/10 p-4 sm:p-6 flex flex-col min-w-0">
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
                        <div className="flex items-center gap-1.5 min-w-0">
                          {!isRead && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#8B0E18] shrink-0" />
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

        {/* Simple Sales Overview */}
        <div className="lg:col-span-7 bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0E0E0E] flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#0E0E0E] shrink-0" /> Sales Overview
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">
                {periodOrders} {periodOrders === 1 ? 'order' : 'orders'} •{' '}
                <strong className="text-[#0E0E0E] tabular-nums">{formatINR(periodRevenue)}</strong>
                {activePoint ? ` • ${activePoint.label}: ${formatINR(activePoint.revenue)}` : ''}
              </p>
            </div>

            <div className="flex sm:inline-flex w-full sm:w-auto bg-[#FAFAFA] p-1 border border-black/10 text-xs font-semibold shrink-0">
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

          {series.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-[#52525B]">
              No sales data recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[400px] sm:min-w-0">
                <div className="h-40 sm:h-44 flex items-end gap-1.5 sm:gap-2 border-b border-black/15 pt-4">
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
                                ? 'bg-[#8B0E18]'
                                : 'bg-[#0E0E0E] group-hover:bg-[#8B0E18]'
                              : 'bg-[#FAFAFA]'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-1.5 sm:gap-2 pt-2">
                  {series.map((pt) => (
                    <span
                      key={pt.key}
                      className={`flex-1 text-center text-[10px] truncate ${
                        activePoint?.key === pt.key ? 'font-bold text-[#0E0E0E]' : 'text-[#52525B]'
                      }`}
                    >
                      {pt.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-8 bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0E0E0E]">
              Recent Orders
            </h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-[#0E0E0E] underline shrink-0">
              View All
            </Link>
          </div>

          {(data?.recentOrders || []).length === 0 ? (
            <p className="text-xs text-[#52525B] py-4">No orders placed yet.</p>
          ) : (
            <>
              <div className="sm:hidden divide-y divide-black/10 text-xs">
                {data.recentOrders.slice(0, 6).map((o) => (
                  <div key={o._id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0E0E0E]">{o.orderNumber}</span>
                      <span className="font-bold text-[#0E0E0E] tabular-nums">
                        {formatINR(o.totalAmount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#52525B]">
                      <span className="truncate">{o.customerName}</span>
                      <span className="uppercase">{o.orderStatus.replace(/_/g, ' ')}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#FAFAFA] border-y border-black/10 text-[#52525B] uppercase">
                    <tr>
                      <th className="p-2.5 text-left font-semibold">Order #</th>
                      <th className="p-2.5 text-left font-semibold">Customer</th>
                      <th className="p-2.5 text-left font-semibold">Status</th>
                      <th className="p-2.5 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10">
                    {data.recentOrders.slice(0, 6).map((o) => (
                      <tr key={o._id} className="hover:bg-[#FAFAFA]/50">
                        <td className="p-2.5 font-bold text-[#0E0E0E] whitespace-nowrap">
                          {o.orderNumber}
                        </td>
                        <td className="p-2.5 text-[#3A3A3A]">{o.customerName}</td>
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

        <div className="lg:col-span-4 bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0E0E0E] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" /> Low Stock
            </h2>
            <Link to="/admin/inventory" className="text-xs font-semibold underline shrink-0">
              Restock
            </Link>
          </div>
          <div className="divide-y divide-black/10 max-h-60 overflow-y-auto">
            {(data?.lowStockProducts || []).length === 0 ? (
              <p className="text-xs text-[#52525B] py-2">All products well stocked.</p>
            ) : (
              data.lowStockProducts.slice(0, 6).map((p) => (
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
  );
}
