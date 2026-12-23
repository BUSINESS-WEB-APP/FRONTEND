import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Upload, X, Eye, ArrowRight } from 'lucide-react';
import api, { cachedGet, getCachedSnapshot, invalidateApiCache, resolveImageUrl, setPageSEO } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';
import ToggleSwitch from '../../components/ToggleSwitch';
import {
  getActiveMainSections,
  getCategorySections,
  isUnisexEnabled,
  categoryMatchesSection,
} from '../../utils/categories';

const CATEGORIES_URL = '/categories?all=true';

const emptyCat = {
  name: '',
  slug: '',
  description: '',
  image: '',
  parentCategory: '',
  sections: ['men', 'women'],
  status: 'available',
  displayOrder: 0,
  isActive: true,
  showInNavbar: true,
  showOnHome: true,
};

const STATUS_BADGE = {
  available: { label: 'Available', cls: 'bg-[#8B0E18] text-[#FAFAFA]' },
  coming_soon: { label: 'Coming Soon', cls: 'bg-[#8B0E18] text-[#FAFAFA] border border-[#8B0E18]/50' },
  hidden: { label: 'Hidden', cls: 'bg-[#0E0E0E] text-white' },
};

export default function AdminCategoriesPage() {
  const { settings, refreshStore, updateSettings } = useStore();
  const { showToast } = useToast();
  const unisexEnabled = isUnisexEnabled(settings);
  const activeMainSections = getActiveMainSections(settings);
  const [categories, setCategories] = useState(
    () => getCachedSnapshot(CATEGORIES_URL)?.categories || []
  );
  const [loading, setLoading] = useState(() => !getCachedSnapshot(CATEGORIES_URL));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyCat);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [previewCategory, setPreviewCategory] = useState(null);
  const [sectionFilter, setSectionFilter] = useState('all');
  const [togglingUnisex, setTogglingUnisex] = useState(false);

  const load = async (force = false) => {
    try {
      const data = await cachedGet(CATEGORIES_URL, { ttlMs: 30000, force });
      setCategories(data.categories || []);
    } catch {
      showToast('Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Category Management | REDVEIN Admin');
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const topLevelOptions = categories.filter(
    (c) => !c.parentCategory && c._id !== editingId
  );

  const openEdit = (c) => {
    setEditingId(c._id);
    setForm({
      name: c.name || '',
      slug: c.slug || '',
      description: c.description || '',
      image: c.image || '',
      parentCategory: c.parentCategory?._id || c.parentCategory || '',
      sections: getCategorySections(c),
      status: c.status || (c.isActive === false ? 'hidden' : 'available'),
      displayOrder: c.displayOrder ?? 0,
      isActive: c.isActive !== false,
      showInNavbar: c.showInNavbar !== false,
      showOnHome: c.showOnHome !== false,
    });
    setModalOpen(true);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('images', file);
    try {
      const { data } = await api.post('/upload?folder=categories', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.files?.[0]) {
        setForm((p) => ({ ...p, image: data.files[0].url }));
        showToast('Category image uploaded');
      }
    } catch {
      showToast('Upload failed', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const allowedKeys = activeMainSections.map((s) => s.key);
      const rawSections = getCategorySections(form).filter((k) => allowedKeys.includes(k));
      const cleanSections = rawSections.length > 0 ? rawSections : allowedKeys;
      const payload = {
        ...form,
        sections: cleanSections,
        parentCategory: form.parentCategory || null,
        isActive: form.status !== 'hidden',
      };
      if (editingId) {
        const { data } = await api.put(`/categories/${editingId}`, payload);
        const saved = data?.category;
        if (saved?._id) {
          setCategories((prev) => prev.map((c) => (c._id === editingId ? { ...c, ...saved } : c)));
        }
        if (saved && !Array.isArray(saved.sections)) {
          showToast(
            'Category saved, but Men/Women/Unisex assignment failed because the live Render Backend needs to be redeployed.',
            'error'
          );
        } else {
          showToast('Category updated');
        }
      } else {
        const { data } = await api.post('/categories', payload);
        if (data?.category && !Array.isArray(data.category.sections)) {
          showToast(
            'Category created, but Men/Women/Unisex assignment failed because the live Render Backend needs to be redeployed.',
            'error'
          );
        } else {
          showToast('Category created');
        }
      }
      invalidateApiCache('/categories');
      invalidateApiCache('/products');
      invalidateApiCache('/storefront/bootstrap');
      setModalOpen(false);
      await load(true);
      refreshStore();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const toggleQuickStatus = async (c) => {
    const nextStatus = c.status === 'coming_soon' ? 'available' : 'coming_soon';
    try {
      await api.put(`/categories/${c._id}`, {
        status: nextStatus,
        isActive: true,
      });
      invalidateApiCache('/categories');
      invalidateApiCache('/products');
      invalidateApiCache('/storefront/bootstrap');
      await load(true);
      refreshStore();
      showToast(
        nextStatus === 'available'
          ? `${c.name} is now Available for purchase`
          : `${c.name} set to Coming Soon`
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'Status update failed', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/categories/${deleteTarget._id}`);
      invalidateApiCache('/categories');
      invalidateApiCache('/products');
      invalidateApiCache('/storefront/bootstrap');
      await load(true);
      refreshStore();
      setDeleteTarget(null);
      showToast('Category deleted', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const toggleUnisexOption = async () => {
    if (togglingUnisex) return;
    const nextVal = !unisexEnabled;
    setTogglingUnisex(true);
    try {
      const { data } = await api.put('/settings', {
        homepageSections: { showUnisex: nextVal },
      });
      if (data?.settings) updateSettings(data.settings);
      invalidateApiCache('/storefront/bootstrap');
      invalidateApiCache('/settings');
      if (!nextVal && sectionFilter === 'unisex') setSectionFilter('all');
      await refreshStore();
      showToast(
        nextVal
          ? 'Unisex option enabled across Admin Panel & Storefront'
          : 'Unisex option hidden from Admin Panel & Storefront'
      );
    } catch {
      showToast('Failed to update Unisex setting', 'error');
    } finally {
      setTogglingUnisex(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">Taxonomy</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#0E0E0E]">
            Category Management
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm({
              ...emptyCat,
              sections: activeMainSections.map((s) => s.key),
            });
            setModalOpen(true);
          }}
          className="w-full sm:w-auto min-h-[40px] bg-[#0E0E0E] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#3A3A3A] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#E04B56]" /> Add Category
        </button>
      </div>

      {/* Admin Control to Enable / Hide Unisex Section Anytime */}
      <div className="bg-white border border-black/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E0E0E]">
            Unisex Option on Storefront
          </p>
          <p className="text-[11px] text-[#52525B] mt-0.5">
            Currently {unisexEnabled ? 'enabled' : 'hidden'}. Turn this on anytime you want to add Unisex categories and show Unisex in navigation &amp; filters.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 border ${
              unisexEnabled
                ? 'bg-[#8B0E18] text-white border-[#8B0E18]'
                : 'bg-[#FAFAFA] text-[#52525B] border-black/15'
            }`}
          >
            {unisexEnabled ? 'Shown' : 'Hidden'}
          </span>
          <ToggleSwitch
            checked={unisexEnabled}
            disabled={togglingUnisex}
            onChange={toggleUnisexOption}
            label="Toggle Unisex section visibility"
          />
        </div>
      </div>

      {/* Main Section Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {[{ key: 'all', label: 'All Sections' }, ...activeMainSections].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSectionFilter(tab.key)}
            className={`px-3.5 py-1.5 border font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
              sectionFilter === tab.key
                ? 'bg-[#0E0E0E] text-[#FAFAFA] border-[#0E0E0E]'
                : 'bg-white text-[#3A3A3A] border-black/15 hover:border-[#0E0E0E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && categories.length === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 animate-pulse">
          <div className="h-64 bg-white border border-black/10" />
          <div className="h-64 bg-white border border-black/10" />
          <div className="h-64 bg-white border border-black/10" />
        </div>
      )}

      {!loading && categories.length === 0 && (
        <div className="bg-white border border-black/10 p-10 text-center space-y-3">
          <p className="font-display text-lg font-extrabold uppercase text-[#0E0E0E]">
            No Categories Yet
          </p>
          <p className="text-xs text-[#52525B] max-w-md mx-auto">
            Create your first clothing category and assign it to Men, Women, or Unisex to display it in the store navigation and catalog filters.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {categories
          .filter((c) => categoryMatchesSection(c, sectionFilter))
          .map((c) => {
          const effStatus = c.status || (c.isActive === false ? 'hidden' : 'available');
          const badge = STATUS_BADGE[effStatus] || STATUS_BADGE.available;
          const catSections = getCategorySections(c);
          return (
            <div key={c._id} className="bg-white border border-black/10 flex flex-col">
              <div className="h-44 bg-[#F4F4F5] p-2 flex items-center justify-center overflow-hidden relative">
                <img src={resolveImageUrl(c.image)} alt={c.name} className="w-full h-full object-contain" />
                <span
                  className={`absolute top-2.5 left-2.5 text-[10px] font-bold px-2.5 py-0.5 uppercase ${badge.cls}`}
                >
                  {badge.label}
                </span>
                {c.parentCategory?.name && (
                  <span className="absolute top-2.5 right-2.5 bg-white/95 text-[#0E0E0E] text-[10px] font-bold px-2 py-0.5 uppercase border border-black/10">
                    Under {c.parentCategory.name}
                  </span>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between text-xs">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-extrabold uppercase text-[#0E0E0E]">{c.name}</h3>
                    {typeof c.productCount === 'number' && (
                      <span className="text-[10px] font-mono text-[#52525B] shrink-0">
                        {c.productCount} {c.productCount === 1 ? 'item' : 'items'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#52525B]">/{c.slug} • Order: {c.displayOrder}</p>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {activeMainSections.filter((s) => catSections.includes(s.key)).map((sec) => (
                      <span
                        key={sec.key}
                        className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-[#FAFAFA] border border-black/15 text-[#0E0E0E]"
                      >
                        {sec.label}
                      </span>
                    ))}
                  </div>
                  <p className="text-[#3A3A3A] mt-2 line-clamp-2">{c.description}</p>
                </div>
                <div className="flex flex-wrap justify-between items-center gap-2 mt-4 pt-3 border-t border-black/10">
                  <button
                    type="button"
                    onClick={() => toggleQuickStatus(c)}
                    className="min-h-[34px] text-[11px] font-semibold uppercase px-2.5 py-1 border border-black/20 text-[#0E0E0E] hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                  >
                    {effStatus === 'coming_soon' ? 'Make Available' : 'Set Coming Soon'}
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewCategory(c)}
                      aria-label={`Preview ${c.name}`}
                      title="Preview on website"
                      className="min-h-[36px] border border-black/20 px-2.5 py-1.5 font-semibold flex items-center gap-1 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="min-h-[36px] border border-black/20 px-3 py-1.5 font-semibold flex items-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`Delete ${c.name}`}
                      className="min-h-[36px] border border-red-200 bg-red-50 px-3 py-1.5 text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white text-[#0E0E0E] border border-black/15 rounded-2xl max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 bg-[#0E0E0E] text-white flex justify-between items-center shrink-0">
              <h3 className="font-display font-bold uppercase text-[#E04B56]">
                {editingId ? 'Edit Category' : 'New Category'}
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
                placeholder="Category Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
              />
              <input
                placeholder="Slug (auto-generated if blank)"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#3A3A3A] mb-1">
                    Parent Category
                  </label>
                  <select
                    value={form.parentCategory || ''}
                    onChange={(e) => setForm({ ...form, parentCategory: e.target.value })}
                    className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  >
                    <option value="">None (Top-Level)</option>
                    {topLevelOptions.map((opt) => (
                      <option key={opt._id} value={opt._id}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#3A3A3A] mb-1">
                    Availability Status
                  </label>
                  <select
                    value={form.status || 'available'}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value,
                        isActive: e.target.value !== 'hidden',
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  >
                    <option value="available">Available (Live)</option>
                    <option value="coming_soon">Coming Soon (Locked)</option>
                    <option value="hidden">Hidden (Inactive)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#3A3A3A] mb-1.5">
                  Show under Main Categories *
                </label>
                <div className="flex flex-wrap gap-2">
                  {activeMainSections.map((sec) => {
                    const active = getCategorySections(form).includes(sec.key);
                    return (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => {
                          const curr = getCategorySections(form);
                          if (active && curr.length === 1) {
                            showToast('Select at least one main category', 'info');
                            return;
                          }
                          const next = active
                            ? curr.filter((k) => k !== sec.key)
                            : [...curr, sec.key];
                          setForm({ ...form, sections: next });
                        }}
                        className={`rounded-full px-3.5 py-1.5 border text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                            : 'bg-white text-[#52525B] border-black/15 hover:border-[#0E0E0E]'
                        }`}
                      >
                        {sec.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <textarea
                rows={2}
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
              />
              <div className="space-y-1">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    placeholder="Image URL"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    className="flex-1 min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 min-w-0 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  />
                  <label className="rounded-full min-h-[38px] bg-[#0E0E0E] text-white px-4 py-1.5 cursor-pointer flex items-center justify-center gap-1.5 font-semibold shrink-0 hover:bg-[#3A3A3A] transition-colors">
                    <Upload className="w-3.5 h-3.5 text-[#E04B56]" /> Upload
                    <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
                  </label>
                </div>
                <p className="text-[11px] text-[#52525B]">
                  Recommended size: 900 × 1200 px (3:4 vertical portrait, JPG/WebP/PNG under 2 MB) for clean alignment.
                </p>
              </div>
              <input
                type="number"
                placeholder="Display Order"
                value={form.displayOrder}
                onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
                className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
              />
              <div className="flex flex-wrap gap-4 pt-1 text-[#0E0E0E]">
                <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={form.isActive && form.status !== 'hidden'}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setForm((prev) => ({
                        ...prev,
                        isActive: checked,
                        status: checked ? (prev.status === 'hidden' ? 'available' : prev.status) : 'hidden',
                      }));
                    }}
                    className="w-4 h-4 accent-[#0E0E0E]"
                  />
                  <span>Active</span>
                </label>
                {[
                  ['showInNavbar', 'Show in Navbar'],
                  ['showOnHome', 'Show on Home'],
                ].map(([k, lbl]) => (
                  <label key={k} className="flex items-center gap-1.5 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={form[k]}
                      onChange={(e) => setForm({ ...form, [k]: e.target.checked })}
                      className="w-4 h-4 accent-[#0E0E0E]"
                    />
                    <span>{lbl}</span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPreviewCategory(form)}
                  className="min-h-[40px] rounded-full border border-black/20 bg-white text-[#0E0E0E] py-2 text-[11px] font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:border-[#0E0E0E] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> Website Preview
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-full bg-[#0E0E0E] text-white py-2 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#3A3A3A] cursor-pointer"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewCategory && (
        <WebsitePreviewModal
          open={Boolean(previewCategory)}
          onClose={() => setPreviewCategory(null)}
          title={`Category Preview — ${previewCategory.name || 'Untitled Category'}`}
          subtitle="How this collection tile appears on the REDVEIN Homepage"
          urlPath={previewCategory.slug ? `/category/${previewCategory.slug}` : '/shop'}
        >
          <div className="p-6 sm:p-10 max-w-md mx-auto space-y-4">
            {(previewCategory.status === 'hidden' || previewCategory.isActive === false) && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2 text-xs font-semibold">
                Note: This category is set to Hidden and won&apos;t appear on the storefront.
              </div>
            )}
            <div className="flex flex-wrap gap-2 text-[11px] font-medium text-neutral-600">
              <span className="bg-white border border-black/10 px-2.5 py-1">
                Navbar: {previewCategory.showInNavbar !== false ? 'Visible' : 'Hidden'}
              </span>
              <span className="bg-white border border-black/10 px-2.5 py-1">
                Homepage: {previewCategory.showOnHome !== false ? 'Visible' : 'Hidden'}
              </span>
            </div>

            {previewCategory.parentCategory ? (
              <div className="bg-white border border-black/15 p-3 flex items-center gap-3.5 max-w-xs mx-auto shadow-xs">
                <div className="w-16 h-20 bg-[#FAFAFA] overflow-hidden shrink-0">
                  <img
                    src={resolveImageUrl(previewCategory.image)}
                    alt={previewCategory.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-wider text-[#52525B] truncate">
                    Sub-Collection
                  </p>
                  <p className="font-display font-bold text-sm uppercase text-[#0E0E0E] truncate">
                    {previewCategory.name || 'CATEGORY NAME'}
                  </p>
                  {previewCategory.status === 'coming_soon' ? (
                    <span className="inline-block mt-1 text-[10px] font-bold uppercase text-[#8B0E18]">
                      Coming Soon
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 mt-1 text-[11px] text-[#52525B]">
                      Explore <ArrowRight className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="group relative aspect-[3/4] max-w-[230px] mx-auto overflow-hidden border border-black/15 bg-[#F4F4F5] shadow-md">
                <img
                  src={resolveImageUrl(previewCategory.image)}
                  alt={previewCategory.name}
                  className={`w-full h-full object-contain ${
                    previewCategory.status === 'coming_soon' ? 'grayscale-[25%]' : ''
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                {previewCategory.status === 'coming_soon' && (
                  <span className="absolute top-2.5 left-2.5 bg-[#8B0E18] text-[#FAFAFA] border border-[#8B0E18]/50 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 shadow-md">
                    Coming Soon
                  </span>
                )}
                <div className="absolute bottom-0 inset-x-0 p-4 flex items-end justify-between gap-2 text-white">
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base uppercase tracking-tight truncate">
                      {previewCategory.name || 'CATEGORY NAME'}
                    </h3>
                    {previewCategory.status === 'coming_soon' && (
                      <p className="text-[10px] text-[#E04B56] font-medium uppercase tracking-wider mt-0.5">
                        Upcoming Drop
                      </p>
                    )}
                  </div>
                  <ArrowRight className="w-4 h-4 text-white shrink-0" />
                </div>
              </div>
            )}
          </div>
        </WebsitePreviewModal>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Products under this category will remain without this category assignment.`
            : ''
        }
        confirmLabel="Delete Category"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
