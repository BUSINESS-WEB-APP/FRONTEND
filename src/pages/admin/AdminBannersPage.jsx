import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Upload, X, Eye, ArrowRight } from 'lucide-react';
import api, { cachedGet, getCachedSnapshot, invalidateApiCache, resolveImageUrl, setPageSEO } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';

const BANNERS_URL = '/banners?all=true';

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
  const [banners, setBanners] = useState(
    () => getCachedSnapshot(BANNERS_URL)?.banners || []
  );
  const [loading, setLoading] = useState(() => !getCachedSnapshot(BANNERS_URL));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyBanner);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [previewBanner, setPreviewBanner] = useState(null);

  const load = async (force = false) => {
    try {
      const data = await cachedGet(BANNERS_URL, { ttlMs: 30000, force });
      setBanners(data.banners || []);
    } catch {
      showToast('Failed to load banners', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Banner Management | RAWFORM® Admin');
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      invalidateApiCache('/banners');
      invalidateApiCache('/storefront/bootstrap');
      setModalOpen(false);
      await load(true);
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
      invalidateApiCache('/banners');
      invalidateApiCache('/storefront/bootstrap');
      await load(true);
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

      {loading && banners.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 animate-pulse">
          <div className="h-64 bg-white border border-black/10" />
          <div className="h-64 bg-white border border-black/10" />
        </div>
      )}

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
                  onClick={() => setPreviewBanner(b)}
                  aria-label={`Preview ${b.title}`}
                  title="Preview on website"
                  className="min-h-[36px] min-w-[36px] border border-black/20 p-2 flex items-center justify-center hover:bg-[#171717] hover:text-white transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPreviewBanner(form)}
                  className="min-h-[44px] border border-[#171717] bg-white text-[#171717] py-3 font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#F5F5F0] cursor-pointer"
                >
                  <Eye className="w-4 h-4" /> Website Preview
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] bg-[#171717] text-white py-3 font-semibold uppercase tracking-wider hover:bg-[#333333] cursor-pointer"
                >
                  Save Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewBanner && (
        <WebsitePreviewModal
          open={Boolean(previewBanner)}
          onClose={() => setPreviewBanner(null)}
          title={`Banner Preview — ${previewBanner.title || 'Untitled Banner'}`}
          subtitle={
            previewBanner.placement === 'mid_banner'
              ? 'How this Mid Promo Banner appears on the RAWFORM® Homepage'
              : 'How this Hero Slide appears at the top of the RAWFORM® Homepage'
          }
          urlPath="/"
        >
          <div className="p-4 sm:p-8 space-y-4">
            {previewBanner.isActive === false && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2 text-xs font-semibold">
                Note: This banner is Inactive and won&apos;t appear on the live storefront.
              </div>
            )}

            {previewBanner.placement === 'mid_banner' ? (
              <div className="relative min-h-[280px] sm:h-96 bg-[#111111] border border-black/15 overflow-hidden flex items-center">
                {previewBanner.imageDesktop && (
                  <img
                    src={resolveImageUrl(previewBanner.imageDesktop)}
                    alt={previewBanner.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                )}
                <div className="relative z-10 p-6 sm:p-12 max-w-2xl text-white">
                  {previewBanner.badgeText && (
                    <span className="bg-white text-[#111111] text-[10px] font-mono font-bold px-2.5 py-1 uppercase tracking-widest">
                      {previewBanner.badgeText}
                    </span>
                  )}
                  <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold uppercase mt-3 leading-none">
                    {previewBanner.title || 'MID PROMO TITLE'}
                  </h2>
                  {previewBanner.subtitle && (
                    <p className="text-xs sm:text-sm text-white/85 mt-3 leading-relaxed">
                      {previewBanner.subtitle}
                    </p>
                  )}
                  <span className="mt-5 inline-flex items-center gap-2 bg-[#FAF9F6] text-[#111111] px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest">
                    {previewBanner.ctaText || 'SHOP NOW'} <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            ) : (
              <div className="relative w-full h-[460px] sm:h-[540px] bg-[#111111] overflow-hidden border border-black/15">
                {previewBanner.imageDesktop && (
                  <img
                    src={resolveImageUrl(previewBanner.imageDesktop)}
                    alt={previewBanner.title}
                    className="w-full h-full object-cover opacity-85"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute inset-0 px-6 sm:px-10 flex flex-col justify-end pb-10 sm:pb-14">
                  {previewBanner.badgeText && (
                    <span className="inline-block w-fit bg-[#FAF9F6] text-[#111111] font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-widest px-3 py-1 mb-3">
                      {previewBanner.badgeText}
                    </span>
                  )}
                  <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-black text-white uppercase tracking-tight leading-[0.95] max-w-3xl">
                    {previewBanner.title || 'HERO BANNER TITLE'}
                  </h1>
                  {previewBanner.subtitle && (
                    <p className="text-xs sm:text-sm text-white/85 max-w-xl mt-3 leading-relaxed">
                      {previewBanner.subtitle}
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap gap-3">
                    <span className="inline-flex items-center gap-2 bg-[#FAF9F6] text-[#111111] px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest">
                      {previewBanner.ctaText || 'SHOP NOW'} <ArrowRight className="w-4 h-4" />
                    </span>
                    <span className="inline-flex items-center gap-2 border border-white/60 text-white px-6 py-3 text-xs font-mono font-semibold uppercase tracking-widest">
                      VIEW ALL DROPS
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </WebsitePreviewModal>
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
