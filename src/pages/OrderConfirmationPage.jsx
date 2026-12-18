import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, PackageSearch, ArrowRight } from 'lucide-react';
import { formatINR, setPageSEO } from '../api/client';

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const { state } = useLocation();
  const order = state?.order;

  useEffect(() => {
    setPageSEO(`Order Confirmed ${orderNumber} | REDVEIN`);
  }, [orderNumber]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 sm:py-14">
      <div className="bg-white rounded-2xl border border-black/10 p-7 sm:p-10 text-center shadow-[0_24px_60px_-28px_rgba(14,14,14,0.14)]">
        <div className="w-16 h-16 rounded-full bg-[#0E0E0E] text-[#E04B56] flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#8B0E18] font-bold">
          Order Confirmed
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-black uppercase tracking-tight mt-1 text-[#0E0E0E]">
          Thank You For Your Order
        </h1>
        <p className="font-mono text-xs sm:text-sm mt-4 rounded-full bg-[#F4F4F5] border border-black/10 py-2 px-5 inline-block text-[#0E0E0E]">
          ORDER NUMBER: <span className="font-bold">{orderNumber}</span>
        </p>

        {order && (
          <div className="mt-7 text-left rounded-xl bg-[#FAFAFA] border border-black/10 p-5 space-y-2.5 text-xs font-mono">
            <div className="flex justify-between gap-4">
              <span className="text-[#52525B]">CUSTOMER</span>
              <span className="font-bold text-[#0E0E0E]">{order.customerName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#52525B]">EMAIL</span>
              <span className="text-[#0E0E0E] truncate">{order.customerEmail}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#52525B]">PAYMENT</span>
              <span className="uppercase font-bold text-[#0E0E0E]">
                {order.paymentMethod} ({order.paymentStatus})
              </span>
            </div>
            <div className="flex justify-between gap-4 border-t border-black/10 pt-2.5">
              <span className="text-[#52525B] font-bold">TOTAL PAID</span>
              <span className="font-bold text-sm text-[#0E0E0E]">{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to={`/track-order?orderNumber=${orderNumber}&email=${encodeURIComponent(order?.customerEmail || '')}`}
            className="rounded-full bg-[#0E0E0E] text-white px-6 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center gap-2 hover:bg-[#8B0E18] transition-colors"
          >
            <PackageSearch className="w-4 h-4" /> Track Order
          </Link>
          <Link
            to="/shop"
            className="rounded-full border border-black/25 bg-white text-[#0E0E0E] px-6 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center gap-2 hover:border-[#0E0E0E] hover:bg-black/5 transition-colors"
          >
            Continue Shopping <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
