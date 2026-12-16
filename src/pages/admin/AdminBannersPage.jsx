import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Upload, X, Eye, ArrowRight } from 'lucide-react';
import api, { cachedGet, getCachedSnapshot, invalidateApiCache, resolveImageUrl, setPageSEO } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';
import ToggleSwitch from '../../components/ToggleSwitch';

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
  const { settings, refreshStore, updateStoreData } = useStore();
  const { showToast } = useToast();
  const [savingSectionKey, setSavingSectionKey] = useState('');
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
    setPageSEO('Banner Management | REDVEIN Admin');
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

  const midBannersList = banners.filter((b) => b.placement === 'mid_banner');
  const isSectionShown = (key) => {
    if (key === 'showMidBanner') {
      const hasActiveMid = midBannersList.length === 0 || midBannersList.some((b) => b.isActive !== false);
      return settings?.homepageSections?.showMidBanner !== false && hasActiveMid;
    }
    return settings?.homepageSections?.[key] !== false;
  };

  const toggleSectionVisibility = async (key, label) => {
    const current = isSectionShown(key);
    const nextVal = !current;
    setSavingSectionKey(key);
    try {
      const { data } = await api.put('/settings', { homepageSections: { [key]: nextVal } });
      let updatedBannersList = banners;
      if (key === 'showMidBanner' && midBannersList.length > 0) {
        await Promise.all(
          midBannersList.map((mb) => api.put(`/banners/${mb._id}`, { isActive: nextVal }))
        );
        updatedBannersList = banners.map((b) =>
          b.placement === 'mid_banner' ? { ...b, isActive: nextVal } : b
        );
        setBanners(updatedBannersList);
        invalidateApiCache('/banners');
      }
      if (data?.settings) {
        const nextSettingsObj = {
          ...data.settings,
          homepageSections: { ...(data.settings.homepageSections || {}), [key]: nextVal },
        };
        updateStoreData({
          settings: nextSettingsObj,
          banners: updatedBannersList.filter((b) => b.isActive !== false),
        });
      }
      invalidateApiCache('/settings');
      invalidateApiCache('/storefront/bootstrap');
      await load(true);
      await refreshStore();
      showToast(nextVal ? `${label} shown on website` : `${label} hidden from website`);
    } catch {
      showToast('Failed to update section visibility', 'error');
    } finally {
      setSavingSectionKey('');
    }
  };

  const toggleBannerActive = async (banner) => {
    const nextActive = !(banner.isActive !== false);
    try {
      await api.put(`/banners/${banner._id}`, { isActive: nextActive });
      const nextBanners = banners.map((b) =>
        b._id === banner._id ? { ...b, isActive: nextActive } : b
      );
      setBanners(nextBanners);
      if (banner.placement === 'mid_banner') {
        const nextMidAnyActive = nextBanners.some(
          (b) => b.placement === 'mid_banner' && b.isActive !== false
        );
        const { data } = await api.put('/settings', { homepageSections: { showMidBanner: nextMidAnyActive } });
        if (data?.settings) {
          updateStoreData({
            settings: {
              ...data.settings,
              homepageSections: { ...(data.settings.homepageSections || {}), showMidBanner: nextMidAnyActive },
            },
            banners: nextBanners.filter((b) => b.isActive !== false),
          });
        }
      } else {
        updateStoreData({ banners: nextBanners.filter((b) => b.isActive !== false) });
      }
      invalidateApiCache('/banners');
      invalidateApiCache('/storefront/bootstrap');
      await load(true);
      await refreshStore();
      showToast(nextActive ? 'Banner shown on website' : 'Banner hidden');
    } catch {
      showToast('Failed to update banner', 'error');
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
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">Storefront</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#0E0E0E]">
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
          className="w-full sm:w-auto min-h-[40px] bg-[#0E0E0E] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#3A3A3A] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#E04B56]" /> Add Banner
        </button>
      </div>

      {/* Homepage Section Visibility Controls */}
      <div className="bg-white border border-black/15 p-4 space-y-3 text-xs">
        <div>
          <p className="font-bold uppercase tracking-wider text-[#0E0E0E]">
            Show / Hide Sections on Website
          </p>
          <p className="text-[#52525B] mt-0.5">
            Choose whether each homepage banner or story section is visible to customers.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            ['showHero', 'Hero Banner Section'],
            ['showMidBanner', 'Mid-Page Bottom Wear Banner'],
            ['showEditorial', 'Our Story / Brand Section'],
          ].map(([key, label]) => {
            const isOn = isSectionShown(key);
            return (
              <div
                key={key}
                className="p-3 border border-black/15 bg-[#FAFAFA] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-bold uppercase tracking-wider text-[11px] text-[#0E0E0E]">
                    {label}
                  </p>
                  <p className="text-[10px] text-[#52525B] mt-0.5">
                    {isOn ? 'Shown on website' : 'Hidden from website'}
                  </p>
                </div>
                <ToggleSwitch
                  checked={isOn}
                  disabled={savingSectionKey === key}
                  ariaLabel={label}
                  onChange={() => toggleSectionVisibility(key, label)}
                />
              </div>
            );
          })}
        </div>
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
            <div className="aspect-[16/9] bg-[#0E0E0E] relative">
              <img src={resolveImageUrl(b.imageDesktop)} alt={b.title} className="w-full h-full object-cover opacity-85" />
              <span className="absolute top-3 left-3 bg-[#8B0E18] text-[#FAFAFA] text-[10px] font-bold px-2.5 py-0.5 uppercase">
                {b.placement} • #{b.displayOrder}
              </span>
            </div>
            <div className="p-4 text-xs flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <ToggleSwitch
                    checked={b.isActive !== false}
                    onChange={() => toggleBannerActive(b)}
                    label={b.isActive !== false ? 'Showing on Website' : 'Hidden'}
                    ariaLabel={`Show ${b.title} on website`}
                  />
                </div>
                <h3 className="font-display font-extrabold text-base uppercase text-[#0E0E0E]">{b.title}</h3>
                <p className="text-[#52525B] mt-1">{b.subtitle}</p>
                <p className="text-[11px] text-[#52525B] mt-1">CTA: {b.ctaText} → {b.ctaLink}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewBanner(b)}
                  aria-label={`Preview ${b.title}`}
                  title="Preview on website"
                  className="min-h-[36px] min-w-[36px] border border-black/20 p-2 flex items-center justify-center hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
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
                  className="min-h-[36px] min-w-[36px] border border-black/20 p-2 flex items-center justify-center hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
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
        <div className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white text-[#0E0E0E] border border-black/15 rounded-2xl max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 bg-[#0E0E0E] text-white flex justify-between items-center shrink-0">
              <h3 className="font-display font-bold uppercase text-[#E04B56]">
                {editingId ? 'Edit Banner' : 'New Banner'}
              </h3>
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
                placeholder="Banner Title *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
              />
              <input
                placeholder="Subtitle"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  placeholder="Badge Text"
                  value={form.badgeText}
                  onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                  className="min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
                <select
                  value={form.placement}
                  onChange={(e) => setForm({ ...form, placement: e.target.value })}
                  className="min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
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
                  className="min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
                <input
                  placeholder="CTA Link (/shop)"
                  value={form.ctaLink}
                  onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
                  className="min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  required
                  placeholder="Image URL *"
                  value={form.imageDesktop}
                  onChange={(e) => setForm({ ...form, imageDesktop: e.target.value })}
                  className="flex-1 min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 min-w-0 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
                <label className="rounded-full min-h-[38px] bg-[#0E0E0E] text-white px-4 py-1.5 cursor-pointer flex items-center justify-center gap-1.5 font-semibold shrink-0 hover:bg-[#3A3A3A] transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[#E04B56]" /> Upload
                  <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-[#0E0E0E]">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 accent-[#0E0E0E]"
                  />
                  <span>Active on Storefront</span>
                </label>
                <input
                  type="number"
                  placeholder="Order"
                  value={form.displayOrder}
                  onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
                  className="w-24 min-h-[38px] rounded-xl bg-white border border-black/15 px-2.5 py-1.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPreviewBanner(form)}
                  className="min-h-[40px] rounded-full border border-black/20 bg-white text-[#0E0E0E] py-2 text-[11px] font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:border-[#0E0E0E] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> Website Preview
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-full bg-[#0E0E0E] text-white py-2 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#3A3A3A] cursor-pointer"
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
              ? 'How this Mid Promo Banner appears on the REDVEIN Homepage'
              : 'How this Hero Slide appears at the top of the REDVEIN Homepage'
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
              <div className="relative min-h-[280px] sm:h-96 bg-[#0E0E0E] border border-black/15 overflow-hidden flex items-center">
                {previewBanner.imageDesktop && (
                  <img
                    src={resolveImageUrl(previewBanner.imageDesktop)}
                    alt={previewBanner.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                )}
                <div className="relative z-10 p-6 sm:p-12 max-w-2xl text-white">
                  {previewBanner.badgeText && (
                    <span className="bg-white text-[#0E0E0E] text-[10px] font-mono font-bold px-2.5 py-1 uppercase tracking-widest">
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
                  <span className="mt-5 inline-flex items-center gap-2 bg-[#FAFAFA] text-[#0E0E0E] px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest">
                    {previewBanner.ctaText || 'SHOP NOW'} <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            ) : (
              <div className="relative w-full h-[460px] sm:h-[540px] bg-[#0E0E0E] overflow-hidden border border-black/15">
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
                    <span className="inline-block w-fit bg-[#FAFAFA] text-[#0E0E0E] font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-widest px-3 py-1 mb-3">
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
                    <span className="inline-flex items-center gap-2 bg-[#FAFAFA] text-[#0E0E0E] px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest">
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
