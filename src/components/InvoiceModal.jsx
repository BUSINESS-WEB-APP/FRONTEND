import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Download, Printer, X, FileText, RefreshCw } from 'lucide-react';
import api, { formatINR } from '../api/client';
import { BrandWordmark, renderBrandText } from './BrandLogo';

const BASE_SHEET_WIDTH = 740;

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
    body { margin: 0; padding: 24px; background: #fff; font-family: 'Inter', Arial, Helvetica, sans-serif; color: #0E0E0E; }
    @page { size: A4; margin: 10mm; }
    .font-brand { font-family: 'Syncopate', 'Plus Jakarta Sans', sans-serif !important; }
    .inv-sheet { width: 100%; max-width: 790px; margin: 0 auto; background: #fff; border: 1px solid #e4e4e7; border-radius: 10px; overflow: hidden; }
    .inv-header { background: #0E0E0E !important; border-bottom: 4px solid #8B0E18 !important; color: #fff; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .inv-brand-wrap { display: inline-flex; align-items: flex-start; gap: 2px; font-family: 'Syncopate', sans-serif; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: #FAFAFA; font-size: 20px; }
    .inv-sub { font-size: 11px; color: #D4D4D8; margin-top: 6px; }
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

  const fontsLink =
    '<link rel="preconnect" href="https://fonts.googleapis.com" />' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />' +
    '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Syncopate:wght@700&display=swap" rel="stylesheet" />';

  win.document.write(
    `<!DOCTYPE html><html><head><title>${title}</title>${fontsLink}<style>${styles}</style></head><body>${containerEl.innerHTML}</body></html>`
  );
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 300);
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
  const [sheetMetrics, setSheetMetrics] = useState({ scale: 1, scaledHeight: null });

  const viewportRef = useRef(null);
  const sheetRef = useRef(null);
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

  // Fit full Obsidian Editorial invoice sheet cleanly within mobile/tablet viewports without horizontal or clipped scrolling
  useLayoutEffect(() => {
    if (!open || !invoice) return;

    const recalcScale = () => {
      const vp = viewportRef.current;
      const sheet = sheetRef.current;
      if (!vp || !sheet) return;

      const styles = window.getComputedStyle(vp);
      const padH = parseFloat(styles.paddingLeft || 0) + parseFloat(styles.paddingRight || 0);
      const padV = parseFloat(styles.paddingTop || 0) + parseFloat(styles.paddingBottom || 0);
      const availW = Math.max(260, vp.clientWidth - padH);
      const availH = Math.max(280, vp.clientHeight - padV);
      const naturalH = sheet.offsetHeight || 760;

      if (availW >= BASE_SHEET_WIDTH) {
        setSheetMetrics({ scale: 1, scaledHeight: null });
        return;
      }

      const scaleByWidth = availW / BASE_SHEET_WIDTH;
      // Fit vertically as well on mobile for typical 1-4 item orders so the entire invoice is visible at once
      const scaleByHeight = naturalH <= 1100 ? availH / naturalH : scaleByWidth;
      const nextScale = Math.max(0.32, Math.min(1, scaleByWidth, scaleByHeight));

      setSheetMetrics({
        scale: nextScale,
        scaledHeight: Math.ceil(naturalH * nextScale),
      });
    };

    recalcScale();
    const ro = new ResizeObserver(recalcScale);
    if (viewportRef.current) ro.observe(viewportRef.current);
    if (sheetRef.current) ro.observe(sheetRef.current);
    window.addEventListener('resize', recalcScale);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recalcScale);
    };
  }, [open, invoice]);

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
  const custPhone = invoice?.customer?.phone || addr.phone || '';
  const custEmail = invoice?.customer?.email || '';
  const isScaled = sheetMetrics.scale < 1;

  return (
    <div className="fixed inset-0 z-[110] bg-black/75 flex items-center justify-center p-1.5 sm:p-5 overflow-hidden">
      <div className="bg-[#F4F4F5] border border-black/15 w-full max-w-4xl max-h-[96dvh] flex flex-col shadow-2xl rounded-xl overflow-hidden">
        {/* Compact Single-Row Top Modal Action Bar */}
        <div className="bg-[#0E0E0E] text-white px-3 py-2.5 sm:px-6 sm:py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#E04B56] shrink-0" />
            <div className="min-w-0">
              <p className="hidden sm:block text-[10px] uppercase tracking-widest text-[#E04B56] font-bold">
                Invoice Preview
              </p>
              <h2 className="text-xs sm:text-sm font-bold truncate">
                {invoice ? invoice.invoiceNumber : 'Loading...'}
                {invoice?.orderNumber && (
                  <span className="hidden sm:inline font-normal text-white/75">
                    {' '}
                    • Order #{invoice.orderNumber}
                  </span>
                )}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {invoice && (
              <>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="h-8 sm:h-9 rounded-full border border-white/25 bg-white/10 text-white px-3 sm:px-3.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-white hover:text-[#0E0E0E] transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloading}
                  className="h-8 sm:h-9 rounded-full bg-[#8B0E18] text-white px-3 sm:px-4 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-[#a61420] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="sm:hidden">{downloading ? '...' : 'PDF'}</span>
                  <span className="hidden sm:inline">{downloading ? 'Preparing...' : 'Download PDF'}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice modal"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Auto-Fit Invoice Viewport */}
        <div ref={viewportRef} className="p-2 sm:p-5 overflow-y-auto overflow-x-hidden flex-1 flex justify-center items-start">
          {loading ? (
            <div className="bg-white border border-black/10 rounded-xl p-10 text-center text-xs text-[#52525B] w-full">
              Loading invoice document...
            </div>
          ) : errorMsg ? (
            <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-3 w-full">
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
            <div
              style={
                isScaled
                  ? {
                      width: `${Math.round(BASE_SHEET_WIDTH * sheetMetrics.scale)}px`,
                      height: sheetMetrics.scaledHeight ? `${sheetMetrics.scaledHeight}px` : 'auto',
                      position: 'relative',
                      flexShrink: 0,
                    }
                  : { width: '100%', maxWidth: `${BASE_SHEET_WIDTH}px` }
              }
            >
              <div
                ref={printAreaRef}
                style={
                  isScaled
                    ? {
                        width: `${BASE_SHEET_WIDTH}px`,
                        transform: `scale(${sheetMetrics.scale})`,
                        transformOrigin: 'top left',
                      }
                    : undefined
                }
              >
                {/* Finalized Obsidian Editorial Template (Matches Official Syncopate Brand Wordmark, Non-GST, No Tagline, WhatsApp) */}
                <div
                  ref={sheetRef}
                  className="inv-sheet bg-white rounded-xl overflow-hidden border border-zinc-200 shadow-lg text-[#0E0E0E]"
                >
                  {/* Header */}
                  <div
                    style={{ background: '#0E0E0E', borderBottom: '4px solid #8B0E18' }}
                    className="inv-header px-7 py-5 text-white flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="inv-brand-wrap inline-flex items-start gap-0.5">
                        <BrandWordmark
                          name="REDVEIN"
                          variant="light"
                          className="text-xl tracking-[0.2em]"
                        />
                        <span className="text-[11px] font-sans font-bold text-[#A1A1AA] leading-none mt-0.5">
                          ®
                        </span>
                      </div>
                      <p className="inv-sub text-xs text-zinc-300 mt-2">
                        {invoice.storeDetails?.address || 'Pudukkottai, Tamil Nadu, India'} &bull; WhatsApp:{' '}
                        {invoice.storeDetails?.whatsapp || '+91 9677493165'}
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {invoice.storeDetails?.email || 'redvein.co@gmail.com'}
                      </p>
                    </div>
                    <div className="inv-right text-right shrink-0">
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
                  <div className="inv-body p-6 space-y-5">
                    <div className="inv-grid grid grid-cols-2 gap-4">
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
                          {custPhone && (
                            <>
                              <br />
                              Phone: {custPhone}
                            </>
                          )}
                          {custEmail && (
                            <>
                              <br />
                              Email: {custEmail}
                            </>
                          )}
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
                            <span className="font-mono text-zinc-900 truncate max-w-[180px]">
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
                    <div className="inv-table-wrap border border-zinc-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr
                            style={{ background: '#F4F4F5' }}
                            className="text-[11px] uppercase tracking-wider text-zinc-700 border-b border-zinc-200"
                          >
                            <th className="py-2.5 px-4 font-bold">Item Description</th>
                            <th className="py-2.5 px-3 font-bold">Variant</th>
                            <th className="py-2.5 px-3 font-bold text-center">Qty</th>
                            <th className="py-2.5 px-3 font-bold text-right">Unit Price</th>
                            <th className="py-2.5 px-4 font-bold text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200 text-xs">
                          {(invoice.items || []).map((item, idx) => (
                            <tr key={idx}>
                              <td className="py-3 px-4">
                                <div className="font-bold text-zinc-900 uppercase">{item.name}</div>
                                <div className="text-[11px] text-zinc-500">SKU: {item.sku || '-'}</div>
                              </td>
                              <td className="py-3 px-3 text-zinc-700">
                                Size: {item.size || '-'} &bull; {item.color || '-'}
                              </td>
                              <td className="py-3 px-3 text-center font-semibold text-zinc-900 tabular-nums">
                                {item.quantity}
                              </td>
                              <td className="py-3 px-3 text-right text-zinc-700 tabular-nums">
                                {formatMoneyDecimals(item.price)}
                              </td>
                              <td className="py-3 px-4 text-right font-bold text-zinc-900 tabular-nums">
                                {formatMoneyDecimals(item.lineTotal ?? item.price * item.quantity)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Bottom Exchange Notes + Totals Box */}
                    <div className="inv-bottom flex justify-between items-end gap-6 pt-1">
                      <div className="inv-note text-xs text-zinc-600 max-w-sm space-y-1">
                        <div className="font-bold text-zinc-900">Exchange &amp; Care Notes</div>
                        <p>{invoice.exchangePolicyNote}</p>
                        <p className="font-semibold text-zinc-800">
                          WhatsApp Support: {invoice.storeDetails?.whatsapp || '+91 9677493165'}
                        </p>
                      </div>

                      <div className="inv-totals w-64 border border-zinc-200 rounded-lg p-3.5 space-y-1.5 text-xs bg-zinc-50 shrink-0">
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
                    <div className="inv-footer border-t border-zinc-200 pt-3.5 flex justify-between items-center gap-2 text-[11px] text-zinc-500">
                      <span>
                        {renderBrandText('Thank you for wearing REDVEIN®.', {
                          variant: 'dark',
                          className: 'text-[10px] tracking-[0.12em]',
                        })}
                      </span>
                      <span>Computer-generated non-GST retail invoice &bull; No signature required</span>
                    </div>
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
