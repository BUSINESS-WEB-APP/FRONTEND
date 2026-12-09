import { useEffect, useState } from 'react';
import { Save, Upload } from 'lucide-react';
import api, { setPageSEO } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';

export default function AdminHomepagePage() {
  const { settings, refreshStore } = useStore();
  const { showToast } = useToast();
  const [form, setForm] = useState(null);
  const [marqueeText, setMarqueeText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPageSEO('Homepage CMS | RAWFORM® Admin');
    if (settings) {
      setForm(settings);
      setMarqueeText((settings.marqueeItems || []).join('\n'));
    }
  }, [settings]);

  if (!form) return <div className="py-12 text-xs text-[#777777]">Loading CMS...</div>;

  const handleEditorialUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('images', file);
    try {
      const { data } = await api.post('/upload?folder=cms', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.files?.[0]) {
        setForm((p) => ({
          ...p,
          homepageSections: { ...p.homepageSections, editorialImage: data.files[0].url },
        }));
        showToast('Editorial image uploaded');
      }
    } catch {
      showToast('Upload failed', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        announcementEnabled: form.announcementEnabled,
        announcementText: form.announcementText,
        marqueeItems: marqueeText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        homepageSections: form.homepageSections,
        exchangePolicy: form.exchangePolicy,
        pages: form.pages,
      };
      await api.put('/settings', payload);
      await refreshStore();
      showToast('Homepage, Exchange Policy & CMS content published live!');
    } catch {
      showToast('Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 sm:space-y-8 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#777777]">CMS</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171717]">
            Homepage &amp; Page Content
          </h1>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto min-h-[42px] bg-[#171717] text-white px-6 py-3 font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#333333] transition-colors cursor-pointer shrink-0"
        >
          <Save className="w-4 h-4 text-[#C6B69A]" /> {saving ? 'Publishing...' : 'Publish Changes'}
        </button>
      </div>

      {/* Announcement & Marquee */}
      <div className="bg-white border border-black/10 p-4 sm:p-6 space-y-4">
        <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#171717]">
          Announcement &amp; Marquee Bar
        </h2>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.announcementEnabled}
            onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
            className="w-4 h-4 accent-[#171717]"
          />
          <span className="font-semibold uppercase text-[#333333]">Show Top Announcement Bar</span>
        </label>
        <input
          value={form.announcementText}
          onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
          className="w-full min-h-[40px] border border-black/20 px-3 py-2.5"
        />
        <div>
          <label className="block font-semibold uppercase mb-1 text-[#333333]">
            Marquee Ticker Items (one per line)
          </label>
          <textarea
            rows={4}
            value={marqueeText}
            onChange={(e) => setMarqueeText(e.target.value)}
            className="w-full border border-black/20 px-3 py-2"
          />
        </div>
      </div>

      {/* Section Visibility & Editorial */}
      <div className="bg-white border border-black/10 p-4 sm:p-6 space-y-4">
        <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#171717]">
          Homepage Sections &amp; Editorial
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:flex md:flex-wrap gap-3 sm:gap-5">
          {[
            ['showHero', 'Hero Carousel'],
            ['showCategories', 'Categories Grid'],
            ['showNewArrivals', 'New Arrivals'],
            ['showOffers', 'Active Offers'],
            ['showBestSellers', 'Best Sellers'],
            ['showEditorial', 'Editorial Lookbook'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.homepageSections?.[key] !== false}
                onChange={(e) =>
                  setForm({
                    ...form,
                    homepageSections: { ...form.homepageSections, [key]: e.target.checked },
                  })
                }
                className="w-4 h-4 accent-[#171717]"
              />
              <span className="font-semibold uppercase text-[#333333]">{label}</span>
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block font-semibold uppercase mb-1 text-[#333333]">Editorial Title</label>
            <input
              value={form.homepageSections?.editorialTitle || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  homepageSections: { ...form.homepageSections, editorialTitle: e.target.value },
                })
              }
              className="w-full min-h-[40px] border border-black/20 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase mb-1 text-[#333333]">Editorial Image</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={form.homepageSections?.editorialImage || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    homepageSections: { ...form.homepageSections, editorialImage: e.target.value },
                  })
                }
                className="flex-1 min-h-[40px] border border-black/20 px-3 py-2 min-w-0"
              />
              <label className="min-h-[40px] bg-[#171717] text-white px-4 py-2 cursor-pointer flex items-center justify-center gap-1.5 font-semibold shrink-0">
                <Upload className="w-3.5 h-3.5 text-[#C6B69A]" /> Upload
                <input type="file" accept="image/*" onChange={handleEditorialUpload} className="hidden" />
              </label>
            </div>
          </div>
        </div>
        <div>
          <label className="block font-semibold uppercase mb-1 text-[#333333]">Editorial Subtitle</label>
          <textarea
            rows={2}
            value={form.homepageSections?.editorialSubtitle || ''}
            onChange={(e) =>
              setForm({
                ...form,
                homepageSections: { ...form.homepageSections, editorialSubtitle: e.target.value },
              })
            }
            className="w-full border border-black/20 px-3 py-2"
          />
        </div>
      </div>

      {/* Exchange Policy Management (NO RETURNS - ONLY EXCHANGE) */}
      <div className="bg-white border border-black/10 p-4 sm:p-6 space-y-4">
        <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#171717]">
          Exchange Policy Management (No Returns – Only Exchange)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block font-semibold uppercase mb-1 text-[#333333]">Policy Headline</label>
            <input
              value={form.exchangePolicy?.headline || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  exchangePolicy: { ...form.exchangePolicy, headline: e.target.value },
                })
              }
              className="w-full min-h-[40px] border border-black/20 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase mb-1 text-[#333333]">Eligibility Window (Days)</label>
            <input
              type="number"
              min={1}
              value={form.exchangePolicy?.eligibilityWindowDays ?? 7}
              onChange={(e) =>
                setForm({
                  ...form,
                  exchangePolicy: {
                    ...form.exchangePolicy,
                    eligibilityWindowDays: Number(e.target.value),
                  },
                })
              }
              className="w-full min-h-[40px] border border-black/20 px-3 py-2"
            />
          </div>
        </div>
        <div>
          <label className="block font-semibold uppercase mb-1 text-[#333333]">Storewide Policy Notice</label>
          <textarea
            rows={2}
            value={form.exchangePolicy?.shortNotice || ''}
            onChange={(e) =>
              setForm({
                ...form,
                exchangePolicy: { ...form.exchangePolicy, shortNotice: e.target.value },
              })
            }
            className="w-full border border-black/20 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold uppercase mb-1 text-[#333333]">Exchange Conditions</label>
          <textarea
            rows={2}
            value={form.exchangePolicy?.conditions || ''}
            onChange={(e) =>
              setForm({
                ...form,
                exchangePolicy: { ...form.exchangePolicy, conditions: e.target.value },
              })
            }
            className="w-full border border-black/20 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold uppercase mb-1 text-[#333333]">Exchange Instructions</label>
          <textarea
            rows={2}
            value={form.exchangePolicy?.instructions || ''}
            onChange={(e) =>
              setForm({
                ...form,
                exchangePolicy: { ...form.exchangePolicy, instructions: e.target.value },
              })
            }
            className="w-full border border-black/20 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold uppercase mb-1 text-[#333333]">Non-Exchangeable Items Note</label>
          <textarea
            rows={2}
            value={form.exchangePolicy?.nonExchangeableNote || ''}
            onChange={(e) =>
              setForm({
                ...form,
                exchangePolicy: { ...form.exchangePolicy, nonExchangeableNote: e.target.value },
              })
            }
            className="w-full border border-black/20 px-3 py-2"
          />
        </div>
      </div>

      {/* Storefront Pages Content */}
      <div className="bg-white border border-black/10 p-4 sm:p-6 space-y-4">
        <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#171717]">
          Brand &amp; Policy Pages Content
        </h2>
        {[
          ['aboutContent', 'About Us Content'],
          ['returnRefundPolicy', 'Return & Exchange Policy Full Text'],
          ['privacyPolicy', 'Privacy Policy'],
          ['termsConditions', 'Terms & Conditions'],
        ].map(([field, label]) => (
          <div key={field}>
            <label className="block font-semibold uppercase mb-1 text-[#333333]">{label}</label>
            <textarea
              rows={4}
              value={form.pages?.[field] || ''}
              onChange={(e) =>
                setForm({ ...form, pages: { ...form.pages, [field]: e.target.value } })
              }
              className="w-full border border-black/20 px-3 py-2"
            />
          </div>
        ))}
      </div>
    </form>
  );
}
