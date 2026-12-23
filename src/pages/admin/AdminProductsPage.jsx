import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Upload, X, Search, Download, Eye, FolderTree, Check } from 'lucide-react';
import api, { cachedGet, formatINR, getCachedSnapshot, invalidateApiCache, resolveImageUrl, setPageSEO } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useStore } from '../../context/StoreContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';
import { exportToExcel } from '../../utils/excelExport';
import {
  categoryMatchesSection,
  formatSectionLabel,
  getActiveMainSections,
  getCategorySections,
  isUnisexEnabled,
} from '../../utils/categories';

const DEFAULT_PRODUCTS_URL = '/products?includeInactive=true&limit=500&search=';
const DEFAULT_CATEGORIES_URL = '/categories?all=true';

const emptyForm = () => ({
  name: '',
  sku: '',
  category: '',
  gender: 'men',
  price: '',
  discountPrice: '',
  shortDescription: '',
  description: '',
  fitType: 'Boxy Streetwear Fit',
  fabricAndCare: '',
  sizeGuideType: 'tops',
  tags: '',
  isNewArrival: true,
  isBestSeller: false,
  isFeatured: false,
  isActive: true,
  images: [],
  colors: [{ name: 'Obsidian', hex: '#0E0E0E' }],
  variants: [
    { size: 'S', color: 'Obsidian', sku: '', stock: 10 },
    { size: 'M', color: 'Obsidian', sku: '', stock: 15 },
    { size: 'L', color: 'Obsidian', sku: '', stock: 15 },
    { size: 'XL', color: 'Obsidian', sku: '', stock: 10 },
  ],
});

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const { settings, refreshStore, updateSettings } = useStore();
  const unisexEnabled = isUnisexEnabled(settings);
  const activeMainSections = getActiveMainSections(settings);
  const [products, setProducts] = useState(
    () => getCachedSnapshot(DEFAULT_PRODUCTS_URL)?.products || []
  );
  const [categories, setCategories] = useState(
    () => getCachedSnapshot(DEFAULT_CATEGORIES_URL)?.categories || []
  );
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [loading, setLoading] = useState(() => !getCachedSnapshot(DEFAULT_PRODUCTS_URL));

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [previewProduct, setPreviewProduct] = useState(null);
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [catShowAll, setCatShowAll] = useState(false);
  const [catEditingId, setCatEditingId] = useState(null);
  const [catSaving, setCatSaving] = useState(false);
  const [catDeletingId, setCatDeletingId] = useState('');
  const [catDraft, setCatDraft] = useState({
    name: '',
    parentCategory: '',
    sections: ['men'],
    status: 'available',
  });

  const loadData = async (force = false) => {
    const genderParam = genderFilter !== 'all' ? `&gender=${genderFilter}` : '';
    const prodUrl = `/products?includeInactive=true&limit=500&search=${encodeURIComponent(search)}${genderParam}`;
    const snap = !force ? getCachedSnapshot(prodUrl) : null;
    if (!snap) setLoading(true);
    try {
      const [prodData, catData] = await Promise.all([
        cachedGet(prodUrl, { ttlMs: 30000, force }),
        cachedGet(DEFAULT_CATEGORIES_URL, { ttlMs: 30000, force }),
      ]);
      setProducts(prodData.products || []);
      setCategories(catData.categories || []);
    } catch {
      showToast('Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Product Management | REDVEIN Admin');
    if (!search.trim() && genderFilter === 'all') {
      loadData(false);
      return;
    }
    const t = setTimeout(() => {
      loadData(false);
    }, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, genderFilter]);

  const openCreate = () => {
    setEditingId(null);
    const f = emptyForm();
    const firstMatch = categories.find((c) => categoryMatchesSection(c, f.gender));
    f.category = firstMatch?._id || categories[0]?._id || '';
    setForm(f);
    setCatManagerOpen(false);
    setCatEditingId(null);
    setCatDraft({ name: '', parentCategory: '', sections: [f.gender], status: 'available' });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    const normalizedGender = ['men', 'women', 'unisex'].includes(p.gender) ? p.gender : 'men';
    setEditingId(p._id);
    setForm({
      name: p.name,
      sku: p.sku,
      category: p.category?._id || p.category || '',
      gender: normalizedGender,
      price: p.price,
      discountPrice: p.discountPrice || '',
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      fitType: p.fitType || '',
      fabricAndCare: p.fabricAndCare || '',
      sizeGuideType: p.sizeGuideType || 'tops',
      tags: (p.tags || []).join(', '),
      isNewArrival: p.isNewArrival,
      isBestSeller: p.isBestSeller,
      isFeatured: p.isFeatured,
      isActive: p.isActive,
      images: p.images || [],
      colors: p.colors?.length ? p.colors : [{ name: 'Obsidian', hex: '#0E0E0E' }],
      variants: p.variants?.length ? p.variants : [],
    });
    setCatManagerOpen(false);
    setCatEditingId(null);
    const rawSections = [normalizedGender];
    setCatDraft({ name: '', parentCategory: '', sections: rawSections, status: 'available' });
    setModalOpen(true);
  };

  const sectionCategories = categories.filter((c) => categoryMatchesSection(c, form.gender || 'men'));
  const modalVisibleCategories = sectionCategories.some((c) => c._id === form.category)
    ? sectionCategories
    : [
        ...sectionCategories,
        ...categories.filter((c) => c._id === form.category),
      ];

  const handleSelectProductSection = (nextSection) => {
    setForm((prev) => {
      const matching = categories.filter((c) => categoryMatchesSection(c, nextSection));
      const keepExisting = matching.some((c) => c._id === prev.category);
      return {
        ...prev,
        gender: nextSection,
        category: keepExisting ? prev.category : matching[0]?._id || '',
      };
    });
    if (!catEditingId) {
      setCatDraft((prev) => ({ ...prev, sections: [nextSection] }));
    }
  };

  const reloadCategories = async () => {
    invalidateApiCache('/categories');
    invalidateApiCache('/products');
    invalidateApiCache('/storefront/bootstrap');
    const catData = await cachedGet(DEFAULT_CATEGORIES_URL, { ttlMs: 30000, force: true });
    const nextCats = catData.categories || [];
    setCategories(nextCats);
    refreshStore();
    return nextCats;
  };

  const handleQuickMakeAvailable = async (cat) => {
    if (!cat?._id) return;
    setCatSaving(true);
    try {
      await api.put(`/categories/${cat._id}`, { status: 'available', isActive: true });
      await reloadCategories();
      showToast(`${cat.name} is now Available for purchase`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update category status', 'error');
    } finally {
      setCatSaving(false);
    }
  };

  const handleSaveInlineCategory = async () => {
    if (!catDraft.name.trim()) {
      showToast('Category name is required', 'error');
      return;
    }
    const cleanSections =
      Array.isArray(catDraft.sections) && catDraft.sections.length > 0
        ? catDraft.sections
        : [form.gender || 'men'];
    setCatSaving(true);
    try {
      const payload = {
        name: catDraft.name.trim(),
        parentCategory: catDraft.parentCategory || null,
        sections: cleanSections,
        status: catDraft.status || 'available',
        isActive: catDraft.status !== 'hidden',
      };
      let savedCat = null;
      if (catEditingId) {
        const { data } = await api.put(`/categories/${catEditingId}`, payload);
        savedCat = data.category;
        showToast('Category updated');
      } else {
        const { data } = await api.post('/categories', payload);
        savedCat = data.category;
        showToast('Category created');
      }
      const nextCats = await reloadCategories();
      if (savedCat?._id && cleanSections.includes(form.gender || 'men')) {
        setForm((prev) => ({ ...prev, category: savedCat._id }));
      } else if (nextCats.length > 0 && !nextCats.some((c) => c._id === form.category)) {
        const firstForSec = nextCats.find((c) => categoryMatchesSection(c, form.gender || 'men'));
        setForm((prev) => ({ ...prev, category: firstForSec?._id || '' }));
      }
      setCatEditingId(null);
      setCatDraft({ name: '', parentCategory: '', sections: [form.gender || 'men'], status: 'available' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save category', 'error');
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteInlineCategory = async (cat) => {
    setCatDeletingId(cat._id);
    try {
      await api.delete(`/categories/${cat._id}`);
      const nextCats = await reloadCategories();
      if (form.category === cat._id) {
        const fallback = nextCats.find((c) => categoryMatchesSection(c, form.gender || 'men'));
        setForm((prev) => ({ ...prev, category: fallback?._id || '' }));
      }
      if (catEditingId === cat._id) {
        setCatEditingId(null);
        setCatDraft({ name: '', parentCategory: '', sections: [form.gender || 'men'], status: 'available' });
      }
      showToast(`Deleted category "${cat.name}"`, 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot delete category', 'error');
    } finally {
      setCatDeletingId('');
    }
  };

  const handleImageUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    const fd = new FormData();
    for (const file of files) fd.append('images', file);

    try {
      const { data } = await api.post('/upload?folder=products', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploaded = (data.files || []).map((f) => ({ url: f.url, alt: form.name || 'Product' }));
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploaded] }));
      showToast(`${uploaded.length} image(s) uploaded`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        discountPrice: form.discountPrice ? Number(form.discountPrice) : null,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        variants: form.variants.map((v, idx) => ({
          ...v,
          stock: Number(v.stock) || 0,
          sku: v.sku || `${form.sku || 'RF'}-${v.color.slice(0, 3).toUpperCase()}-${v.size}-${idx}`,
        })),
      };

      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        showToast('Product updated');
      } else {
        await api.post('/products', payload);
        showToast('Product created');
      }
      invalidateApiCache('/products');
      invalidateApiCache('/categories');
      invalidateApiCache('/storefront/bootstrap');
      invalidateApiCache('/admin/dashboard');
      refreshStore();
      setModalOpen(false);
      loadData(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id, field) => {
    try {
      const { data } = await api.patch(`/products/${id}/toggle`, { field });
      setProducts((prev) => prev.map((p) => (p._id === id ? { ...p, ...data.product } : p)));
      invalidateApiCache('/products');
      invalidateApiCache('/categories');
      invalidateApiCache('/storefront/bootstrap');
      refreshStore();
    } catch {
      showToast('Toggle failed', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget._id}`);
      setProducts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      invalidateApiCache('/products');
      invalidateApiCache('/categories');
      invalidateApiCache('/storefront/bootstrap');
      invalidateApiCache('/admin/dashboard');
      refreshStore();
      setDeleteTarget(null);
      showToast('Product deleted', 'info');
    } catch {
      showToast('Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportExcel = async () => {
    if (!products.length) {
      showToast('No products to export', 'info');
      return;
    }
    setExporting(true);
    try {
      const rows = products.map((p) => ({
        'Product Name': p.name || '',
        'Product SKU': p.sku || '',
        Section: formatSectionLabel(p.gender),
        Category: p.category?.name || '',
        'MRP (INR)': Number(p.price || 0),
        'Discount Price (INR)': p.discountPrice ? Number(p.discountPrice) : '',
        'Total Stock': Number(p.totalStock || 0),
        'Units Sold': Number(p.soldCount || 0),
        Variants: (p.variants || [])
          .map((v) => `${v.color}/${v.size} [${v.sku}]: ${v.stock}`)
          .join(' | '),
        'New Drop': p.isNewArrival ? 'Yes' : 'No',
        'Best Seller': p.isBestSeller ? 'Yes' : 'No',
        Featured: p.isFeatured ? 'Yes' : 'No',
        Active: p.isActive ? 'Active' : 'Hidden',
        'Fit Type': p.fitType || '',
        Tags: (p.tags || []).join(', '),
      }));
      await exportToExcel({
        rows,
        sheetName: 'Products',
        filename: `redvein-products-${new Date().toISOString().slice(0, 10)}.xlsx`,
      });
      showToast(`Exported ${rows.length} product(s) to Excel`);
    } catch {
      showToast('Failed to export products', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">Catalog</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#0E0E0E]">
            Product Management
          </h1>
        </div>
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="bright-field-wrap flex items-center px-3 min-h-[40px] w-full sm:w-52">
            <Search className="w-4 h-4 text-[#52525B] mr-2 shrink-0" />
            <input
              placeholder="Search name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="text-xs focus:outline-none w-full min-w-0 py-2 text-[#0E0E0E]"
            />
          </div>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exporting}
            className="min-h-[40px] border border-[#0E0E0E] bg-white text-[#0E0E0E] px-4 py-2 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> {exporting ? 'Exporting...' : 'Export Excel'}
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[40px] bg-[#0E0E0E] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#3A3A3A] transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 text-[#E04B56]" /> Add Product
          </button>
        </div>
      </div>

      {/* Section Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {[
          { key: 'all', label: 'All Products' },
          ...activeMainSections,
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setGenderFilter(tab.key)}
            className={`px-3.5 py-1.5 border font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
              genderFilter === tab.key
                ? 'bg-[#0E0E0E] text-[#FAFAFA] border-[#0E0E0E]'
                : 'bg-white text-[#3A3A3A] border-black/15 hover:border-[#0E0E0E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Mobile Cards (< 768px) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="bg-white border border-black/10 p-6 text-center text-xs text-[#52525B]">
            Loading products...
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white border border-black/10 p-6 text-center text-xs text-[#52525B]">
            No products found.
          </div>
        ) : (
          products.map((p) => (
            <div key={p._id} className="bg-white border border-black/10 p-4 space-y-3 text-xs">
              <div className="flex items-start gap-3">
                <img
                  src={resolveImageUrl(p.images?.[0]?.url)}
                  alt={p.name}
                  className="w-14 h-16 object-cover bg-[#FAFAFA] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-bold uppercase text-[#0E0E0E] truncate">{p.name}</p>
                  <p className="text-[11px] text-[#52525B] truncate">
                    SKU: {p.sku} • {formatSectionLabel(p.gender)} • {p.category?.name || '-'}
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-1.5">
                    <div>
                      <span className="font-bold text-[#0E0E0E] tabular-nums">
                        {formatINR(p.discountPrice || p.price)}
                      </span>
                      {p.discountPrice && (
                        <span className="text-[#52525B] line-through ml-1.5 text-[11px]">
                          {formatINR(p.price)}
                        </span>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 font-bold text-[10px] tabular-nums ${
                        p.totalStock <= 10
                          ? 'bg-red-50 text-red-700'
                          : 'bg-[#FAFAFA] text-[#0E0E0E]'
                      }`}
                    >
                      Stock: {p.totalStock}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-black/10">
                {[
                  ['isNewArrival', 'New Drop'],
                  ['isBestSeller', 'Best Seller'],
                  ['isActive', 'Active'],
                ].map(([field, label]) => (
                  <label key={field} className="flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-[#3A3A3A]">
                    <input
                      type="checkbox"
                      checked={p[field]}
                      onChange={() => handleToggle(p._id, field)}
                      className="w-4 h-4 accent-[#0E0E0E] cursor-pointer"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPreviewProduct(p)}
                  className="min-h-[38px] border border-black/15 bg-white text-[#0E0E0E] font-semibold flex items-center justify-center gap-1 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="min-h-[38px] border border-black/15 bg-[#FAFAFA] text-[#0E0E0E] font-semibold flex items-center justify-center gap-1 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(p)}
                  className="min-h-[38px] border border-red-200 bg-red-50 text-red-700 font-semibold flex items-center justify-center gap-1 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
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
              <th className="p-3.5 text-left font-semibold">Product</th>
              <th className="p-3.5 text-left font-semibold">Section</th>
              <th className="p-3.5 text-left font-semibold">Category</th>
              <th className="p-3.5 text-left font-semibold">Price</th>
              <th className="p-3.5 text-center font-semibold">Stock</th>
              <th className="p-3.5 text-center font-semibold">New Drop</th>
              <th className="p-3.5 text-center font-semibold">Best Seller</th>
              <th className="p-3.5 text-center font-semibold">Active</th>
              <th className="p-3.5 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {loading ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-[#52525B]">Loading products...</td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p._id} className="hover:bg-[#FAFAFA]/50 transition-colors">
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveImageUrl(p.images?.[0]?.url)}
                        alt={p.name}
                        className="w-11 h-14 object-cover bg-[#FAFAFA] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-bold uppercase text-[#0E0E0E]">{p.name}</p>
                        <p className="text-[11px] text-[#52525B]">SKU: {p.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        p.gender === 'women'
                          ? 'bg-[#8B0E18] text-[#FAFAFA]'
                          : p.gender === 'unisex'
                          ? 'bg-neutral-700 text-[#FAFAFA]'
                          : 'bg-[#0E0E0E] text-[#FAFAFA]'
                      }`}
                    >
                      {formatSectionLabel(p.gender)}
                    </span>
                  </td>
                  <td className="p-3.5 whitespace-nowrap">{p.category?.name || '-'}</td>
                  <td className="p-3.5 whitespace-nowrap tabular-nums">
                    <span className="font-bold text-[#0E0E0E]">{formatINR(p.discountPrice || p.price)}</span>
                    {p.discountPrice && (
                      <span className="text-[#52525B] line-through ml-1.5">{formatINR(p.price)}</span>
                    )}
                  </td>
                  <td className="p-3.5 text-center">
                    <span
                      className={`px-2 py-0.5 font-bold tabular-nums ${
                        p.totalStock <= 10 ? 'bg-red-50 text-red-700' : 'bg-[#FAFAFA] text-[#0E0E0E]'
                      }`}
                    >
                      {p.totalStock}
                    </span>
                  </td>
                  <td className="p-3.5 text-center">
                    <input
                      type="checkbox"
                      checked={p.isNewArrival}
                      onChange={() => handleToggle(p._id, 'isNewArrival')}
                      className="w-4 h-4 accent-[#0E0E0E] cursor-pointer"
                    />
                  </td>
                  <td className="p-3.5 text-center">
                    <input
                      type="checkbox"
                      checked={p.isBestSeller}
                      onChange={() => handleToggle(p._id, 'isBestSeller')}
                      className="w-4 h-4 accent-[#0E0E0E] cursor-pointer"
                    />
                  </td>
                  <td className="p-3.5 text-center">
                    <input
                      type="checkbox"
                      checked={p.isActive}
                      onChange={() => handleToggle(p._id, 'isActive')}
                      className="w-4 h-4 accent-[#0E0E0E] cursor-pointer"
                    />
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewProduct(p)}
                        aria-label={`Preview ${p.name}`}
                        title="Website Preview"
                        className="p-2 border border-black/15 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Edit ${p.name}`}
                        className="p-2 border border-black/15 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        aria-label={`Delete ${p.name}`}
                        className="p-2 border border-black/15 text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white text-[#0E0E0E] border border-black/15 rounded-2xl w-full max-w-4xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 sm:p-5 bg-[#0E0E0E] text-white flex items-center justify-between shrink-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#E04B56]">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close product modal"
                className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block font-semibold uppercase text-[#3A3A3A]">
                      Main Category *
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        const nextVal = !unisexEnabled;
                        try {
                          const { data } = await api.put('/settings', {
                            homepageSections: { showUnisex: nextVal },
                          });
                          if (data?.settings) updateSettings(data.settings);
                          invalidateApiCache('/storefront/bootstrap');
                          invalidateApiCache('/settings');
                          if (!nextVal && form.gender === 'unisex') {
                            handleSelectProductSection('men');
                          }
                          await refreshStore();
                          showToast(nextVal ? 'Unisex option enabled' : 'Unisex option hidden');
                        } catch {
                          showToast('Failed to toggle Unisex option', 'error');
                        }
                      }}
                      className="text-[10px] font-bold uppercase tracking-wider text-[#8B0E18] hover:underline cursor-pointer"
                    >
                      {unisexEnabled ? 'Hide Unisex' : '+ Enable Unisex'}
                    </button>
                  </div>
                  <div className={`grid gap-2 ${activeMainSections.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                    {activeMainSections.map((sec) => {
                      const active = (form.gender || 'men') === sec.key;
                      return (
                        <button
                          key={sec.key}
                          type="button"
                          onClick={() => handleSelectProductSection(sec.key)}
                          className={`min-h-[40px] border font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                            active
                              ? sec.key === 'women'
                                ? 'bg-[#8B0E18] text-white border-[#8B0E18]'
                                : 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                              : 'bg-white text-[#52525B] border-black/15 hover:border-[#0E0E0E]'
                          }`}
                        >
                          {sec.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block font-semibold uppercase text-[#3A3A3A]">
                      Clothing Option ({formatSectionLabel(form.gender)}) *
                    </label>
                    <button
                      type="button"
                      onClick={() => setCatManagerOpen((o) => !o)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#8B0E18] hover:text-[#0E0E0E] cursor-pointer"
                    >
                      <FolderTree className="w-3.5 h-3.5" />
                      {catManagerOpen ? 'Hide Manager' : 'Manage Categories'}
                    </button>
                  </div>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2 bg-white"
                  >
                    <option value="">Select Clothing Option</option>
                    {modalVisibleCategories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.parentCategory?.name ? `${c.parentCategory.name} → ` : ''}
                        {c.name}
                        {c.status === 'coming_soon' ? ' (Coming Soon)' : ''}
                      </option>
                    ))}
                  </select>
                  {(() => {
                    const selectedCat = categories.find((c) => c._id === form.category);
                    if (selectedCat?.status !== 'coming_soon') return null;
                    return (
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#8B0E18]/30 bg-[#8B0E18]/5 px-2.5 py-1.5 text-[11px] text-[#0E0E0E]">
                        <span>
                          <strong>{selectedCat.name}</strong> category is set to Coming Soon, so products inside it show as Coming Soon.
                        </span>
                        <button
                          type="button"
                          disabled={catSaving}
                          onClick={() => handleQuickMakeAvailable(selectedCat)}
                          className="shrink-0 rounded-full bg-[#0E0E0E] text-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider hover:bg-[#8B0E18] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {catSaving ? 'Updating...' : 'Make Available'}
                        </button>
                      </div>
                    );
                  })()}
                </div>

                {catManagerOpen && (
                  <div className="sm:col-span-2 rounded-xl border border-black/15 bg-[#FAFAFA] p-3.5 sm:p-4 space-y-3.5 text-[#0E0E0E]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-2.5">
                      <div>
                        <p className="font-bold uppercase tracking-wider text-[#0E0E0E]">
                          {catEditingId ? 'Edit Clothing Category' : 'Manage Clothing Categories'}
                        </p>
                        <p className="text-[11px] text-[#52525B]">
                          Add, edit, or delete clothing options directly in the database.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCatShowAll((s) => !s)}
                        className="text-[11px] font-semibold underline text-[#52525B] hover:text-[#0E0E0E] cursor-pointer"
                      >
                        {catShowAll
                          ? `Show ${formatSectionLabel(form.gender)} only`
                          : `Show all (${categories.length})`}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                      <div className="sm:col-span-4">
                        <label className="block text-[10px] font-semibold uppercase text-[#52525B] mb-1">
                          Category Name *
                        </label>
                        <input
                          value={catDraft.name}
                          onChange={(e) => setCatDraft({ ...catDraft, name: e.target.value })}
                          placeholder="e.g. Cargo Shorts, Crop Tops..."
                          className="w-full min-h-[36px] border border-black/20 bg-white px-2.5 py-1.5"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] font-semibold uppercase text-[#52525B] mb-1">
                          Parent Category
                        </label>
                        <select
                          value={catDraft.parentCategory}
                          onChange={(e) => setCatDraft({ ...catDraft, parentCategory: e.target.value })}
                          className="w-full min-h-[36px] border border-black/20 bg-white px-2.5 py-1.5"
                        >
                          <option value="">None (Top-Level)</option>
                          {categories
                            .filter((c) => !c.parentCategory && c._id !== catEditingId)
                            .map((c) => (
                              <option key={c._id} value={c._id}>
                                {c.name}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-semibold uppercase text-[#52525B] mb-1">
                          Status
                        </label>
                        <select
                          value={catDraft.status}
                          onChange={(e) => setCatDraft({ ...catDraft, status: e.target.value })}
                          className="w-full min-h-[36px] border border-black/20 bg-white px-2 py-1.5"
                        >
                          <option value="available">Available</option>
                          <option value="coming_soon">Coming Soon</option>
                          <option value="hidden">Hidden</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3 flex gap-1.5">
                        <button
                          type="button"
                          disabled={catSaving}
                          onClick={handleSaveInlineCategory}
                          className="flex-1 min-h-[36px] rounded-full bg-[#0E0E0E] text-white px-3 py-1.5 font-bold uppercase tracking-wider hover:bg-[#8B0E18] transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {catSaving ? 'Saving...' : catEditingId ? 'Update' : 'Add'}
                        </button>
                        {catEditingId && (
                          <button
                            type="button"
                            onClick={() => {
                              setCatEditingId(null);
                              setCatDraft({
                                name: '',
                                parentCategory: '',
                                sections: [form.gender || 'men'],
                                status: 'available',
                              });
                            }}
                            className="min-h-[36px] rounded-full border border-black/20 bg-white px-3 text-[#0E0E0E] hover:border-[#0E0E0E] cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-semibold uppercase text-[#52525B] mr-1">
                        Assign to Sections:
                      </span>
                      {activeMainSections.map((sec) => {
                        const isChecked = (catDraft.sections || []).includes(sec.key);
                        return (
                          <button
                            key={sec.key}
                            type="button"
                            onClick={() => {
                              const curr = catDraft.sections || [];
                              if (isChecked && curr.length === 1) {
                                showToast('Select at least one section', 'info');
                                return;
                              }
                              setCatDraft({
                                ...catDraft,
                                sections: isChecked
                                  ? curr.filter((k) => k !== sec.key)
                                  : [...curr, sec.key],
                              });
                            }}
                            className={`rounded-full px-2.5 py-1 border text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                              isChecked
                                ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                                : 'bg-white text-[#52525B] border-black/20 hover:border-[#0E0E0E]'
                            }`}
                          >
                            {sec.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="max-h-44 overflow-y-auto divide-y divide-black/10 rounded-xl border border-black/10 bg-white">
                      {(catShowAll ? categories : sectionCategories).map((c) => {
                        const secs = getCategorySections(c);
                        return (
                          <div
                            key={c._id}
                            className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-[#0E0E0E]">
                                  {c.parentCategory?.name ? `${c.parentCategory.name} → ` : ''}
                                  {c.name}
                                </span>
                                {secs.map((sk) => (
                                  <span
                                    key={sk}
                                    className="px-1.5 py-0.5 text-[9px] font-bold uppercase bg-[#FAFAFA] border border-black/15 text-[#3A3A3A]"
                                  >
                                    {formatSectionLabel(sk)}
                                  </span>
                                ))}
                                {typeof c.productCount === 'number' && (
                                  <span className="text-[10px] text-[#52525B]">
                                    ({c.productCount})
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setCatEditingId(c._id);
                                  setCatDraft({
                                    name: c.name || '',
                                    parentCategory: c.parentCategory?._id || c.parentCategory || '',
                                    sections: getCategorySections(c),
                                    status: c.status || (c.isActive === false ? 'hidden' : 'available'),
                                  });
                                }}
                                aria-label={`Edit category ${c.name}`}
                                className="p-1.5 rounded-full border border-black/15 text-[#3A3A3A] hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={catDeletingId === c._id}
                                onClick={() => handleDeleteInlineCategory(c)}
                                aria-label={`Delete category ${c.name}`}
                                className="p-1.5 rounded-full border border-red-200 bg-red-50 text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-semibold uppercase mb-1 text-[#3A3A3A]">Product Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase mb-1 text-[#3A3A3A]">Base SKU *</label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    placeholder="RF-TS-011"
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2 uppercase"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold uppercase mb-1 text-[#3A3A3A]">MRP Price (₹) *</label>
                    <input
                      type="number"
                      required
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase mb-1 text-[#3A3A3A]">Sale Price (₹)</label>
                    <input
                      type="number"
                      value={form.discountPrice}
                      onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                      className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase mb-1 text-[#3A3A3A]">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-black/20 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold uppercase mb-1 text-[#3A3A3A]">Fit Type</label>
                  <input
                    value={form.fitType}
                    onChange={(e) => setForm({ ...form, fitType: e.target.value })}
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase mb-1 text-[#3A3A3A]">Size Guide Type</label>
                  <select
                    value={form.sizeGuideType}
                    onChange={(e) => setForm({ ...form, sizeGuideType: e.target.value })}
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2 bg-white"
                  >
                    <option value="tops">Tops / Tees / Shirts</option>
                    <option value="hoodies">Hoodies &amp; Sweatshirts</option>
                    <option value="bottoms">Bottom Wear / Cargos</option>
                    <option value="accessories">Caps &amp; Accessories (Free Size)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase mb-1 text-[#3A3A3A]">Tags (comma separated)</label>
                  <input
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase mb-1 text-[#3A3A3A]">
                  Fabric &amp; Care <span className="font-normal normal-case text-[#52525B]">(optional)</span>
                </label>
                <input
                  placeholder="e.g. 100% Cotton (240 GSM). Cold machine wash. (leave blank if not applicable)"
                  value={form.fabricAndCare}
                  onChange={(e) => setForm({ ...form, fabricAndCare: e.target.value })}
                  className="w-full min-h-[40px] border border-black/20 px-3 py-2"
                />
              </div>

              {/* Multi Image Upload */}
              <div className="rounded-xl border border-black/15 p-3.5 sm:p-4 bg-[#FAFAFA] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold uppercase text-[#0E0E0E] block">Product Images</span>
                    <span className="text-[11px] text-[#52525B]">
                      Recommended size: 1200 × 1600 px (3:4 vertical portrait, JPG/WebP/PNG under 2 MB) with garment centered.
                    </span>
                  </div>
                  <label className="rounded-full min-h-[36px] bg-[#0E0E0E] text-white px-4 py-1.5 cursor-pointer flex items-center gap-1.5 font-semibold uppercase hover:bg-[#3A3A3A] transition-colors">
                    <Upload className="w-3.5 h-3.5 text-[#E04B56]" />
                    {uploading ? 'Uploading...' : 'Upload Files'}
                    <input type="file" multiple accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    placeholder="Or paste image URL (/uploads/catalog/tee-black.jpg)"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    className="flex-1 min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!imageUrlInput.trim()) return;
                      setForm((prev) => ({
                        ...prev,
                        images: [...prev.images, { url: imageUrlInput.trim(), alt: prev.name }],
                      }));
                      setImageUrlInput('');
                    }}
                    className="rounded-full min-h-[38px] border border-black/20 bg-white text-[#0E0E0E] px-4 py-1.5 font-semibold uppercase hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    Add URL
                  </button>
                </div>

                <div className="flex flex-wrap gap-3">
                  {form.images.map((img, i) => (
                    <div key={i} className="relative w-20 h-24 rounded-xl border border-black/15 bg-white p-1">
                      <img src={resolveImageUrl(img.url)} alt="" className="w-full h-full object-contain" />
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="absolute -top-2 -right-2 bg-red-700 text-white rounded-full p-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Colors */}
              <div className="rounded-xl border border-black/15 p-3.5 sm:p-4 bg-[#FAFAFA] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold uppercase text-[#0E0E0E]">Colors</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        colors: [...prev.colors, { name: 'Bone', hex: '#EFECE4' }],
                      }))
                    }
                    className="rounded-full border border-black/20 bg-white text-[#0E0E0E] px-3.5 py-1 uppercase font-semibold hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                  >
                    + Add Color
                  </button>
                </div>
                {form.colors.map((c, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      value={c.name}
                      onChange={(e) => {
                        const copy = [...form.colors];
                        copy[idx].name = e.target.value;
                        setForm({ ...form, colors: copy });
                      }}
                      placeholder="Color name"
                      className="rounded-xl bg-white border border-black/15 px-2.5 py-2 flex-1 min-w-0 min-h-[38px]"
                    />
                    <input
                      type="color"
                      value={c.hex}
                      onChange={(e) => {
                        const copy = [...form.colors];
                        copy[idx].hex = e.target.value;
                        setForm({ ...form, colors: copy });
                      }}
                      className="w-10 h-9 rounded-lg border border-black/20 cursor-pointer shrink-0"
                    />
                    <button
                      type="button"
                      aria-label="Remove color"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          colors: prev.colors.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-red-600 hover:text-red-800 p-2 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Variants */}
              <div className="rounded-xl border border-black/15 p-3.5 sm:p-4 bg-[#FAFAFA] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold uppercase text-[#0E0E0E]">Size / Color Variants &amp; Stock</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        variants: [
                          ...prev.variants,
                          {
                            size: 'M',
                            color: prev.colors[0]?.name || 'Obsidian',
                            sku: '',
                            stock: 10,
                          },
                        ],
                      }))
                    }
                    className="rounded-full border border-black/20 bg-white text-[#0E0E0E] px-3.5 py-1 uppercase font-semibold hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
                  >
                    + Add Variant
                  </button>
                </div>
                <div className="space-y-3 sm:space-y-2">
                  {form.variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center border sm:border-0 border-black/10 p-2.5 sm:p-0 bg-[#FAFAFA]/40 sm:bg-transparent"
                    >
                      <div className="sm:col-span-2">
                        <span className="sm:hidden block text-[10px] font-semibold text-[#52525B] mb-0.5">Size</span>
                        <input
                          placeholder="Size"
                          value={v.size}
                          onChange={(e) => {
                            const copy = [...form.variants];
                            copy[idx].size = e.target.value.toUpperCase();
                            setForm({ ...form, variants: copy });
                          }}
                          className="w-full min-h-[38px] border border-black/20 bg-white px-2.5 py-1.5"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <span className="sm:hidden block text-[10px] font-semibold text-[#52525B] mb-0.5">Color</span>
                        <input
                          placeholder="Color"
                          value={v.color}
                          onChange={(e) => {
                            const copy = [...form.variants];
                            copy[idx].color = e.target.value;
                            setForm({ ...form, variants: copy });
                          }}
                          className="w-full min-h-[38px] border border-black/20 bg-white px-2.5 py-1.5"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <span className="sm:hidden block text-[10px] font-semibold text-[#52525B] mb-0.5">SKU</span>
                        <input
                          placeholder="Variant SKU"
                          value={v.sku}
                          onChange={(e) => {
                            const copy = [...form.variants];
                            copy[idx].sku = e.target.value.toUpperCase();
                            setForm({ ...form, variants: copy });
                          }}
                          className="w-full min-h-[38px] border border-black/20 bg-white px-2.5 py-1.5"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <span className="sm:hidden block text-[10px] font-semibold text-[#52525B] mb-0.5">Stock</span>
                        <input
                          type="number"
                          placeholder="Stock"
                          value={v.stock}
                          onChange={(e) => {
                            const copy = [...form.variants];
                            copy[idx].stock = e.target.value;
                            setForm({ ...form, variants: copy });
                          }}
                          className="w-full min-h-[38px] border border-black/20 bg-white px-2.5 py-1.5"
                        />
                      </div>
                      <button
                        type="button"
                        aria-label="Remove variant"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.filter((_, i) => i !== idx),
                          }))
                        }
                        className="col-span-2 sm:col-span-1 text-red-700 flex items-center justify-center py-2 border border-red-200 sm:border-0 bg-red-50 sm:bg-transparent cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span className="sm:hidden ml-1.5 font-semibold">Remove</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-4 sm:gap-6 pt-1">
                {[
                  ['isActive', 'Active on Store'],
                  ['isNewArrival', 'New Arrival'],
                  ['isBestSeller', 'Best Seller'],
                  ['isFeatured', 'Featured'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                      className="w-4 h-4 accent-[#0E0E0E]"
                    />
                    <span className="uppercase font-semibold text-[#3A3A3A]">{label}</span>
                  </label>
                ))}
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-between gap-2.5 pt-4 border-t border-black/15">
                <button
                  type="button"
                  onClick={() => setPreviewProduct(form)}
                  className="min-h-[40px] rounded-full border border-black/20 bg-white text-[#0E0E0E] px-5 py-2 text-[11px] uppercase font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#0E0E0E] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> Website Preview
                </button>
                <div className="flex flex-col-reverse sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="min-h-[40px] rounded-full border border-black/20 bg-white px-5 py-2 text-[11px] uppercase font-semibold text-[#0E0E0E] hover:border-[#0E0E0E] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[40px] rounded-full bg-[#0E0E0E] text-white px-7 py-2 text-[11px] uppercase font-semibold hover:bg-[#3A3A3A] cursor-pointer"
                  >
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewProduct && (() => {
        const priceNum = Number(previewProduct.price) || 0;
        const discNum = Number(previewProduct.discountPrice) || 0;
        const effectivePrice = discNum > 0 && discNum < priceNum ? discNum : priceNum;
        const discountPct =
          discNum > 0 && discNum < priceNum && priceNum > 0
            ? Math.round(((priceNum - discNum) / priceNum) * 100)
            : 0;
        const totalStock = (previewProduct.variants || []).reduce(
          (sum, v) => sum + (Number(v.stock) || 0),
          0
        );
        const sizes = [...new Set((previewProduct.variants || []).map((v) => v.size).filter(Boolean))];
        const categoryName =
          previewProduct.category?.name ||
          categories.find((c) => c._id === previewProduct.category)?.name ||
          'Streetwear';

        return (
          <WebsitePreviewModal
            open={Boolean(previewProduct)}
            onClose={() => setPreviewProduct(null)}
            title={`Product Website Preview — ${previewProduct.name || 'Untitled Product'}`}
            subtitle="Storefront Product Card & Detail Page preview"
            urlPath={previewProduct.slug ? `/product/${previewProduct.slug}` : '/shop'}
          >
            <div className="p-4 sm:p-8 space-y-6">
              {previewProduct.isActive === false && (
                <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2 text-xs font-semibold">
                  Note: &quot;Active on Store&quot; is unchecked — customers cannot see this product until enabled.
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Storefront Catalog Card Preview */}
                <div className="lg:col-span-5 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                    Catalog Grid Card View
                  </p>
                  <div className="bg-white border border-black/10 max-w-xs mx-auto lg:mx-0">
                    <div className="relative aspect-[3/4] overflow-hidden bg-[#E9EAEE]">
                      <img
                        src={resolveImageUrl(previewProduct.images?.[0]?.url)}
                        alt={previewProduct.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
                        {totalStock <= 0 ? (
                          <span className="bg-[#0E0E0E] text-white text-[10px] font-mono px-2 py-0.5 uppercase">
                            Sold Out
                          </span>
                        ) : (
                          <>
                            {previewProduct.isNewArrival && (
                              <span className="bg-[#FAFAFA] text-[#0E0E0E] border border-black/20 text-[10px] font-mono font-bold px-2 py-0.5 uppercase">
                                New Drop
                              </span>
                            )}
                            {previewProduct.isBestSeller && (
                              <span className="bg-[#0E0E0E] text-white text-[10px] font-mono font-bold px-2 py-0.5 uppercase">
                                Best Seller
                              </span>
                            )}
                            {discountPct > 0 && (
                              <span className="bg-[#8B0E18] text-white text-[10px] font-mono font-bold px-2 py-0.5 uppercase">
                                -{discountPct}%
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    <div className="p-3.5 space-y-2">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                        {categoryName}
                      </p>
                      <h4 className="font-display font-bold text-sm uppercase text-[#0E0E0E] truncate">
                        {previewProduct.name || 'PRODUCT NAME'}
                      </h4>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-[#0E0E0E] tabular-nums">
                          {formatINR(effectivePrice)}
                        </span>
                        {discountPct > 0 && (
                          <span className="text-neutral-400 line-through tabular-nums">
                            {formatINR(priceNum)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Product Detail Info Preview */}
                <div className="lg:col-span-7 bg-white border border-black/15 p-5 sm:p-7 space-y-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                    Product Detail View • {categoryName}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#0E0E0E]">
                    {previewProduct.name || 'PRODUCT NAME'}
                  </h2>
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-xl font-extrabold text-[#0E0E0E] tabular-nums">
                      {formatINR(effectivePrice)}
                    </span>
                    {discountPct > 0 && (
                      <span className="text-sm text-neutral-400 line-through tabular-nums">
                        {formatINR(priceNum)}
                      </span>
                    )}
                    <span className="text-[11px] text-neutral-500">Inclusive of all taxes</span>
                  </div>
                  {previewProduct.shortDescription && (
                    <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
                      {previewProduct.shortDescription}
                    </p>
                  )}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                      Available Colors
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(previewProduct.colors || []).map((c, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 border border-black/15 px-2.5 py-1 text-[11px] font-medium"
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/20"
                            style={{ backgroundColor: c.hex || '#0E0E0E' }}
                          />
                          {c.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                      Sizes ({totalStock} total units in stock)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {sizes.map((sz) => (
                        <span
                          key={sz}
                          className="border border-black/25 px-3 py-1.5 text-xs font-mono font-bold text-[#0E0E0E]"
                        >
                          {sz}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-black/10 text-xs text-neutral-600 space-y-1">
                    {previewProduct.fitType && (
                      <p>
                        <strong className="text-[#0E0E0E]">Fit:</strong> {previewProduct.fitType}
                      </p>
                    )}
                    {previewProduct.fabricAndCare && (
                      <p>
                        <strong className="text-[#0E0E0E]">Fabric &amp; Care:</strong>{' '}
                        {previewProduct.fabricAndCare}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </WebsitePreviewModal>
        );
      })()}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}" (${deleteTarget.sku})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Product"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
