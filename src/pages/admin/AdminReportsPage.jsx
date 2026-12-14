import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { cachedGet, formatINR, getCachedSnapshot, setPageSEO } from '../../api/client';

const REPORTS_URL = '/admin/reports';

export default function AdminReportsPage() {
  const [report, setReport] = useState(() => getCachedSnapshot(REPORTS_URL));

  useEffect(() => {
    setPageSEO('Reports & Analytics | RAWFORM® Admin');
    let active = true;
    cachedGet(REPORTS_URL, { ttlMs: 30000 })
      .then((data) => {
        if (active) setReport(data);
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, []);

  const exportCSV = () => {
    if (!report?.allOrders?.length) return;
    const headers = ['OrderNumber', 'Date', 'Customer', 'Email', 'PaymentMethod', 'PaymentStatus', 'OrderStatus', 'TotalAmount'];
    const lines = report.allOrders.map((o) =>
      [
        o.orderNumber,
        new Date(o.createdAt).toISOString().slice(0, 10),
        `"${o.customerName}"`,
        o.customerEmail,
        o.paymentMethod,
        o.paymentStatus,
        o.orderStatus,
        o.totalAmount,
      ].join(',')
    );
    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rawform-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!report) {
    return (
      <div className="space-y-5 animate-pulse" aria-busy="true">
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <div className="h-3 w-24 bg-black/10 rounded" />
            <div className="h-8 w-56 bg-black/10 rounded" />
          </div>
          <div className="h-10 w-40 bg-black/10" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-56 bg-white border border-black/10 p-6" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#777777]">Intelligence</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171717]">
            Reports &amp; Analytics
          </h1>
        </div>
        <button
          type="button"
          onClick={exportCSV}
          className="w-full sm:w-auto min-h-[40px] bg-[#171717] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#333333] transition-colors cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4 text-[#C6B69A]" /> Export Orders CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 text-xs">
        <div className="bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#171717] mb-4">
            Revenue by Category
          </h2>
          <div className="divide-y divide-black/10">
            {(report.categoryRevenue || []).map((c) => (
              <div key={c._id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-semibold uppercase text-[#171717] truncate">
                  {c._id} ({c.units} units)
                </span>
                <span className="font-bold text-[#171717] tabular-nums shrink-0">
                  {formatINR(c.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#171717] mb-4">
            Payment Method Split
          </h2>
          <div className="divide-y divide-black/10">
            {(report.paymentBreakdown || []).map((p) => (
              <div key={p._id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-semibold uppercase text-[#171717] truncate">
                  {p._id} ({p.count} orders)
                </span>
                <span className="font-bold text-[#171717] tabular-nums shrink-0">
                  {formatINR(p.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#171717] mb-4">
            Order Status Breakdown
          </h2>
          <div className="divide-y divide-black/10">
            {(report.statusBreakdown || []).map((s) => (
              <div key={s._id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="uppercase text-[#333333] truncate">
                  {s._id.replace(/_/g, ' ')} ({s.count})
                </span>
                <span className="font-bold text-[#171717] tabular-nums shrink-0">
                  {formatINR(s.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-black/10 p-4 sm:p-6 min-w-0">
          <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#171717] mb-4">
            Top Customers
          </h2>
          <div className="divide-y divide-black/10">
            {(report.topCustomers || []).map((cu) => (
              <div key={cu._id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold uppercase text-[#171717] truncate">{cu.name}</p>
                  <p className="text-[11px] text-[#777777] truncate">
                    {cu._id} • {cu.orders} orders
                  </p>
                </div>
                <span className="font-bold text-[#171717] tabular-nums shrink-0">
                  {formatINR(cu.spent)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
