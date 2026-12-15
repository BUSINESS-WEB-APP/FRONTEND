import { useEffect, useState } from 'react';
import { Search, Eye, X, UserCheck, UserX, Download } from 'lucide-react';
import api, { cachedGet, formatINR, getCachedSnapshot, invalidateApiCache, setPageSEO } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { exportToExcel } from '../../utils/excelExport';

const DEFAULT_CUSTOMERS_URL = '/admin/customers?search=';

export default function AdminCustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState(
    () => getCachedSnapshot(DEFAULT_CUSTOMERS_URL)?.customers || []
  );
  const [loading, setLoading] = useState(() => !getCachedSnapshot(DEFAULT_CUSTOMERS_URL));
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState(null);
  const [exporting, setExporting] = useState(false);

  const loadCustomers = async (force = false) => {
    const url = `/admin/customers?search=${encodeURIComponent(search)}`;
    const snap = !force ? getCachedSnapshot(url) : null;
    if (!snap) setLoading(true);
    try {
      const data = await cachedGet(url, { ttlMs: 30000, force });
      setCustomers(data.customers || []);
    } catch {
      showToast('Failed to load customers', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Customer Management | REDVEIN Admin');
    if (!search.trim()) {
      loadCustomers(false);
      return;
    }
    const t = setTimeout(() => {
      loadCustomers(false);
    }, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const toggleStatus = async (id) => {
    try {
      const { data } = await api.patch(`/admin/customers/${id}/toggle`);
      setCustomers((prev) =>
        prev.map((c) => (c._id === id ? { ...c, isActive: data.customer.isActive } : c))
      );
      invalidateApiCache('/admin/customers');
      showToast(`Customer ${data.customer.isActive ? 'activated' : 'disabled'}`);
    } catch {
      showToast('Failed to update customer', 'error');
    }
  };

  const inspectCustomer = async (id) => {
    try {
      const { data } = await api.get(`/admin/customers/${id}`);
      setDetail(data);
    } catch {
      showToast('Could not load customer history', 'error');
    }
  };

  const handleExportExcel = async () => {
    if (!customers.length) {
      showToast('No customers to export', 'info');
      return;
    }
    setExporting(true);
    try {
      const rows = customers.map((c) => {
        const defAddr = c.addresses?.find((a) => a.isDefault) || c.addresses?.[0];
        return {
          Name: c.name || '',
          Email: c.email || '',
          Phone: c.phone || '',
          Orders: c.orderCount || 0,
          'Total Spent (INR)': Number(c.totalSpent || 0),
          Status: c.isActive ? 'Active' : 'Blocked',
          'Default Address': defAddr
            ? `${defAddr.line1}${defAddr.line2 ? `, ${defAddr.line2}` : ''}, ${defAddr.city}, ${defAddr.state} - ${defAddr.pincode}`
            : '',
          'Joined Date': c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '',
        };
      });
      await exportToExcel({
        rows,
        sheetName: 'Customers',
        filename: `redvein-customers-${new Date().toISOString().slice(0, 10)}.xlsx`,
      });
      showToast(`Exported ${rows.length} customer(s) to Excel`);
    } catch {
      showToast('Failed to export customers', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#5C5753]">CRM</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#0E0E0E]">
            Customer Management
          </h1>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="flex items-center border border-black/15 bg-white px-3 min-h-[40px] w-full sm:w-64">
            <Search className="w-4 h-4 text-[#5C5753] mr-2 shrink-0" />
            <input
              placeholder="Search name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="text-xs focus:outline-none w-full min-w-0 py-2 text-[#0E0E0E]"
            />
          </div>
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

      {loading && customers.length === 0 && (
        <div className="bg-white border border-black/10 p-6 space-y-3 animate-pulse">
          <div className="h-4 w-56 bg-black/10 rounded" />
          <div className="h-10 w-full bg-black/5 rounded" />
          <div className="h-10 w-full bg-black/5 rounded" />
        </div>
      )}

      {/* Mobile Cards (< 768px) */}
      <div className="md:hidden space-y-3">
        {customers.length === 0 ? (
          <div className="bg-white border border-black/10 p-6 text-center text-xs text-[#5C5753]">
            No customers matching search.
          </div>
        ) : (
          customers.map((c) => (
            <div key={c._id} className="bg-white border border-black/10 p-4 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold uppercase text-[#0E0E0E] truncate">{c.name}</p>
                  <p className="text-[11px] text-[#5C5753] truncate">{c.email}</p>
                  <p className="text-[11px] text-[#3A3A3A] mt-0.5">{c.phone || 'No phone'}</p>
                </div>
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold uppercase shrink-0 ${
                    c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Blocked'}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-black/10 pt-2.5">
                <span className="text-[#5C5753]">
                  Orders: <strong className="text-[#0E0E0E]">{c.orderCount}</strong>
                </span>
                <span className="font-bold text-[#0E0E0E] tabular-nums">
                  {formatINR(c.totalSpent)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => inspectCustomer(c._id)}
                  className="min-h-[38px] border border-black/20 bg-[#F5EDE3] text-[#0E0E0E] font-semibold flex items-center justify-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> History
                </button>
                <button
                  type="button"
                  onClick={() => toggleStatus(c._id)}
                  className="min-h-[38px] border border-black/20 bg-white text-[#0E0E0E] font-semibold flex items-center justify-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                >
                  {c.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                  {c.isActive ? 'Block' : 'Activate'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop & Tablet Table (>= 768px) */}
      <div className="hidden md:block bg-white border border-black/10 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#F5EDE3] text-[#3A3A3A] border-b border-black/10 uppercase">
            <tr>
              <th className="p-3.5 text-left font-semibold">Customer</th>
              <th className="p-3.5 text-left font-semibold">Phone</th>
              <th className="p-3.5 text-center font-semibold">Orders</th>
              <th className="p-3.5 text-right font-semibold">Total Spent</th>
              <th className="p-3.5 text-center font-semibold">Status</th>
              <th className="p-3.5 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {customers.map((c) => (
              <tr key={c._id} className="hover:bg-[#F5EDE3]/50 transition-colors">
                <td className="p-3.5">
                  <p className="font-bold uppercase text-[#0E0E0E]">{c.name}</p>
                  <p className="text-[11px] text-[#5C5753]">{c.email}</p>
                </td>
                <td className="p-3.5 whitespace-nowrap">{c.phone || '-'}</td>
                <td className="p-3.5 text-center font-bold tabular-nums">{c.orderCount}</td>
                <td className="p-3.5 text-right font-bold tabular-nums whitespace-nowrap">
                  {formatINR(c.totalSpent)}
                </td>
                <td className="p-3.5 text-center whitespace-nowrap">
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                      c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Blocked'}
                  </span>
                </td>
                <td className="p-3.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => inspectCustomer(c._id)}
                      className="inline-flex items-center gap-1 border border-black/20 px-3 py-1.5 font-semibold hover:bg-[#0E0E0E] hover:text-[#F5EDE3] transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> History
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatus(c._id)}
                      className="inline-flex items-center gap-1 border border-black/20 px-3 py-1.5 font-semibold hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                    >
                      {c.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                      {c.isActive ? 'Block' : 'Activate'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detail && (
        <div className="fixed inset-0 z-[90] bg-black/65 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-black/15 max-w-2xl w-full max-h-[88dvh] flex flex-col shadow-2xl">
            <div className="p-4 bg-[#0E0E0E] text-white flex justify-between items-center shrink-0">
              <h3 className="font-display text-sm sm:text-base font-bold uppercase text-[#E04B56] truncate pr-2">
                {detail.customer.name} — Order History
              </h3>
              <button
                type="button"
                onClick={() => setDetail(null)}
                aria-label="Close history modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center hover:text-[#F5EDE3] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3 text-xs">
              {detail.orders.length === 0 ? (
                <p className="text-[#5C5753]">No orders placed by this customer yet.</p>
              ) : (
                detail.orders.map((o) => (
                  <div
                    key={o._id}
                    className="border border-black/15 p-3.5 flex flex-wrap justify-between items-center gap-2"
                  >
                    <div>
                      <p className="font-bold text-[#0E0E0E]">{o.orderNumber}</p>
                      <p className="text-[11px] text-[#5C5753]">
                        {new Date(o.createdAt).toLocaleDateString('en-IN')} • {o.items.length} item(s)
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#0E0E0E] tabular-nums">{formatINR(o.totalAmount)}</p>
                      <span className="inline-block bg-[#F5EDE3] border border-[#8B0E18]/40 px-2 py-0.5 text-[10px] uppercase font-bold mt-0.5">
                        {o.orderStatus}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
