import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, Truck, CheckCircle2, Clock } from 'lucide-react';
import api, { formatINR, resolveImageUrl, setPageSEO } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { renderBrandText } from '../components/BrandLogo';

const STEPS = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderNumber') || '');
  const [email, setEmail] = useState(searchParams.get('email') || user?.email || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setPageSEO('Track Order | REDVEIN', 'Real-time shipment tracking for your REDVEIN order.');
  }, []);

  const fetchOrder = async (ordNo, mail) => {
    if (!ordNo.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.get(
        `/orders/track/${encodeURIComponent(ordNo.trim())}?email=${encodeURIComponent(mail.trim())}`
      );
      setOrder(data.order);
    } catch (err) {
      setOrder(null);
      showToast(err.response?.data?.message || 'Order not found', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qOrd = searchParams.get('orderNumber');
    const qMail = searchParams.get('email') || user?.email || '';
    if (qOrd) {
      setOrderNumber(qOrd);
      if (qMail) setEmail(qMail);
      fetchOrder(qOrd, qMail);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, user]);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchOrder(orderNumber, email);
  };

  const currentIdx = order ? STEPS.indexOf(order.orderStatus) : -1;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
      <section className="rounded-2xl bg-[#0E0E0E] text-white border border-black/20 px-6 py-5 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_16px_40px_-24px_rgba(14,14,14,0.3)]">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[1.5px] bg-[#E04B56]" />
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#E04B56] font-bold">
              Shipment Tracker
            </span>
          </div>
          <h1 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide leading-tight text-white">
            Track Your Order
          </h1>
          <p className="text-xs sm:text-sm text-white/75 max-w-lg leading-relaxed">
            Enter your order number and checkout email to check live dispatch and delivery updates.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-4 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-white/85 shrink-0 self-start sm:self-auto">
          <Truck className="w-3.5 h-3.5 text-[#E04B56]" /> Real-Time Status
        </span>
      </section>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-black/10 p-6 sm:p-7 shadow-[0_20px_50px_-28px_rgba(14,14,14,0.08)] grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-5">
          <label className="block text-[10px] font-mono uppercase font-bold tracking-wider text-[#3F3F46] mb-1.5">
            Order Number *
          </label>
          <input
            required
            placeholder="E.G. RV-261205-2088"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-xs font-mono uppercase focus:border-[#0E0E0E] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-[10px] font-mono uppercase font-bold tracking-wider text-[#3F3F46] mb-1.5">
            Checkout Email {!user && '*'}
          </label>
          <input
            type="email"
            required={!user}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-xs font-mono focus:border-[#0E0E0E] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#0E0E0E] text-white py-2.5 px-4 text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#8B0E18] transition-colors cursor-pointer"
          >
            <PackageSearch className="w-3.5 h-3.5" /> {loading ? 'Checking...' : 'Track'}
          </button>
        </div>
      </form>

      {order && (
        <div className="bg-white rounded-2xl border border-black/10 p-6 sm:p-8 shadow-[0_20px_50px_-28px_rgba(14,14,14,0.08)] space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#52525B]">
                Order #{order.orderNumber}
              </p>
              <h2 className="font-display text-2xl font-extrabold uppercase mt-0.5 text-[#0E0E0E]">
                Status: {order.orderStatus.replace(/_/g, ' ')}
              </h2>
            </div>
            <div className="text-left sm:text-right font-mono text-xs">
              <p className="text-[#52525B]">
                CARRIER:{' '}
                {renderBrandText(order.trackingDetails?.carrier || 'REDVEIN Express', {
                  variant: 'dark',
                  className: 'text-[0.92em] tracking-[0.1em]',
                })}
              </p>
              <p className="font-bold text-[#0E0E0E] mt-0.5">
                AWB: {order.trackingDetails?.trackingNumber || 'Pending'}
              </p>
            </div>
          </div>

          {/* Progress Stepper */}
          {!['cancelled', 'return_requested', 'returned'].includes(order.orderStatus) && (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
              {STEPS.map((st, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div
                    key={st}
                    className={`rounded-xl p-3 border text-center font-mono text-[10px] uppercase transition-colors ${
                      done
                        ? 'bg-[#0E0E0E] text-white border-[#0E0E0E] font-bold'
                        : 'bg-[#FAFAFA] text-black/45 border-black/10'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 mx-auto mb-1 text-[#E04B56]" />
                    ) : (
                      <Clock className="w-4 h-4 mx-auto mb-1" />
                    )}
                    {st.replace(/_/g, ' ')}
                  </div>
                );
              })}
            </div>
          )}

          {/* Timeline */}
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-widest mb-3 flex items-center gap-2 text-[#0E0E0E]">
              <Truck className="w-4 h-4 text-[#8B0E18]" /> Shipment Timeline
            </h3>
            <div className="space-y-3 border-l-2 border-[#0E0E0E] pl-4">
              {(order.trackingDetails?.history || [])
                .slice()
                .reverse()
                .map((h, i) => (
                  <div key={i} className="text-xs font-mono">
                    <p className="font-bold uppercase text-[#0E0E0E]">{h.status.replace(/_/g, ' ')}</p>
                    <p className="text-[#3F3F46]">{h.note}</p>
                    <p className="text-[10px] text-[#71717A] mt-0.5">
                      {new Date(h.timestamp).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
            </div>
          </div>

          {/* Items */}
          <div className="border-t border-black/10 pt-5">
            <h3 className="text-xs font-mono font-bold uppercase tracking-widest mb-3 text-[#0E0E0E]">
              Items in Shipment
            </h3>
            <div className="divide-y divide-black/10">
              {order.items.map((it, i) => (
                <div key={i} className="py-3 flex items-center gap-4">
                  <img
                    src={resolveImageUrl(it.image)}
                    alt={it.name}
                    className="w-14 h-16 rounded-lg object-contain object-center p-0.5 bg-[#FAFAFA]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold uppercase text-[#0E0E0E] truncate">{it.name}</p>
                    <p className="text-[11px] font-mono text-[#52525B]">
                      {it.size} / {it.color} × {it.quantity}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#0E0E0E]">
                    {formatINR(it.price * it.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-mono text-sm font-bold border-t border-black/10 pt-3 mt-2 text-[#0E0E0E]">
              <span>TOTAL</span>
              <span>{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
