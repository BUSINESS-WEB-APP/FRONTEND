import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, Truck, CheckCircle2, Clock } from 'lucide-react';
import api, { formatINR, resolveImageUrl, setPageSEO } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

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
    <div className="max-w-4xl mx-auto px-4 lg:px-8 py-12">
      <div className="border-b border-black/15 pb-5 mb-8">
        <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">
          SHIPMENT TRACKER
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase mt-1">
          Track Your Order
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-black/15 p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end mb-8"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-mono uppercase font-bold mb-1.5">Order Number *</label>
          <input
            required
            placeholder="E.G. RF-261205-2088"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 text-xs font-mono uppercase focus:border-[#0E0E0E] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-mono uppercase font-bold mb-1.5">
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
            className="w-full rounded-full bg-[#0E0E0E] text-white py-2.5 px-4 text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#3A3A3A] transition-colors cursor-pointer"
          >
            <PackageSearch className="w-3.5 h-3.5" /> Track
          </button>
        </div>
      </form>

      {order && (
        <div className="bg-white border border-black p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/15 pb-5">
            <div>
              <p className="text-xs font-mono text-black/55">ORDER #{order.orderNumber}</p>
              <h2 className="font-display text-2xl font-extrabold uppercase mt-0.5">
                Status: {order.orderStatus.replace(/_/g, ' ')}
              </h2>
            </div>
            <div className="text-right font-mono text-xs">
              <p className="text-black/60">CARRIER: {order.trackingDetails?.carrier || 'REDVEIN Express'}</p>
              <p className="font-bold">AWB: {order.trackingDetails?.trackingNumber || 'Pending'}</p>
            </div>
          </div>

          {/* Progress Stepper */}
          {!['cancelled', 'return_requested', 'returned'].includes(order.orderStatus) && (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              {STEPS.map((st, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div
                    key={st}
                    className={`p-3 border text-center font-mono text-[10px] uppercase ${
                      done ? 'bg-[#0E0E0E] text-white border-black font-bold' : 'bg-[#F6F6F4] text-black/40 border-black/15'
                    }`}
                  >
                    {done ? <CheckCircle2 className="w-4 h-4 mx-auto mb-1" /> : <Clock className="w-4 h-4 mx-auto mb-1" />}
                    {st.replace(/_/g, ' ')}
                  </div>
                );
              })}
            </div>
          )}

          {/* Timeline */}
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-widest mb-3 flex items-center gap-2">
              <Truck className="w-4 h-4" /> Shipment Timeline
            </h3>
            <div className="space-y-3 border-l-2 border-black pl-4">
              {(order.trackingDetails?.history || [])
                .slice()
                .reverse()
                .map((h, i) => (
                  <div key={i} className="text-xs font-mono">
                    <p className="font-bold uppercase">{h.status.replace(/_/g, ' ')}</p>
                    <p className="text-black/70">{h.note}</p>
                    <p className="text-[10px] text-black/45">
                      {new Date(h.timestamp).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
            </div>
          </div>

          {/* Items */}
          <div className="border-t border-black/15 pt-5">
            <h3 className="text-xs font-mono font-bold uppercase tracking-widest mb-3">
              Items in Shipment
            </h3>
            <div className="divide-y divide-black/10">
              {order.items.map((it, i) => (
                <div key={i} className="py-3 flex items-center gap-4">
                  <img
                    src={resolveImageUrl(it.image)}
                    alt={it.name}
                    className="w-14 h-16 object-cover bg-neutral-100"
                  />
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase">{it.name}</p>
                    <p className="text-[11px] font-mono text-black/60">
                      {it.size} / {it.color} × {it.quantity}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold">{formatINR(it.price * it.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-mono text-sm font-bold border-t border-black/15 pt-3 mt-2">
              <span>TOTAL</span>
              <span>{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
