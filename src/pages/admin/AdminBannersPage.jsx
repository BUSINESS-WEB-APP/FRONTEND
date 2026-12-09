import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Upload, X } from 'lucide-react';
import api, { resolveImageUrl, setPageSEO } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';

const emptyBanner = {
  title: '',
  subtitle: '',
  badgeText: 'NEW DROP',
  ctaText: 'SHOP NOW',
  ctaLink: '/shop',
  imageDesktop: '',
  placement: 'hero',
  displayOrder: 1,
  isActive: true,
};

export default function AdminBannersPage() {
  const { refreshStore } = useStore();
  const { showToast } = useToast();
  const [banners, setBanners] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyBanner);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    const { data } = await api.get('/banners?all=true');
    setBanners(data.banners || []);
  };

  useEffect(() => {
    setPageSEO('Banner Management | RAWFORM® Admin');
    load();
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('images', file);
    try {
      const { data } = await api.post('/upload?folder=banners', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.files?.[0]) {
        setForm((p) => ({ ...p, imageDesktop: data.files[0].url }));
        showToast('Banner image uploaded');
      }
    } catch {
      showToast('Upload failed', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) await api.put(`/banners/${editingId}`, form);
      else await api.post('/banners', form);
      setModalOpen(false);
      await load();
      refreshStore();
      showToast('Banner saved');
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/banners/${deleteTarget._id}`);
      await load();
      refreshStore();
      setDeleteTarget(null);
      showToast('Banner deleted', 'info');
    } catch {
      showToast('Failed to delete banner', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#777777]">Storefront</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171717]">
            Banner Management
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm(emptyBanner);
            setModalOpen(true);
          }}
          className="w-full sm:w-auto min-h-[40px] bg-[#171717] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#333333] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#C6B69A]" /> Add Banner
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {banners.map((b) => (
          <div key={b._id} className="bg-white border border-black/10 overflow-hidden">
            <div className="aspect-[16/9] bg-[#171717] relative">
              <img src={resolveImageUrl(b.imageDesktop)} alt={b.title} className="w-full h-full object-cover opacity-85" />
              <span className="absolute top-3 left-3 bg-[#C6B69A] text-[#171717] text-[10px] font-bold px-2.5 py-0.5 uppercase">
                {b.placement} • #{b.displayOrder}
              </span>
            </div>
            <div className="p-4 text-xs flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display font-extrabold text-base uppercase text-[#171717]">{b.title}</h3>
                <p className="text-[#777777] mt-1">{b.subtitle}</p>
                <p className="text-[11px] text-[#777777] mt-1">CTA: {b.ctaText} → {b.ctaLink}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(b._id);
                    setForm(b);
                    setModalOpen(true);
                  }}
                  aria-label={`Edit ${b.title}`}
                  className="min-h-[36px] min-w-[36px] border border-black/20 p-2 flex items-center justify-center hover:bg-[#171717] hover:text-white transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(b)}
                  aria-label={`Delete ${b.title}`}
                  className="min-h-[36px] min-w-[36px] border border-red-200 bg-red-50 p-2 flex items-center justify-center text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/65 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-black/15 max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl">
            <div className="p-4 bg-[#171717] text-white flex justify-between items-center shrink-0">
              <h3 className="font-display font-bold uppercase text-[#C6B69A]">
                {editingId ? 'Edit Banner' : 'New Banner'}
              </h3>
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
                placeholder="Banner Title *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full min-h-[40px] border border-black/20 px-3 py-2"
              />
              <input
                placeholder="Subtitle"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className="w-full min-h-[40px] border border-black/20 px-3 py-2"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  placeholder="Badge Text"
                  value={form.badgeText}
                  onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                  className="min-h-[40px] border border-black/20 px-3 py-2"
                />
                <select
                  value={form.placement}
                  onChange={(e) => setForm({ ...form, placement: e.target.value })}
                  className="min-h-[40px] border border-black/20 px-3 py-2 bg-white"
                >
                  <option value="hero">Hero Carousel</option>
                  <option value="mid_banner">Mid Promo Banner</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  placeholder="CTA Text"
                  value={form.ctaText}
                  onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                  className="min-h-[40px] border border-black/20 px-3 py-2"
                />
                <input
                  placeholder="CTA Link (/shop)"
                  value={form.ctaLink}
                  onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
                  className="min-h-[40px] border border-black/20 px-3 py-2"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  required
                  placeholder="Image URL *"
                  value={form.imageDesktop}
                  onChange={(e) => setForm({ ...form, imageDesktop: e.target.value })}
                  className="flex-1 min-h-[40px] border border-black/20 px-3 py-2 min-w-0"
                />
                <label className="min-h-[40px] bg-[#171717] text-white px-4 py-2 cursor-pointer flex items-center justify-center gap-1.5 font-semibold shrink-0">
                  <Upload className="w-3.5 h-3.5 text-[#C6B69A]" /> Upload
                  <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 accent-[#171717]"
                  />
                  <span>Active on Storefront</span>
                </label>
                <input
                  type="number"
                  placeholder="Order"
                  value={form.displayOrder}
                  onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
                  className="w-24 min-h-[38px] border border-black/20 px-2.5 py-1.5"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] bg-[#171717] text-white py-3 font-semibold uppercase tracking-wider hover:bg-[#333333] cursor-pointer"
              >
                Save Banner
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Banner"
        message={
          deleteTarget
            ? `Are you sure you want to permanently remove "${deleteTarget.title}" from your storefront?`
            : ''
        }
        confirmLabel="Delete Banner"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
