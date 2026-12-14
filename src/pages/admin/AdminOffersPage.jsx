import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Upload, X, Eye } from 'lucide-react';
import api, { cachedGet, getCachedSnapshot, invalidateApiCache, resolveImageUrl, setPageSEO } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';

const OFFERS_URL = '/offers?all=true';

const emptyOfferForm = () => ({
  title: '',
  subtitle: '',
  badge: 'LIMITED OFFER',
  discountLabel: 'FLAT 15% OFF',
  couponCode: '',
  bannerImage: '/uploads/catalog/hero-2.jpg',
  linkUrl: '/shop',
  isActive: true,
});

export default function AdminOffersPage() {
  const { refreshStore } = useStore();
  const { showToast } = useToast();
  const [offers, setOffers] = useState(
    () => getCachedSnapshot(OFFERS_URL)?.offers || []
  );
  const [loading, setLoading] = useState(() => !getCachedSnapshot(OFFERS_URL));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [previewOffer, setPreviewOffer] = useState(null);
  const [form, setForm] = useState(emptyOfferForm());

  const load = async (force = false) => {
    try {
      const data = await cachedGet(OFFERS_URL, { ttlMs: 30000, force });
      setOffers(data.offers || []);
    } catch {
      showToast('Failed to load offers', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Offer Management | RAWFORM® Admin');
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyOfferForm());
    setModalOpen(true);
  };

  const openEdit = (offer) => {
    setEditingId(offer._id);
    setForm({
      title: offer.title || '',
      subtitle: offer.subtitle || '',
      badge: offer.badge || 'LIMITED OFFER',
      discountLabel: offer.discountLabel || '',
      couponCode: offer.couponCode || '',
      bannerImage: offer.bannerImage || '/uploads/catalog/hero-2.jpg',
      linkUrl: offer.linkUrl || '/shop',
      isActive: offer.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('images', file);
    try {
      const { data } = await api.post('/upload?folder=offers', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.files?.[0]) {
        setForm((prev) => ({ ...prev, bannerImage: data.files[0].url }));
        showToast('Offer image uploaded');
      }
    } catch {
      showToast('Image upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/offers/${editingId}`, form);
        showToast('Offer updated & synced to storefront');
      } else {
        await api.post('/offers', form);
        showToast('Offer published to storefront');
      }
      invalidateApiCache('/offers');
      invalidateApiCache('/storefront/bootstrap');
      setModalOpen(false);
      setEditingId(null);
      await load(true);
      refreshStore();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (o) => {
    await api.put(`/offers/${o._id}`, { isActive: !o.isActive });
    invalidateApiCache('/offers');
    invalidateApiCache('/storefront/bootstrap');
    await load(true);
    refreshStore();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/offers/${deleteTarget._id}`);
      invalidateApiCache('/offers');
      invalidateApiCache('/storefront/bootstrap');
      await load(true);
      refreshStore();
      setDeleteTarget(null);
      showToast('Offer deleted', 'info');
    } catch {
      showToast('Failed to delete offer', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#777777]">Campaigns</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171717]">
            Offer &amp; Discount Management
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="w-full sm:w-auto min-h-[40px] bg-[#171717] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#333333] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#C6B69A]" /> New Offer
        </button>
      </div>

      {loading && offers.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 animate-pulse">
          <div className="h-44 bg-white border border-black/10" />
          <div className="h-44 bg-white border border-black/10" />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {offers.map((o) => (
          <div key={o._id} className="bg-white border border-black/10 p-4 sm:p-5 flex flex-col justify-between text-xs">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="bg-[#C6B69A] text-[#171717] px-2.5 py-0.5 font-bold uppercase text-[10px]">
                  {o.badge}
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={o.isActive}
                    onChange={() => toggleActive(o)}
                    className="w-4 h-4 accent-[#171717]"
                  />
                  <span>Active</span>
                </label>
              </div>
              <h3 className="font-display text-lg sm:text-xl font-extrabold uppercase text-[#171717]">{o.title}</h3>
              <p className="text-[#777777] mt-1">{o.subtitle}</p>
              <p className="mt-2 font-bold text-[#171717]">
                Label: {o.discountLabel} {o.couponCode && `• Code: ${o.couponCode}`}
              </p>
            </div>
            <div className="flex items-center justify-end gap-4 mt-4 pt-3 border-t border-black/10">
              <button
                type="button"
                onClick={() => setPreviewOffer(o)}
                className="min-h-[34px] text-[#171717] flex items-center gap-1 font-semibold hover:underline cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
              <button
                type="button"
                onClick={() => openEdit(o)}
                className="min-h-[34px] text-[#171717] flex items-center gap-1 font-semibold hover:underline cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(o)}
                className="min-h-[34px] text-red-700 flex items-center gap-1 font-semibold hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/65 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-black/15 max-w-md w-full max-h-[90dvh] flex flex-col shadow-2xl">
            <div className="p-4 bg-[#171717] text-white flex justify-between items-center shrink-0">
              <h3 className="font-display font-bold uppercase text-[#C6B69A]">
                {editingId ? 'Edit Offer' : 'Create Offer'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingId(null);
                }}
                aria-label="Close modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center hover:text-[#C6B69A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-4 sm:p-5 overflow-y-auto space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold uppercase mb-1 text-[#333333]">Offer Title *</label>
                <input
                  required
                  placeholder="Offer Title *"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1 text-[#333333]">Subtitle</label>
                <input
                  placeholder="Subtitle"
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold uppercase mb-1 text-[#333333]">Badge</label>
                  <input
                    placeholder="Badge (SITEWIDE)"
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase mb-1 text-[#333333]">Discount Label</label>
                  <input
                    placeholder="Discount Label"
                    value={form.discountLabel}
                    onChange={(e) => setForm({ ...form, discountLabel: e.target.value })}
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold uppercase mb-1 text-[#333333]">Coupon Code</label>
                  <input
                    placeholder="Coupon Code"
                    value={form.couponCode}
                    onChange={(e) => setForm({ ...form, couponCode: e.target.value.toUpperCase() })}
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2 uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase mb-1 text-[#333333]">Link URL</label>
                  <input
                    placeholder="Link URL (/shop)"
                    value={form.linkUrl}
                    onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1 text-[#333333]">Background Image URL</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    placeholder="Image URL"
                    value={form.bannerImage}
                    onChange={(e) => setForm({ ...form, bannerImage: e.target.value })}
                    className="flex-1 min-h-[40px] border border-black/20 px-3 py-2 min-w-0"
                  />
                  <label className="min-h-[40px] bg-[#171717] text-white px-4 py-2 cursor-pointer flex items-center justify-center gap-1.5 font-semibold shrink-0">
                    <Upload className="w-3.5 h-3.5 text-[#C6B69A]" /> {uploading ? 'Uploading...' : 'Upload'}
                    <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
                  </label>
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="w-4 h-4 accent-[#171717]"
                />
                <span className="font-semibold uppercase text-[#171717]">Active on Storefront</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPreviewOffer(form)}
                  className="min-h-[44px] border border-[#171717] bg-white text-[#171717] py-3 font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#F5F5F0] cursor-pointer"
                >
                  <Eye className="w-4 h-4" /> Website Preview
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] bg-[#171717] text-white py-3 font-semibold uppercase tracking-wider hover:bg-[#333333] cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Offer Changes' : 'Publish Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewOffer && (
        <WebsitePreviewModal
          open={Boolean(previewOffer)}
          onClose={() => setPreviewOffer(null)}
          title={`Offer Website Preview — ${previewOffer.title || 'Untitled Offer'}`}
          subtitle="How this offer campaign card appears on the RAWFORM® Homepage"
          urlPath="/"
        >
          <div className="p-5 sm:p-10 max-w-2xl mx-auto space-y-4">
            {previewOffer.isActive === false && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2 text-xs font-semibold">
                Note: This offer is currently Inactive and hidden from customers until activated.
              </div>
            )}
            <div className="relative overflow-hidden border border-black/20 bg-[#111111] text-white p-6 sm:p-9 flex flex-col justify-between min-h-[250px]">
              {previewOffer.bannerImage && (
                <img
                  src={resolveImageUrl(previewOffer.bannerImage)}
                  alt={previewOffer.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-30"
                />
              )}
              <div className="relative z-10">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="bg-[#FAF9F6] text-[#111111] text-[10px] font-mono font-bold px-2.5 py-0.5 uppercase">
                    {previewOffer.badge || 'OFFER'}
                  </span>
                  {previewOffer.discountLabel && (
                    <span className="border border-white/50 text-white text-[10px] font-mono px-2.5 py-0.5 uppercase">
                      {previewOffer.discountLabel}
                    </span>
                  )}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold uppercase">
                  {previewOffer.title || 'OFFER TITLE'}
                </h3>
                <p className="text-xs sm:text-sm text-white/85 mt-2 max-w-md leading-relaxed">
                  {previewOffer.subtitle || 'Offer description will appear here.'}
                </p>
              </div>

              <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
                <span className="bg-white text-[#111111] px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-wider">
                  Shop Offer
                </span>
                {previewOffer.couponCode && (
                  <span className="border border-dashed border-white/60 text-white px-4 py-2 text-xs font-mono uppercase">
                    Code: {previewOffer.couponCode} (Copy)
                  </span>
                )}
              </div>
            </div>
          </div>
        </WebsitePreviewModal>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Offer"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? It will be removed immediately from active storefront promotions.`
            : ''
        }
        confirmLabel="Delete Offer"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
