import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, X, Search, RefreshCw, ChevronLeft, ChevronRight, Download, RotateCcw, FileText, Printer } from 'lucide-react';
import api, { cachedGet, formatINR, getCachedSnapshot, invalidateApiCache, resolveImageUrl, setPageSEO } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { exportToExcel } from '../../utils/excelExport';
import { ADMIN_ALERTS_REFRESH_EVENT } from '../../utils/adminAlerts';
import InvoiceModal, { downloadInvoicePdf } from '../../components/InvoiceModal';

const DEFAULT_ORDERS_URL = '/orders?status=all&search=&page=1&limit=25';

const ORDER_STATUSES = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'exchange_requested',
  'exchanged',
];

export default function AdminOrdersPage({ mode = 'orders' }) {
  const isExchangesMode = mode === 'exchanges';
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramStatus = searchParams.get('status') || '';
  const paramOrder = searchParams.get('order') || '';
  const defaultFilterForMode = isExchangesMode ? 'exchange_requested' : 'all';
  const initialStatus = ORDER_STATUSES.includes(paramStatus) ? paramStatus : defaultFilterForMode;

  const snapUrl = `/orders?status=${initialStatus}&search=&page=1&limit=25`;
  const initialSnap = getCachedSnapshot(snapUrl) || (!isExchangesMode ? getCachedSnapshot(DEFAULT_ORDERS_URL) : null);
  const [orders, setOrders] = useState(() => initialSnap?.orders || []);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(() => Math.max(1, initialSnap?.pages || 1));
  const [totalCount, setTotalCount] = useState(() => initialSnap?.total ?? (initialSnap?.orders || []).length);
  const [exchangeCount, setExchangeCount] = useState(() => initialSnap?.exchangeCount ?? 0);
  const [loading, setLoading] = useState(() => !initialSnap);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [invoiceModal, setInvoiceModal] = useState({ open: false, orderId: '', autoPrint: false });
  const [invoiceActionBusy, setInvoiceActionBusy] = useState(false);
  const handledOrderParamRef = useRef('');
  const prevModeRef = useRef(mode);

  const [updateForm, setUpdateForm] = useState({
    orderStatus: '',
    paymentStatus: '',
    carrier: '',
    trackingNumber: '',
    trackingUrl: '',
    statusNote: '',
    adminNote: '',
  });

  const loadOrders = async (targetPage = page, force = false) => {
    const url = `/orders?status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(search)}&page=${targetPage}&limit=25`;
    const snap = !force ? getCachedSnapshot(url) : null;
    if (!snap) setLoading(true);
    setErrorMsg('');
    try {
      const data = await cachedGet(url, { ttlMs: 25000, force });
      setOrders(data.orders || []);
      setTotalPages(Math.max(1, data.pages || 1));
      setTotalCount(data.total ?? (data.orders || []).length);
      if (typeof data.exchangeCount === 'number') {
        setExchangeCount(data.exchangeCount);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load orders';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (prevModeRef.current !== mode) {
      prevModeRef.current = mode;
      const nextDefault = ORDER_STATUSES.includes(paramStatus)
        ? paramStatus
        : mode === 'exchanges'
        ? 'exchange_requested'
        : 'all';
      setStatusFilter(nextDefault);
      setPage(1);
      setSelectedOrder(null);
    } else if (paramStatus && ORDER_STATUSES.includes(paramStatus) && paramStatus !== statusFilter) {
      setStatusFilter(paramStatus);
      setPage(1);
    }
    if (!paramOrder) {
      handledOrderParamRef.current = '';
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, paramStatus, paramOrder]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search]);

  useEffect(() => {
    setPageSEO(
      isExchangesMode ? 'Exchange Requests | REDVEIN Admin' : 'Order Management | REDVEIN Admin'
    );
    if (!search.trim()) {
      loadOrders(page, Boolean(paramOrder));
      return;
    }
    const t = setTimeout(() => {
      loadOrders(page, false);
    }, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, search, page, isExchangesMode]);

  useEffect(() => {
    if (!paramOrder || handledOrderParamRef.current === paramOrder) return;
    const match = orders.find(
      (o) => String(o.orderNumber || '').toUpperCase() === paramOrder.trim().toUpperCase()
    );
    if (match) {
      handledOrderParamRef.current = paramOrder;
      openOrder(match);
    }
  }, [orders, paramOrder]);

  const applyStatusFilter = (nextStatus) => {
    setStatusFilter(nextStatus);
    const nextParams = new URLSearchParams(searchParams);
    if (nextStatus === 'all') {
      nextParams.delete('status');
    } else {
      nextParams.set('status', nextStatus);
    }
    nextParams.delete('order');
    setSearchParams(nextParams, { replace: true });
  };

  const openOrder = (ord) => {
    setSelectedOrder(ord);
    setUpdateForm({
      orderStatus: ord.orderStatus || 'placed',
      paymentStatus: ord.paymentStatus || 'pending',
      carrier: ord.trackingDetails?.carrier || '',
      trackingNumber: ord.trackingDetails?.trackingNumber || '',
      trackingUrl: ord.trackingDetails?.trackingUrl || '',
      statusNote: '',
      adminNote: ord.adminNote || '',
    });
  };

  const handleRetryOrGenerateInvoice = async (orderId) => {
    setInvoiceActionBusy(true);
    try {
      const { data } = await api.post(`/invoices/admin/generate/${orderId}`);
      const inv = data.invoice;
      if (inv) {
        const patch = {
          invoice: inv._id,
          invoiceNumber: inv.invoiceNumber,
          invoiceStatus: inv.status,
          invoiceIssuedAt: inv.issuedAt,
          invoiceGenerationError: '',
        };
        setSelectedOrder((prev) => (prev && prev._id === orderId ? { ...prev, ...patch } : prev));
        setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, ...patch } : o)));
        invalidateApiCache('/orders');
      }
      showToast(data.message || 'Invoice ready');
    } catch (err) {
      showToast(err.response?.data?.message || 'Invoice generation failed', 'error');
    } finally {
      setInvoiceActionBusy(false);
    }
  };

  const handleAdminDownloadPdf = async (ord) => {
    setInvoiceActionBusy(true);
    try {
      await downloadInvoicePdf(ord._id, ord.invoiceNumber || ord.orderNumber);
      showToast(`Downloaded ${ord.invoiceNumber || ord.orderNumber}.pdf`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to download invoice PDF', 'error');
    } finally {
      setInvoiceActionBusy(false);
    }
  };

  const handleUpdateOrder = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put(`/orders/${selectedOrder._id}/status`, {
        orderStatus: updateForm.orderStatus,
        paymentStatus: updateForm.paymentStatus,
        statusNote: updateForm.statusNote,
        adminNote: updateForm.adminNote,
        trackingDetails: {
          carrier: updateForm.carrier,
          trackingNumber: updateForm.trackingNumber,
          trackingUrl: updateForm.trackingUrl,
        },
      });
      setOrders((prev) => prev.map((o) => (o._id === data.order._id ? data.order : o)));
      setSelectedOrder(data.order);
      invalidateApiCache('/orders');
      invalidateApiCache('/admin/dashboard');
      invalidateApiCache('/admin/reports');
      window.dispatchEvent(new Event(ADMIN_ALERTS_REFRESH_EVENT));
      loadOrders(page, true);
      showToast('Order updated & customer notified');
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const { data } = await api.get(
        `/orders?status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(search)}&page=1&limit=1000`
      );
      const allMatching = data.orders || orders;
      if (!allMatching.length) {
        showToast('No orders matching filter to export', 'info');
        return;
      }

      const rows = allMatching.map((o) => ({
        'Order #': o.orderNumber || '',
        Date: o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '',
        'Customer Name': o.shippingAddress?.fullName || o.customerName || '',
        Email: o.customerEmail || '',
        Phone: o.customerPhone || o.shippingAddress?.phone || '',
        'Checkout Type': o.isGuest ? 'Guest' : 'Registered Account',
        'Address Line 1': o.shippingAddress?.line1 || '',
        'Address Line 2': o.shippingAddress?.line2 || '',
        City: o.shippingAddress?.city || '',
        State: o.shippingAddress?.state || '',
        Pincode: o.shippingAddress?.pincode || '',
        Country: o.shippingAddress?.country || 'India',
        Items: (o.items || [])
          .map((it) => `${it.name} (${it.color}/${it.size}, SKU:${it.sku}) x${it.quantity}`)
          .join(' | '),
        'Subtotal (INR)': Number(o.subtotal || 0),
        'Discount (INR)': Number(o.discountAmount || 0),
        'Coupon Code': o.couponCode || '',
        'Shipping Fee (INR)': Number(o.shippingFee || 0),
        'Total Amount (INR)': Number(o.totalAmount || 0),
        'Payment Method': (o.paymentMethod || '').toUpperCase(),
        'Payment Status': (o.paymentStatus || '').toUpperCase(),
        'Razorpay Payment ID': o.razorpayPaymentId || '',
        'Order Status': (o.orderStatus || '').replace(/_/g, ' ').toUpperCase(),
        Carrier: o.trackingDetails?.carrier || '',
        'Tracking Number': o.trackingDetails?.trackingNumber || '',
      }));

      await exportToExcel({
        rows,
        sheetName: 'Orders',
        filename: `redvein-orders-${new Date().toISOString().slice(0, 10)}.xlsx`,
      });
      showToast(`Exported ${rows.length} order(s) to Excel`);
    } catch {
      showToast('Failed to export orders', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">
            {isExchangesMode ? 'Size Exchanges' : 'Fulfillment'}
          </p>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#0E0E0E] mt-0.5">
            {isExchangesMode ? 'Exchange Requests' : 'Order Management'}
          </h1>
        </div>
        <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 w-full lg:w-auto">
          <div className="flex items-center border border-black/15 bg-white px-3 min-h-[40px] w-full sm:w-56">
            <Search className="w-4 h-4 text-[#52525B] mr-2 shrink-0" />
            <input
              placeholder="Order #, Name, Email, Phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="text-xs focus:outline-none w-full min-w-0 text-[#0E0E0E] py-2"
            />
          </div>
          {!isExchangesMode && (
            <select
              value={statusFilter}
              onChange={(e) => applyStatusFilter(e.target.value)}
              className="border border-black/15 bg-white px-3 min-h-[40px] text-xs uppercase text-[#0E0E0E] focus:outline-none w-full sm:w-52"
            >
              <option value="all">All Statuses</option>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exporting}
            className="min-h-[40px] border border-[#0E0E0E] bg-white text-[#0E0E0E] px-4 py-2 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> {exporting ? 'Exporting...' : 'Export Excel'}
          </button>
        </div>
      </div>

      {/* Quick View Tabs including Dedicated Exchange Requests View */}
      <div className="flex flex-wrap items-center gap-2">
        {(isExchangesMode
          ? [
              { id: 'exchange_requested', label: 'Pending Exchanges', count: exchangeCount, highlight: true },
              { id: 'exchanged', label: 'Exchanged' },
            ]
          : [
              { id: 'all', label: 'All Orders' },
              { id: 'placed', label: 'Placed' },
              { id: 'confirmed', label: 'Confirmed' },
              { id: 'packed', label: 'Packed' },
              { id: 'shipped', label: 'Shipped' },
              { id: 'out_for_delivery', label: 'Out for Delivery' },
              { id: 'delivered', label: 'Delivered' },
              { id: 'cancelled', label: 'Cancelled' },
              { id: 'exchange_requested', label: 'Exchange Requests', count: exchangeCount, highlight: true },
              { id: 'exchanged', label: 'Exchanged' },
            ]
        ).map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => applyStatusFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                active
                  ? tab.highlight
                    ? 'bg-[#8B0E18] text-white border-[#8B0E18]'
                    : 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                  : tab.highlight && tab.count > 0
                  ? 'bg-red-50 text-[#8B0E18] border-[#8B0E18]/40 hover:bg-[#8B0E18] hover:text-white'
                  : 'bg-white text-[#3A3A3A] border-black/15 hover:border-[#0E0E0E] hover:text-[#0E0E0E]'
              }`}
            >
              {tab.highlight && <RotateCcw className="w-3 h-3 shrink-0" />}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none font-extrabold ${
                    active ? 'bg-white text-[#8B0E18]' : 'bg-[#8B0E18] text-white'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-red-800">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => loadOrders(page)}
            className="inline-flex items-center gap-1.5 bg-[#0E0E0E] text-white px-3.5 py-2 font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Mobile Card List (< 768px) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="bg-white border border-black/10 p-6 text-center text-xs text-[#52525B]">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-black/10 p-6 text-center text-xs text-[#52525B]">
            No orders matching filter.
          </div>
        ) : (
          orders.map((ord) => (
            <div key={ord._id} className="bg-white border border-black/10 p-4 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#0E0E0E]">{ord.orderNumber}</p>
                  {ord.invoiceNumber && (
                    <p className="text-[10px] font-mono font-semibold text-[#8B0E18]">INV: {ord.invoiceNumber}</p>
                  )}
                  <p className="text-[11px] text-[#52525B]">
                    {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <span className="font-bold text-sm text-[#0E0E0E] tabular-nums shrink-0">
                  {formatINR(ord.totalAmount)}
                </span>
              </div>

              <div className="border-t border-black/10 pt-2.5 space-y-1">
                <p className="font-semibold text-[#0E0E0E] truncate">{ord.customerName}</p>
                <p className="text-[11px] text-[#52525B] truncate">{ord.customerEmail}</p>
                {(ord.exchangeReason || ord.returnReason) && (
                  <p className="text-[11px] font-semibold text-[#8B0E18] pt-0.5">
                    Exchange Reason: {ord.exchangeReason || ord.returnReason}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="bg-[#FAFAFA] border border-[#8B0E18]/40 text-[#0E0E0E] px-2.5 py-1 text-[10px] font-semibold uppercase">
                  {(ord.orderStatus || 'placed').replace(/_/g, ' ')}
                </span>
                <span className="uppercase text-[11px] text-[#52525B]">
                  {ord.paymentMethod || 'razorpay'} •{' '}
                  <strong className={ord.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-[#3A3A3A]'}>
                    {ord.paymentStatus}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                onClick={() => openOrder(ord)}
                className="w-full min-h-[40px] flex items-center justify-center gap-1.5 border border-black/20 bg-[#FAFAFA] text-[#0E0E0E] font-semibold hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" /> Inspect &amp; Manage Order
              </button>
            </div>
          ))
        )}
      </div>

      {/* Desktop & Tablet Table (>= 768px) */}
      <div className="hidden md:block bg-white border border-black/10 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#FAFAFA] text-[#3A3A3A] border-b border-black/10 uppercase">
            <tr>
              <th className="p-3.5 text-left font-semibold">Order #</th>
              <th className="p-3.5 text-left font-semibold">Date</th>
              <th className="p-3.5 text-left font-semibold">Customer</th>
              <th className="p-3.5 text-left font-semibold">Payment</th>
              <th className="p-3.5 text-left font-semibold">Order Status</th>
              <th className="p-3.5 text-right font-semibold">Total</th>
              <th className="p-3.5 text-right font-semibold">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {loading ? (
              <tr><td colSpan={7} className="p-8 text-center text-[#52525B]">Loading orders...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-[#52525B]">No orders matching filter.</td></tr>
            ) : (
              orders.map((ord) => (
                <tr key={ord._id} className="hover:bg-[#FAFAFA]/50 transition-colors">
                  <td className="p-3.5 font-bold text-[#0E0E0E] whitespace-nowrap">
                    <div>{ord.orderNumber}</div>
                    {ord.invoiceNumber && (
                      <div className="text-[10px] font-mono font-semibold text-[#8B0E18]">
                        {ord.invoiceNumber}
                      </div>
                    )}
                  </td>
                  <td className="p-3.5 text-[#52525B] whitespace-nowrap">
                    {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="p-3.5">
                    <p className="font-semibold text-[#0E0E0E]">{ord.customerName}</p>
                    <p className="text-[11px] text-[#52525B]">{ord.customerEmail}</p>
                  </td>
                  <td className="p-3.5 uppercase text-[11px] text-[#3A3A3A] whitespace-nowrap">
                    <span>{ord.paymentMethod || 'razorpay'}</span> •{' '}
                    <span className={ord.paymentStatus === 'paid' ? 'text-emerald-700 font-semibold' : ''}>
                      {ord.paymentStatus}
                    </span>
                  </td>
                  <td className="p-3.5 uppercase whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 text-[10px] font-semibold border ${
                        ord.orderStatus === 'exchange_requested'
                          ? 'bg-[#8B0E18] text-white border-[#8B0E18]'
                          : 'bg-[#FAFAFA] border-[#8B0E18]/40 text-[#0E0E0E]'
                      }`}
                    >
                      {(ord.orderStatus || 'placed').replace(/_/g, ' ')}
                    </span>
                    {(ord.exchangeReason || ord.returnReason) && (
                      <p className="text-[10px] font-semibold text-[#8B0E18] normal-case mt-1 max-w-[180px] truncate">
                        {ord.exchangeReason || ord.returnReason}
                      </p>
                    )}
                  </td>
                  <td className="p-3.5 text-right font-bold text-[#0E0E0E] tabular-nums whitespace-nowrap">
                    {formatINR(ord.totalAmount)}
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openOrder(ord)}
                      className="inline-flex items-center gap-1 border border-black/20 px-3 py-1.5 text-[#0E0E0E] font-semibold hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Inspect
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Responsive Pagination Bar */}
      {totalPages > 1 && (
        <div className="bg-white border border-black/10 p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#52525B]">
            Page <strong className="text-[#0E0E0E]">{page}</strong> of{' '}
            <strong className="text-[#0E0E0E]">{totalPages}</strong> ({totalCount} orders)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[36px] px-3 border border-black/15 bg-white text-[#0E0E0E] font-semibold inline-flex items-center gap-1 disabled:opacity-40 hover:bg-[#FAFAFA] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[36px] px-3 border border-black/15 bg-white text-[#0E0E0E] font-semibold inline-flex items-center gap-1 disabled:opacity-40 hover:bg-[#FAFAFA] cursor-pointer"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Order Detail & Update Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[90] bg-black/60 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-black/15 w-full max-w-4xl max-h-[92dvh] flex flex-col shadow-2xl">
            <div className="p-4 sm:p-5 bg-[#0E0E0E] text-white flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-widest text-[#E04B56]">Order Details</p>
                <h2 className="font-display text-base sm:text-lg font-extrabold truncate">
                  {selectedOrder.orderNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-white hover:text-[#FAFAFA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 text-xs">
              {/* Left info */}
              <div className="lg:col-span-7 space-y-4 min-w-0">
                <div className="border border-black/10 p-4 bg-[#FAFAFA] space-y-1.5 break-words">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-black/10">
                    <p className="font-bold uppercase text-[#0E0E0E]">Customer &amp; Delivery Address</p>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-white border border-black/15 text-[#3A3A3A]">
                      {selectedOrder.isGuest ? 'Guest Checkout' : 'Registered Account'}
                    </span>
                  </div>
                  <p className="text-[#0E0E0E] font-semibold">
                    {selectedOrder.shippingAddress?.fullName || selectedOrder.customerName}
                  </p>
                  <p className="text-[#3A3A3A]">
                    Phone: {selectedOrder.customerPhone}
                    {selectedOrder.shippingAddress?.phone &&
                    selectedOrder.shippingAddress.phone !== selectedOrder.customerPhone
                      ? ` / Delivery: ${selectedOrder.shippingAddress.phone}`
                      : ''}
                  </p>
                  <p className="text-[#3A3A3A] break-all">Email: {selectedOrder.customerEmail}</p>
                  <p className="text-[#555555]">
                    Address: {selectedOrder.shippingAddress?.line1}
                    {selectedOrder.shippingAddress?.line2 ? `, ${selectedOrder.shippingAddress.line2}` : ''}
                    {`, ${selectedOrder.shippingAddress?.city}, ${selectedOrder.shippingAddress?.state} - ${selectedOrder.shippingAddress?.pincode}`}
                    {selectedOrder.shippingAddress?.country
                      ? `, ${selectedOrder.shippingAddress.country}`
                      : ''}
                  </p>
                  <p className="text-[11px] text-[#52525B] pt-0.5">
                    Placed: {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
                    {selectedOrder.razorpayPaymentId
                      ? ` • Razorpay ID: ${selectedOrder.razorpayPaymentId}`
                      : ''}
                  </p>
                  {selectedOrder.cancellationReason && (
                    <p className="text-[#8B0E18] pt-1 font-bold">
                      Cancel Reason: {selectedOrder.cancellationReason}
                    </p>
                  )}
                  {(selectedOrder.exchangeReason || selectedOrder.returnReason) && (
                    <p className="text-[#8B0E18] pt-1 font-bold">
                      Exchange Reason: {selectedOrder.exchangeReason || selectedOrder.returnReason}
                    </p>
                  )}
                </div>

                <div className="border border-black/10 divide-y divide-black/10">
                  {(selectedOrder.items || []).map((it, idx) => (
                    <div key={idx} className="p-3 flex items-center gap-3">
                      <img
                        src={resolveImageUrl(it.image)}
                        alt={it.name}
                        className="w-12 h-14 object-cover bg-[#FAFAFA] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold uppercase text-[#0E0E0E] truncate">{it.name}</p>
                        <p className="text-[11px] text-[#52525B] break-words">
                          {it.size} / {it.color} • SKU: {it.sku} × {it.quantity}
                        </p>
                      </div>
                      <span className="font-bold text-[#0E0E0E] shrink-0 tabular-nums">
                        {formatINR(it.price * it.quantity)}
                      </span>
                    </div>
                  ))}
                  <div className="p-3 bg-white space-y-1 text-[11px] text-[#555555]">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{formatINR(selectedOrder.subtotal)}</span>
                    </div>
                    {Number(selectedOrder.discountAmount) > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Discount {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ''}</span>
                        <span className="tabular-nums">-{formatINR(selectedOrder.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Shipping Fee</span>
                      <span className="tabular-nums">
                        {Number(selectedOrder.shippingFee) === 0 ? 'FREE' : formatINR(selectedOrder.shippingFee)}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 bg-[#FAFAFA] flex justify-between gap-2 font-bold text-sm text-[#0E0E0E]">
                    <span>TOTAL ({(selectedOrder.paymentMethod || 'razorpay').toUpperCase()})</span>
                    <span className="tabular-nums shrink-0">{formatINR(selectedOrder.totalAmount)}</span>
                  </div>
                </div>

                {/* Invoice Management Card */}
                {(() => {
                  const hasInv = Boolean(selectedOrder.invoiceNumber);
                  const isEligible =
                    selectedOrder.paymentStatus === 'paid' &&
                    !['cancelled', 'returned'].includes(selectedOrder.orderStatus);
                  const invStatus = (
                    selectedOrder.invoiceStatus ||
                    (hasInv ? 'issued' : selectedOrder.invoiceGenerationError ? 'failed' : 'not_generated')
                  ).toUpperCase();
                  return (
                    <div className="border border-black/15 rounded-xl p-4 bg-white space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-2">
                        <span className="font-bold uppercase text-[#0E0E0E] inline-flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#8B0E18]" /> Invoice Management
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            invStatus === 'ISSUED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : ['CANCELLED', 'REFUNDED', 'FAILED'].includes(invStatus)
                              ? 'bg-red-50 text-[#8B0E18] border border-red-200'
                              : 'bg-[#F4F4F5] text-[#52525B] border border-black/10'
                          }`}
                        >
                          {invStatus.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-[#71717A] uppercase">Invoice Number</span>
                          <p className="font-mono font-bold text-[#0E0E0E] mt-0.5">
                            {selectedOrder.invoiceNumber || 'Not generated'}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#71717A] uppercase">Generated Date</span>
                          <p className="font-semibold text-[#0E0E0E] mt-0.5">
                            {selectedOrder.invoiceIssuedAt
                              ? new Date(selectedOrder.invoiceIssuedAt).toLocaleString('en-IN')
                              : '-'}
                          </p>
                        </div>
                      </div>

                      {selectedOrder.invoiceGenerationError && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-2.5 text-[11px] text-[#8B0E18] flex flex-wrap items-center justify-between gap-2">
                          <span>Error: {selectedOrder.invoiceGenerationError}</span>
                          <button
                            type="button"
                            disabled={invoiceActionBusy}
                            onClick={() => handleRetryOrGenerateInvoice(selectedOrder._id)}
                            className="rounded-full bg-[#8B0E18] text-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw className="w-3 h-3" /> Retry
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        {hasInv || isEligible ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setInvoiceModal({ open: true, orderId: selectedOrder._id, autoPrint: false })
                              }
                              className="rounded-full bg-[#0E0E0E] text-white px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-[#3A3A3A] transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" /> View Invoice
                            </button>
                            <button
                              type="button"
                              disabled={invoiceActionBusy}
                              onClick={() => handleAdminDownloadPdf(selectedOrder)}
                              className="rounded-full bg-[#8B0E18] text-white px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-[#a61420] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Download className="w-3.5 h-3.5" /> Download PDF
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setInvoiceModal({ open: true, orderId: selectedOrder._id, autoPrint: true })
                              }
                              className="rounded-full border border-black/20 bg-white text-[#0E0E0E] px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" /> Print Invoice
                            </button>
                          </>
                        ) : (
                          <p className="text-[11px] text-[#71717A]">
                            Invoices are generated once payment is completed for active orders.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Right update form */}
              <form
                onSubmit={handleUpdateOrder}
                className="lg:col-span-5 bg-white text-[#0E0E0E] border border-black/15 rounded-2xl p-4 space-y-3 h-fit"
              >
                <h3 className="font-bold uppercase border-b border-black/10 pb-2 text-[#0E0E0E]">
                  Update Status &amp; Tracking
                </h3>
                <div>
                  <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">Order Status</label>
                  <select
                    value={updateForm.orderStatus}
                    onChange={(e) => setUpdateForm({ ...updateForm, orderStatus: e.target.value })}
                    className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-2.5 py-2 uppercase text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">Payment Status</label>
                  <select
                    value={updateForm.paymentStatus}
                    onChange={(e) => setUpdateForm({ ...updateForm, paymentStatus: e.target.value })}
                    className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-2.5 py-2 uppercase text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  >
                    {['pending', 'paid', 'failed', 'refunded'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">Courier / Carrier</label>
                  <input
                    value={updateForm.carrier}
                    onChange={(e) => setUpdateForm({ ...updateForm, carrier: e.target.value })}
                    className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-2.5 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">Tracking / AWB Number</label>
                  <input
                    value={updateForm.trackingNumber}
                    onChange={(e) => setUpdateForm({ ...updateForm, trackingNumber: e.target.value })}
                    className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-2.5 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">Timeline Update Note</label>
                  <input
                    placeholder="e.g. Dispatched via BlueDart Air"
                    value={updateForm.statusNote}
                    onChange={(e) => setUpdateForm({ ...updateForm, statusNote: e.target.value })}
                    className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-2.5 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[40px] rounded-full bg-[#0E0E0E] text-white py-2 text-[11px] font-bold uppercase tracking-wider hover:bg-[#3A3A3A] cursor-pointer"
                >
                  Save Order Update
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
      <InvoiceModal
        open={invoiceModal.open}
        orderId={invoiceModal.orderId}
        initialAutoPrint={invoiceModal.autoPrint}
        onClose={() => setInvoiceModal({ open: false, orderId: '', autoPrint: false })}
        onToast={showToast}
        onLoaded={(inv) => {
          const patch = {
            invoice: inv._id,
            invoiceNumber: inv.invoiceNumber,
            invoiceStatus: inv.status,
            invoiceIssuedAt: inv.issuedAt,
            invoiceGenerationError: '',
          };
          setSelectedOrder((prev) =>
            prev && prev._id === invoiceModal.orderId ? { ...prev, ...patch } : prev
          );
          setOrders((prev) =>
            prev.map((o) => (o._id === invoiceModal.orderId ? { ...o, ...patch } : o))
          );
        }}
      />
    </div>
  );
}
