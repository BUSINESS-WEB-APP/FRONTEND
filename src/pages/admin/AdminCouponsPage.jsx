import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import api, { formatINR, setPageSEO } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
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

  const load = async () => {
    const { data } = await api.get('/coupons');
    setCoupons(data.coupons || []);
  };

  useEffect(() => {
    setPageSEO('Coupon Management | RAWFORM® Admin');
    load();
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
      setModalOpen(false);
      await load();
      showToast('Coupon created');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create coupon', 'error');
    }
  };

  const toggleActive = async (c) => {
    await api.put(`/coupons/${c._id}`, { isActive: !c.isActive });
    await load();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/coupons/${deleteTarget._id}`);
      await load();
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
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#777777]">Promotions</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171717]">
            Coupon Management
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="w-full sm:w-auto min-h-[40px] bg-[#171717] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#333333] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#C6B69A]" /> Create Coupon
        </button>
      </div>

      {/* Mobile Cards (< 768px) */}
      <div className="md:hidden space-y-3">
        {coupons.map((c) => (
          <div key={c._id} className="bg-white border border-black/10 p-4 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-sm text-[#171717]">{c.code}</p>
                <p className="text-[11px] text-[#777777]">{c.description}</p>
              </div>
              <span className="font-bold text-sm text-[#171717] shrink-0">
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
                  className="w-4 h-4 accent-[#171717] cursor-pointer"
                />
                <span>{c.isActive ? 'Active' : 'Inactive'}</span>
              </label>
              <button
                type="button"
                onClick={() => setDeleteTarget(c)}
                className="min-h-[36px] px-3 border border-red-200 bg-red-50 text-red-700 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop & Tablet Table (>= 768px) */}
      <div className="hidden md:block bg-white border border-black/10 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#F5F5F0] text-[#333333] border-b border-black/10 uppercase">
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
            {coupons.map((c) => (
              <tr key={c._id} className="hover:bg-[#F5F5F0]/50 transition-colors">
                <td className="p-3.5">
                  <p className="font-bold text-sm text-[#171717]">{c.code}</p>
                  <p className="text-[11px] text-[#777777]">{c.description}</p>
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
                    className="w-4 h-4 accent-[#171717] cursor-pointer"
                  />
                </td>
                <td className="p-3.5 text-right">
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
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/65 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-black/15 max-w-md w-full max-h-[90dvh] flex flex-col shadow-2xl">
            <div className="p-4 bg-[#171717] text-white flex justify-between items-center shrink-0">
              <h3 className="font-display font-bold uppercase text-[#C6B69A]">Create Coupon</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center hover:text-[#C6B69A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-4 sm:p-5 overflow-y-auto space-y-3.5 text-xs">
              <input
                required
                placeholder="CODE (E.G. STREET20) *"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="w-full min-h-[40px] border border-black/20 px-3 py-2 uppercase"
              />
              <input
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full min-h-[40px] border border-black/20 px-3 py-2"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={form.discountType}
                  onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                  className="min-h-[40px] border border-black/20 px-3 py-2 bg-white"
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
                  className="min-h-[40px] border border-black/20 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="number"
                  placeholder="Min Order (₹)"
                  value={form.minOrderAmount}
                  onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })}
                  className="min-h-[40px] border border-black/20 px-3 py-2"
                />
                <input
                  type="number"
                  placeholder="Max Discount (₹)"
                  value={form.maxDiscountAmount}
                  onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                  className="min-h-[40px] border border-black/20 px-3 py-2"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] bg-[#171717] text-white py-3 font-semibold uppercase tracking-wider hover:bg-[#333333] cursor-pointer"
              >
                Save Coupon
              </button>
            </form>
          </div>
        </div>
      )}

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
