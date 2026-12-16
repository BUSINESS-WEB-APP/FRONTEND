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
    <div className="max-w-2xl mx-auto px-4 py-16">
      <div className="bg-white border border-black/20 p-8 sm:p-10 text-center">
        <div className="w-16 h-16 bg-[#0E0E0E] text-white flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <p className="text-xs font-mono uppercase tracking-widest text-black/60">ORDER CONFIRMED</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase mt-1">
          Thank You For Your Drop
        </h1>
        <p className="font-mono text-sm mt-3 bg-[#FAFAFA] border border-black/15 py-2.5 px-4 inline-block">
          ORDER NUMBER: <span className="font-bold">{orderNumber}</span>
        </p>

        {order && (
          <div className="mt-7 text-left border-t border-black/15 pt-5 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-black/60">CUSTOMER</span>
              <span className="font-bold">{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-black/60">EMAIL</span>
              <span>{order.customerEmail}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-black/60">PAYMENT</span>
              <span className="uppercase font-bold">
                {order.paymentMethod} ({order.paymentStatus})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-black/60">TOTAL PAID</span>
              <span className="font-bold text-sm">{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to={`/track-order?orderNumber=${orderNumber}&email=${encodeURIComponent(order?.customerEmail || '')}`}
            className="rounded-full bg-[#0E0E0E] text-white px-6 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center gap-2 hover:bg-[#3A3A3A] transition-colors"
          >
            <PackageSearch className="w-4 h-4" /> Track Order
          </Link>
          <Link
            to="/shop"
            className="rounded-full border border-black/25 px-6 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center gap-2 hover:border-[#0E0E0E] hover:bg-black/5 transition-colors"
          >
            Continue Shopping <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
