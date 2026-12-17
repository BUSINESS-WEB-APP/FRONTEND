import { useEffect, useState } from 'react';
import { Save, AlertTriangle, Download } from 'lucide-react';
import api, { cachedGet, getCachedSnapshot, invalidateApiCache, setPageSEO } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { exportToExcel } from '../../utils/excelExport';

const INVENTORY_PRODUCTS_URL = '/products?includeInactive=true&limit=500&search=';

function buildStockMap(prods) {
  const map = {};
  (prods || []).forEach((p) => {
    (p.variants || []).forEach((v) => {
      map[`${p._id}::${v._id}`] = v.stock;
    });
  });
  return map;
}

export default function AdminInventoryPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState(
    () => getCachedSnapshot(INVENTORY_PRODUCTS_URL)?.products || []
  );
  const [stockMap, setStockMap] = useState(() =>
    buildStockMap(getCachedSnapshot(INVENTORY_PRODUCTS_URL)?.products)
  );
  const [loading, setLoading] = useState(() => !getCachedSnapshot(INVENTORY_PRODUCTS_URL));
  const [lowOnly, setLowOnly] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = async (force = false) => {
    try {
      const data = await cachedGet(INVENTORY_PRODUCTS_URL, { ttlMs: 30000, force });
      const prods = data.products || [];
      setProducts(prods);
      setStockMap(buildStockMap(prods));
    } catch {
      showToast('Failed to load inventory', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Inventory Management | REDVEIN Admin');
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = [];
  products.forEach((p) => {
    (p.variants || []).forEach((v) => {
      const current = stockMap[`${p._id}::${v._id}`] ?? v.stock;
      if (!lowOnly || current <= 5) {
        rows.push({ product: p, variant: v, current });
      }
    });
  });

  const handleBulkSave = async () => {
    setSaving(true);
    try {
      const updates = Object.entries(stockMap).map(([key, stock]) => {
        const [productId, variantId] = key.split('::');
        return { productId, variantId, stock: Number(stock) };
      });
      await api.patch('/products/inventory/bulk', { updates });
      invalidateApiCache('/products');
      invalidateApiCache('/admin/dashboard');
      showToast('All variant stock quantities updated');
      await load(true);
    } catch {
      showToast('Failed to update inventory', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = async () => {
    if (!rows.length) {
      showToast('No inventory rows to export', 'info');
      return;
    }
    setExporting(true);
    try {
      const exportRows = rows.map(({ product, variant, current }) => ({
        'Product Name': product.name || '',
        'Product SKU': product.sku || '',
        Category: product.category?.name || '',
        'Variant SKU': variant.sku || '',
        Color: variant.color || '',
        Size: variant.size || '',
        'Stock Qty': Number(current || 0),
        Status: Number(current || 0) <= 5 ? 'Low Stock' : 'In Stock',
      }));
      await exportToExcel({
        rows: exportRows,
        sheetName: 'Inventory',
        filename: `redvein-inventory-${new Date().toISOString().slice(0, 10)}.xlsx`,
      });
      showToast(`Exported ${exportRows.length} inventory variant(s) to Excel`);
    } catch {
      showToast('Failed to export inventory', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">Warehouse</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#0E0E0E]">
            Inventory Management
          </h1>
        </div>
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <label className="min-h-[40px] flex items-center justify-center sm:justify-start gap-2 text-xs border border-black/15 bg-white px-3.5 py-2 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={lowOnly}
              onChange={(e) => setLowOnly(e.target.checked)}
              className="w-4 h-4 accent-[#0E0E0E]"
            />
            <AlertTriangle className="w-3.5 h-3.5 text-red-700 shrink-0" />
            <span>Low Stock Only (≤5)</span>
          </label>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exporting}
            className="min-h-[40px] border border-[#0E0E0E] bg-white text-[#0E0E0E] px-4 py-2 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> {exporting ? 'Exporting...' : 'Export Excel'}
          </button>
          <button
            type="button"
            onClick={handleBulkSave}
            disabled={saving}
            className="min-h-[40px] bg-[#0E0E0E] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#3A3A3A] transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#E04B56]" /> {saving ? 'Saving...' : 'Save Stock Changes'}
          </button>
        </div>
      </div>

      {/* Mobile Cards (< 768px) */}
      <div className="md:hidden space-y-2.5">
        {loading && products.length === 0 ? (
          <div className="bg-white border border-black/10 p-6 text-center text-xs text-[#52525B]">
            Loading inventory...
          </div>
        ) : rows.length === 0 ? (
          <div className="bg-white border border-black/10 p-6 text-center text-xs text-[#52525B]">
            No variants matching filter.
          </div>
        ) : (
          rows.map(({ product, variant, current }) => {
            const key = `${product._id}::${variant._id}`;
            return (
              <div key={key} className="bg-white border border-black/10 p-4 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-bold uppercase text-[#0E0E0E] truncate">{product.name}</p>
                  <p className="text-[11px] text-[#52525B] truncate">{variant.sku}</p>
                  <p className="text-[11px] text-[#3A3A3A] mt-0.5">
                    {variant.color} • <span className="font-bold">{variant.size}</span>
                  </p>
                </div>
                <input
                  type="number"
                  min={0}
                  aria-label={`Stock for ${product.name} ${variant.size}`}
                  value={current}
                  onChange={(e) => setStockMap({ ...stockMap, [key]: e.target.value })}
                  className={`w-20 min-h-[40px] border px-2.5 py-1.5 text-right font-bold shrink-0 tabular-nums ${
                    Number(current) <= 5 ? 'border-red-500 text-red-700 bg-red-50/40' : 'border-black/20'
                  }`}
                />
              </div>
            );
          })
        )}
      </div>

      {/* Desktop & Tablet Table (>= 768px) */}
      <div className="hidden md:block bg-white border border-black/10 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#FAFAFA] text-[#3A3A3A] border-b border-black/10 uppercase">
            <tr>
              <th className="p-3.5 text-left font-semibold">Product</th>
              <th className="p-3.5 text-left font-semibold">Variant SKU</th>
              <th className="p-3.5 text-left font-semibold">Color / Size</th>
              <th className="p-3.5 text-right font-semibold">Stock Qty</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {loading && products.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-8 text-center text-[#52525B]">
                  Loading inventory...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-8 text-center text-[#52525B]">
                  No variants matching filter.
                </td>
              </tr>
            ) : (
              rows.map(({ product, variant, current }) => {
                const key = `${product._id}::${variant._id}`;
                return (
                  <tr key={key} className="hover:bg-[#FAFAFA]/50 transition-colors">
                    <td className="p-3.5 font-bold uppercase text-[#0E0E0E]">{product.name}</td>
                    <td className="p-3.5 text-[#52525B] whitespace-nowrap">{variant.sku}</td>
                    <td className="p-3.5 whitespace-nowrap">
                      {variant.color} • <span className="font-bold text-[#0E0E0E]">{variant.size}</span>
                    </td>
                    <td className="p-3.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={current}
                        onChange={(e) => setStockMap({ ...stockMap, [key]: e.target.value })}
                        className={`w-24 border px-2.5 py-1.5 text-right font-bold tabular-nums ${
                          Number(current) <= 5 ? 'border-red-500 text-red-700' : 'border-black/20'
                        }`}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
