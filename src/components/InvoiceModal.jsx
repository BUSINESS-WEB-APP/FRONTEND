import { useEffect, useRef, useState } from 'react';
import { Download, Printer, X, FileText, RefreshCw } from 'lucide-react';
import api, { formatINR } from '../api/client';

function formatInvoiceDate(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function formatMoneyDecimals(val) {
  const num = Number(val || 0);
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function downloadInvoicePdf(orderId, fallbackName = 'REDVEIN-Invoice') {
  const response = await api.get(`/invoices/order/${orderId}/pdf`, {
    responseType: 'blob',
  });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const disposition = response.headers?.['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || `${String(fallbackName).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export function printInvoiceElement(containerEl, title = 'REDVEIN Invoice') {
  if (!containerEl) return;
  const win = window.open('', '_blank', 'width=900,height=1050');
  if (!win) {
    window.print();
    return;
  }

  const styles = `
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 24px; background: #fff; font-family: Arial, Helvetica, sans-serif; color: #0E0E0E; }
    @page { size: A4; margin: 10mm; }
    .inv-sheet { width: 100%; max-width: 790px; margin: 0 auto; background: #fff; border: 1px solid #e4e4e7; border-radius: 10px; overflow: hidden; }
    .inv-header { background: #0E0E0E !important; border-bottom: 4px solid #8B0E18 !important; color: #fff; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .inv-brand { font-size: 24px; font-weight: 800; letter-spacing: 0.08em; color: #fff; }
    .inv-brand span { color: #E04B56; }
    .inv-sub { font-size: 11px; color: #D4D4D8; margin-top: 4px; }
    .inv-right { text-align: right; }
    .inv-kicker { font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #A1A1AA; font-weight: 700; }
    .inv-num { font-size: 18px; font-weight: 800; color: #fff; margin-top: 2px; }
    .inv-meta { font-size: 11px; color: #D4D4D8; margin-top: 2px; }
    .inv-body { padding: 26px 28px; }
    .inv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 20px; }
    .inv-card { background: #FAFAFA !important; border: 1px solid #E4E4E7; border-radius: 8px; padding: 14px; font-size: 12px; }
    .inv-card-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #71717A; margin-bottom: 6px; }
    .inv-row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #E4E4E7; font-size: 11.5px; }
    .inv-row:last-child { border-bottom: none; }
    .inv-table-wrap { border: 1px solid #E4E4E7; border-radius: 8px; overflow: hidden; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    thead tr { background: #F4F4F5 !important; border-bottom: 1px solid #E4E4E7; text-transform: uppercase; font-size: 10.5px; color: #3F3F46; }
    th, td { padding: 10px 12px; text-align: left; }
    tbody tr { border-bottom: 1px solid #E4E4E7; }
    tbody tr:last-child { border-bottom: none; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .inv-bottom { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; }
    .inv-note { font-size: 11.5px; color: #52525B; max-width: 340px; line-height: 1.5; }
    .inv-totals { width: 270px; background: #FAFAFA !important; border: 1px solid #E4E4E7; border-radius: 8px; padding: 14px; font-size: 12px; }
    .inv-tot-line { display: flex; justify-content: space-between; margin-bottom: 6px; color: #3F3F46; }
    .inv-tot-grand { display: flex; justify-content: space-between; border-top: 1px solid #D4D4D8; padding-top: 8px; margin-top: 8px; font-size: 14px; font-weight: 800; }
    .inv-footer { border-top: 1px solid #E4E4E7; margin-top: 22px; padding-top: 12px; display: flex; justify-content: space-between; font-size: 11px; color: #71717A; }
    .badge { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 10px; font-weight: 700; }
  `;

  win.document.write(`<!DOCTYPE html><html><head><title>${title}</title><style>${styles}</style></head><body>${containerEl.innerHTML}</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 250);
}

export default function InvoiceModal({
  open,
  orderId,
  initialAutoPrint = false,
  onClose,
  onToast,
  onLoaded,
}) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const printAreaRef = useRef(null);
  const autoPrintedRef = useRef(false);

  const loadInvoice = async () => {
    if (!orderId) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await api.get(`/invoices/order/${orderId}`);
      setInvoice(data.invoice);
      if (onLoaded && data.invoice) onLoaded(data.invoice);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load invoice');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    autoPrintedRef.current = false;
    if (open && orderId) {
      loadInvoice();
    } else {
      setInvoice(null);
      setErrorMsg('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, orderId]);

  useEffect(() => {
    if (open && initialAutoPrint && invoice && !autoPrintedRef.current && printAreaRef.current) {
      autoPrintedRef.current = true;
      setTimeout(() => {
        printInvoiceElement(printAreaRef.current, `REDVEIN Invoice ${invoice.invoiceNumber}`);
      }, 150);
    }
  }, [open, initialAutoPrint, invoice]);

  if (!open) return null;

  const handleDownloadPdf = async () => {
    if (!invoice) return;
    setDownloading(true);
    try {
      await downloadInvoicePdf(orderId, invoice.invoiceNumber || invoice.orderNumber);
      onToast?.(`Downloaded ${invoice.invoiceNumber}.pdf`);
    } catch (err) {
      onToast?.(err.response?.data?.message || 'Failed to download PDF', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    if (!invoice || !printAreaRef.current) return;
    printInvoiceElement(printAreaRef.current, `REDVEIN Invoice ${invoice.invoiceNumber}`);
  };

  const addr = invoice?.customer?.shippingAddress || {};
  const pricing = invoice?.pricing || {};
  const payStatus = String(invoice?.payment?.status || 'paid').toUpperCase();
  const invStatus = String(invoice?.status || 'issued').toUpperCase();
  const isBadStatus = ['CANCELLED', 'REFUNDED', 'FAILED'].includes(invStatus) || ['REFUNDED', 'FAILED'].includes(payStatus);

  return (
    <div className="fixed inset-0 z-[110] bg-black/70 flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto">
      <div className="bg-[#F4F4F5] border border-black/15 w-full max-w-4xl max-h-[94dvh] flex flex-col shadow-2xl rounded-xl overflow-hidden">
        {/* Top Modal Action Bar */}
        <div className="bg-[#0E0E0E] text-white px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-4 h-4 text-[#E04B56] shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-widest text-[#E04B56] font-bold">
                Invoice Preview
              </p>
              <h2 className="text-sm font-bold truncate">
                {invoice ? `${invoice.invoiceNumber} • Order #${invoice.orderNumber}` : 'Loading Invoice...'}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {invoice && (
              <>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="min-h-[36px] rounded-full border border-white/25 bg-white/10 text-white px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-white hover:text-[#0E0E0E] transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloading}
                  className="min-h-[36px] rounded-full bg-[#8B0E18] text-white px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-[#a61420] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloading ? 'Preparing PDF...' : 'Download PDF'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice modal"
              className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Sheet Preview */}
        <div className="p-3 sm:p-6 overflow-y-auto flex-1">
          {loading ? (
            <div className="bg-white border border-black/10 rounded-xl p-12 text-center text-xs text-[#52525B]">
              Loading invoice document...
            </div>
          ) : errorMsg ? (
            <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-3">
              <p className="text-xs font-semibold text-[#8B0E18]">{errorMsg}</p>
              <button
                type="button"
                onClick={loadInvoice}
                className="rounded-full bg-[#0E0E0E] text-white px-4 py-2 text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            </div>
          ) : invoice ? (
            <div ref={printAreaRef}>
              {/* Finalized Obsidian Editorial Template (Non-GST, No Tagline, WhatsApp Number) */}
              <div className="inv-sheet bg-white rounded-xl overflow-hidden border border-zinc-200 shadow-lg text-[#0E0E0E]">
                {/* Header */}
                <div
                  style={{ background: '#0E0E0E', borderBottom: '4px solid #8B0E18' }}
                  className="inv-header px-6 sm:px-8 py-6 text-white flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="inv-brand text-2xl font-bold tracking-wider">
                      REDVEIN<span className="text-[#E04B56]">®</span>
                    </div>
                    <p className="inv-sub text-xs text-zinc-300 mt-1">
                      {invoice.storeDetails?.address || 'Pudukkottai, Tamil Nadu, India'} &bull; WhatsApp:{' '}
                      {invoice.storeDetails?.whatsapp || '+91 9677493165'}
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {invoice.storeDetails?.email || 'redvein.co@gmail.com'}
                    </p>
                  </div>
                  <div className="inv-right text-left sm:text-right">
                    <div className="inv-kicker text-[11px] uppercase tracking-widest text-zinc-400 font-semibold">
                      Retail Invoice (Non-GST)
                    </div>
                    <div className="inv-num text-lg font-bold text-white">{invoice.invoiceNumber}</div>
                    <div className="inv-meta text-xs text-zinc-300 mt-0.5">
                      Order #{invoice.orderNumber} &bull; {formatInvoiceDate(invoice.issuedAt)}
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="inv-body p-6 sm:p-8 space-y-6">
                  <div className="inv-grid grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="inv-card border border-zinc-200 rounded-lg p-4 bg-zinc-50">
                      <div className="inv-card-title text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                        Billed &amp; Shipped To
                      </div>
                      <div className="text-sm font-bold text-zinc-900">
                        {addr.fullName || invoice.customer?.name}
                      </div>
                      <p className="text-xs text-zinc-700 mt-1 leading-relaxed break-words">
                        {[addr.line1, addr.line2].filter(Boolean).join(', ')}
                        <br />
                        {addr.city}
                        {addr.city && addr.state ? ', ' : ''}
                        {addr.state}
                        {addr.pincode ? ` - ${addr.pincode}` : ''}
                        {addr.country ? `, ${addr.country}` : ''}
                        <br />
                        Phone: {invoice.customer?.phone || addr.phone || '-'}
                        <br />
                        Email: {invoice.customer?.email || '-'}
                      </p>
                    </div>

                    <div className="inv-card border border-zinc-200 rounded-lg p-4 bg-zinc-50 flex flex-col justify-between gap-2">
                      <div>
                        <div className="inv-card-title text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                          Payment &amp; Invoice Status
                        </div>
                        <div className="inv-row flex items-center justify-between text-xs py-1.5 border-b border-zinc-200 gap-2">
                          <span className="text-zinc-600">Payment Method</span>
                          <span className="font-semibold text-zinc-900">
                            {invoice.payment?.method === 'cod' ? 'Cash on Delivery' : 'Razorpay (Online)'}
                          </span>
                        </div>
                        <div className="inv-row flex items-center justify-between text-xs py-1.5 border-b border-zinc-200 gap-2">
                          <span className="text-zinc-600">Payment ID</span>
                          <span className="font-mono text-zinc-900 truncate max-w-[190px]">
                            {invoice.payment?.razorpayPaymentId || '-'}
                          </span>
                        </div>
                        <div className="inv-row flex items-center justify-between text-xs py-1.5 border-b border-zinc-200 gap-2">
                          <span className="text-zinc-600">Payment Status</span>
                          <span
                            className="badge font-bold px-2.5 py-0.5 rounded-full text-[11px]"
                            style={{
                              background: payStatus === 'PAID' ? '#DCFCE7' : '#FEE2E2',
                              color: payStatus === 'PAID' ? '#166534' : '#991B1B',
                            }}
                          >
                            {payStatus}
                          </span>
                        </div>
                        <div className="inv-row flex items-center justify-between text-xs pt-1.5 gap-2">
                          <span className="text-zinc-600">Invoice Status</span>
                          <span
                            className="badge font-bold px-2.5 py-0.5 rounded-full text-[11px]"
                            style={{
                              background: isBadStatus ? '#FEE2E2' : '#DCFCE7',
                              color: isBadStatus ? '#991B1B' : '#166534',
                            }}
                          >
                            {invStatus}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Item Table */}
                  <div className="inv-table-wrap overflow-x-auto border border-zinc-200 rounded-lg">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr
                          style={{ background: '#F4F4F5' }}
                          className="text-[11px] uppercase tracking-wider text-zinc-700 border-b border-zinc-200"
                        >
                          <th className="py-3 px-4 font-bold">Item Description</th>
                          <th className="py-3 px-3 font-bold">Variant</th>
                          <th className="py-3 px-3 font-bold text-center">Qty</th>
                          <th className="py-3 px-3 font-bold text-right">Unit Price</th>
                          <th className="py-3 px-4 font-bold text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 text-xs">
                        {(invoice.items || []).map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-zinc-900 uppercase">{item.name}</div>
                              <div className="text-[11px] text-zinc-500">SKU: {item.sku || '-'}</div>
                            </td>
                            <td className="py-3.5 px-3 text-zinc-700">
                              Size: {item.size || '-'} &bull; {item.color || '-'}
                            </td>
                            <td className="py-3.5 px-3 text-center font-semibold text-zinc-900 tabular-nums">
                              {item.quantity}
                            </td>
                            <td className="py-3.5 px-3 text-right text-zinc-700 tabular-nums">
                              {formatMoneyDecimals(item.price)}
                            </td>
                            <td className="py-3.5 px-4 text-right font-bold text-zinc-900 tabular-nums">
                              {formatMoneyDecimals(item.lineTotal ?? item.price * item.quantity)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Bottom Exchange Notes + Totals Box */}
                  <div className="inv-bottom flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 pt-1">
                    <div className="inv-note text-xs text-zinc-600 max-w-sm space-y-1.5">
                      <div className="font-bold text-zinc-900">Exchange &amp; Care Notes</div>
                      <p>{invoice.exchangePolicyNote}</p>
                      <p className="font-semibold text-zinc-800">
                        WhatsApp Support: {invoice.storeDetails?.whatsapp || '+91 9677493165'}
                      </p>
                    </div>

                    <div className="inv-totals w-full sm:w-72 border border-zinc-200 rounded-lg p-4 space-y-2 text-xs bg-zinc-50">
                      <div className="inv-tot-line flex justify-between text-zinc-700">
                        <span>Subtotal</span>
                        <span className="tabular-nums">{formatMoneyDecimals(pricing.subtotal)}</span>
                      </div>
                      {Number(pricing.discountAmount) > 0 && (
                        <div className="inv-tot-line flex justify-between text-emerald-700 font-semibold">
                          <span>Discount {pricing.couponCode ? `(${pricing.couponCode})` : ''}</span>
                          <span className="tabular-nums">- {formatMoneyDecimals(pricing.discountAmount)}</span>
                        </div>
                      )}
                      <div className="inv-tot-line flex justify-between text-zinc-700">
                        <span>Shipping Fee</span>
                        <span className="tabular-nums">
                          {Number(pricing.shippingFee || 0) === 0
                            ? 'FREE'
                            : formatMoneyDecimals(pricing.shippingFee)}
                        </span>
                      </div>
                      {Number(pricing.taxAmount) > 0 && (
                        <div className="inv-tot-line flex justify-between text-zinc-700">
                          <span>Tax</span>
                          <span className="tabular-nums">{formatMoneyDecimals(pricing.taxAmount)}</span>
                        </div>
                      )}
                      <div className="inv-tot-grand border-t border-zinc-300 pt-2 flex justify-between items-center text-sm font-bold text-zinc-900">
                        <span>
                          {invStatus === 'REFUNDED'
                            ? 'Total (Refunded)'
                            : invStatus === 'CANCELLED'
                            ? 'Total (Cancelled)'
                            : 'Total Paid'}
                        </span>
                        <span style={{ color: '#8B0E18' }} className="tabular-nums">
                          {formatINR(pricing.totalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="inv-footer border-t border-zinc-200 pt-4 flex flex-wrap justify-between items-center gap-2 text-[11px] text-zinc-500">
                    <span>Thank you for wearing REDVEIN®.</span>
                    <span>Computer-generated non-GST retail invoice &bull; No signature required</span>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
