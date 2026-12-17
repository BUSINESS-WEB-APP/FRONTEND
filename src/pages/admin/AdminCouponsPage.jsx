import { useEffect, useState } from 'react';
import { Plus, Trash2, X, Eye, Tag } from 'lucide-react';
import api, { cachedGet, formatINR, getCachedSnapshot, invalidateApiCache, setPageSEO } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';

const COUPONS_URL = '/coupons';

export default function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState(
    () => getCachedSnapshot(COUPONS_URL)?.coupons || []
  );
  const [loading, setLoading] = useState(() => !getCachedSnapshot(COUPONS_URL));
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [previewCoupon, setPreviewCoupon] = useState(null);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 999,
    maxDiscountAmount: '',
    usageLimit: '',
    expiresAt: '',
    isActive: true,
  });

  const load = async (force = false) => {
    try {
      const data = await cachedGet(COUPONS_URL, { ttlMs: 30000, force });
      setCoupons(data.coupons || []);
    } catch {
      showToast('Failed to load coupons', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Coupon Management | REDVEIN Admin');
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/coupons', {
        ...form,
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        expiresAt: form.expiresAt || null,
      });
      invalidateApiCache('/coupons');
      setModalOpen(false);
      await load(true);
      showToast('Coupon created');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create coupon', 'error');
    }
  };

  const toggleActive = async (c) => {
    await api.put(`/coupons/${c._id}`, { isActive: !c.isActive });
    invalidateApiCache('/coupons');
    await load(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/coupons/${deleteTarget._id}`);
      invalidateApiCache('/coupons');
      await load(true);
      setDeleteTarget(null);
      showToast('Coupon deleted', 'info');
    } catch {
      showToast('Failed to delete coupon', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">Promotions</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#0E0E0E]">
            Coupon Management
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="w-full sm:w-auto min-h-[40px] bg-[#0E0E0E] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#3A3A3A] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#E04B56]" /> Create Coupon
        </button>
      </div>

      {/* Mobile Cards (< 768px) */}
      <div className="md:hidden space-y-3">
        {loading && coupons.length === 0 ? (
          <div className="bg-white border border-black/10 p-6 text-center text-xs text-[#52525B]">
            Loading coupons...
          </div>
        ) : coupons.length === 0 ? (
          <div className="bg-white border border-black/10 p-6 text-center text-xs text-[#52525B]">
            No coupons created yet.
          </div>
        ) : (
          coupons.map((c) => (
          <div key={c._id} className="bg-white border border-black/10 p-4 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-sm text-[#0E0E0E]">{c.code}</p>
                <p className="text-[11px] text-[#52525B]">{c.description}</p>
              </div>
              <span className="font-bold text-sm text-[#0E0E0E] shrink-0">
                {c.discountType === 'percentage' ? `${c.discountValue}%` : formatINR(c.discountValue)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-2.5 text-[11px]">
              <span>Min: {formatINR(c.minOrderAmount)}</span>
              <span>
                Used: {c.usedCount} {c.usageLimit ? `/ ${c.usageLimit}` : ''}
              </span>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={c.isActive}
                  onChange={() => toggleActive(c)}
                  className="w-4 h-4 accent-[#0E0E0E] cursor-pointer"
                />
                <span>{c.isActive ? 'Active' : 'Inactive'}</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewCoupon(c)}
                  className="min-h-[36px] px-3 border border-black/20 bg-white text-[#0E0E0E] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(c)}
                  className="min-h-[36px] px-3 border border-red-200 bg-red-50 text-red-700 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          </div>
        ))
        )}
      </div>

      {/* Desktop & Tablet Table (>= 768px) */}
      <div className="hidden md:block bg-white border border-black/10 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#FAFAFA] text-[#3A3A3A] border-b border-black/10 uppercase">
            <tr>
              <th className="p-3.5 text-left font-semibold">Code</th>
              <th className="p-3.5 text-left font-semibold">Discount</th>
              <th className="p-3.5 text-left font-semibold">Min Order</th>
              <th className="p-3.5 text-center font-semibold">Used</th>
              <th className="p-3.5 text-center font-semibold">Active</th>
              <th className="p-3.5 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {loading && coupons.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#52525B]">
                  Loading coupons...
                </td>
              </tr>
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#52525B]">
                  No coupons created yet.
                </td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c._id} className="hover:bg-[#FAFAFA]/50 transition-colors">
                  <td className="p-3.5">
                    <p className="font-bold text-sm text-[#0E0E0E]">{c.code}</p>
                    <p className="text-[11px] text-[#52525B]">{c.description}</p>
                  </td>
                  <td className="p-3.5 font-bold whitespace-nowrap">
                    {c.discountType === 'percentage' ? `${c.discountValue}%` : formatINR(c.discountValue)}
                  </td>
                  <td className="p-3.5 whitespace-nowrap tabular-nums">{formatINR(c.minOrderAmount)}</td>
                  <td className="p-3.5 text-center tabular-nums whitespace-nowrap">
                    {c.usedCount} {c.usageLimit ? `/ ${c.usageLimit}` : ''}
                  </td>
                  <td className="p-3.5 text-center">
                    <input
                      type="checkbox"
                      checked={c.isActive}
                      onChange={() => toggleActive(c)}
                      className="w-4 h-4 accent-[#0E0E0E] cursor-pointer"
                    />
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setPreviewCoupon(c)}
                      aria-label={`Preview coupon ${c.code}`}
                      title="Checkout Preview"
                      className="text-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white border border-black/15 p-1.5 mr-1.5 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 inline" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`Delete coupon ${c.code}`}
                      className="text-red-700 hover:underline p-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white text-[#0E0E0E] border border-black/15 rounded-2xl max-w-md w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 bg-[#0E0E0E] text-white flex justify-between items-center shrink-0">
              <h3 className="font-display font-bold uppercase text-[#E04B56]">Create Coupon</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-4 sm:p-5 overflow-y-auto space-y-3.5 text-xs">
              <input
                required
                placeholder="CODE (E.G. STREET20) *"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 uppercase text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
              />
              <input
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={form.discountType}
                  onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                  className="min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
                <input
                  type="number"
                  required
                  placeholder="Discount Value"
                  value={form.discountValue}
                  onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })}
                  className="min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="number"
                  placeholder="Min Order (₹)"
                  value={form.minOrderAmount}
                  onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })}
                  className="min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
                <input
                  type="number"
                  placeholder="Max Discount (₹)"
                  value={form.maxDiscountAmount}
                  onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                  className="min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPreviewCoupon(form)}
                  className="min-h-[40px] rounded-full border border-black/20 bg-white text-[#0E0E0E] py-2 text-[11px] font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:border-[#0E0E0E] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> Website Preview
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-full bg-[#0E0E0E] text-white py-2 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#3A3A3A] cursor-pointer"
                >
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewCoupon && (() => {
        const sampleSubtotal = Math.max(2499, Number(previewCoupon.minOrderAmount || 0) || 1999);
        const rawDiscount =
          previewCoupon.discountType === 'percentage'
            ? Math.round((sampleSubtotal * (Number(previewCoupon.discountValue) || 0)) / 100)
            : Number(previewCoupon.discountValue) || 0;
        const maxCap = Number(previewCoupon.maxDiscountAmount || 0);
        const appliedDiscount =
          maxCap > 0 && previewCoupon.discountType === 'percentage'
            ? Math.min(rawDiscount, maxCap)
            : rawDiscount;
        const finalTotal = Math.max(0, sampleSubtotal - appliedDiscount);

        return (
          <WebsitePreviewModal
            open={Boolean(previewCoupon)}
            onClose={() => setPreviewCoupon(null)}
            title={`Checkout Coupon Preview — ${previewCoupon.code || 'NEWCODE'}`}
            subtitle="How this promo code appears to customers in Checkout & Active Coupons"
            urlPath="/checkout"
          >
            <div className="p-6 sm:p-10 max-w-md mx-auto space-y-5">
              {previewCoupon.isActive === false && (
                <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2 text-xs font-semibold">
                  Note: This coupon is currently Inactive.
                </div>
              )}
              <div className="bg-white border border-black/20 p-6 space-y-4">
                <h4 className="font-display text-lg font-extrabold uppercase text-[#0E0E0E]">
                  Checkout Promo Applied
                </h4>
                <div className="flex items-center justify-between border border-dashed border-black/30 bg-[#FAFAFA] px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono font-bold uppercase text-[#0E0E0E]">
                    <Tag className="w-3.5 h-3.5" /> {previewCoupon.code || 'COUPON'}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    {previewCoupon.discountType === 'percentage'
                      ? `${previewCoupon.discountValue}% OFF`
                      : `${formatINR(previewCoupon.discountValue)} OFF`}
                  </span>
                </div>
                {previewCoupon.description && (
                  <p className="text-xs text-neutral-600">{previewCoupon.description}</p>
                )}
                <div className="border-t border-black/10 pt-3 space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between text-neutral-600">
                    <span>Sample Bag Subtotal</span>
                    <span>{formatINR(sampleSubtotal)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Coupon Savings</span>
                    <span>-{formatINR(appliedDiscount)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-[#0E0E0E] border-t border-black/10 pt-2">
                    <span>Total Payable</span>
                    <span>{formatINR(finalTotal)}</span>
                  </div>
                </div>
                <p className="text-[11px] text-neutral-500">
                  Min Order: {formatINR(previewCoupon.minOrderAmount || 0)}
                  {maxCap > 0 ? ` • Max Discount: ${formatINR(maxCap)}` : ''}
                </p>
              </div>
            </div>
          </WebsitePreviewModal>
        );
      })()}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Coupon"
        message={
          deleteTarget
            ? `Are you sure you want to delete coupon code "${deleteTarget.code}"? Customers will no longer be able to apply it at checkout.`
            : ''
        }
        confirmLabel="Delete Coupon"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
