import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Save,
  Eye,
  Pencil,
  Columns2,
  ExternalLink,
  FileText,
  RefreshCw,
  ShieldCheck,
  ScrollText,
  LayoutTemplate,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Ruler,
  Plus,
  Trash2,
  Truck,
  Zap,
  Award,
  Headphones,
  Package,
  Sparkles,
} from 'lucide-react';
import api, { setPageSEO } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import RichTextEditor from '../../components/RichTextEditor';
import ToggleSwitch from '../../components/ToggleSwitch';
import { normalizeToHtml } from '../../utils/richText';

const CMS_TABS = [
  {
    id: 'about',
    label: 'About Us',
    pageKey: 'aboutContent',
    publicPath: '/about',
    title: 'About Us',
    subtitle: 'Brand story, craftsmanship narrative & fabric philosophy displayed on the storefront.',
    icon: FileText,
    placeholder: 'Tell the REDVEIN story with headings, paragraphs, and highlights...',
  },
  {
    id: 'returns',
    label: 'Return & Refund Policy',
    pageKey: 'returnRefundPolicy',
    publicPath: '/return-refund-policy',
    title: 'Return & Exchange Policy',
    subtitle: 'Storewide exchange eligibility, timelines, and detailed legal policy terms.',
    icon: RefreshCw,
    placeholder: 'Outline eligibility rules, exchange timelines, and non-exchangeable conditions...',
  },
  {
    id: 'privacy',
    label: 'Privacy Policy',
    pageKey: 'privacyPolicy',
    publicPath: '/privacy-policy',
    title: 'Privacy Policy',
    subtitle: 'Customer data collection, Razorpay payment security, cookies, and privacy rights.',
    icon: ShieldCheck,
    placeholder: 'Detail how customer information is collected, stored, and protected...',
  },
  {
    id: 'terms',
    label: 'Terms & Conditions',
    pageKey: 'termsConditions',
    publicPath: '/terms-conditions',
    title: 'Terms & Conditions',
    subtitle: 'Storefront usage rules, pricing terms, prepaid policy, and intellectual property.',
    icon: ScrollText,
    placeholder: 'Specify terms of service, pricing rules, and order conditions...',
  },
  {
    id: 'size-guides',
    label: 'Size Guides',
    pageKey: null,
    publicPath: '/shop',
    title: 'Product Size Guides',
    subtitle: 'Manage measurement tables shown in the Size Guide modal across all product pages.',
    icon: Ruler,
  },
  {
    id: 'storefront',
    label: 'Storefront & Sections',
    pageKey: null,
    publicPath: '/',
    title: 'Homepage Sections',
    subtitle: 'Announcement bar, marquee ticker, and homepage section visibility toggles.',
    icon: LayoutTemplate,
  },
];

const DEFAULT_SIZE_GUIDES = {
  tops: {
    label: 'Tops / Tees / Shirts',
    note: 'Garment measurements in inches. Fits are intentionally boxy/oversized — take your true size.',
    headers: ['Size', 'Chest (in)', 'Length (in)', 'Shoulder (in)'],
    rows: [
      ['S', '42"', '27.5"', '20.5"'],
      ['M', '44"', '28.5"', '21.5"'],
      ['L', '46"', '29.5"', '22.5"'],
      ['XL', '48"', '30.5"', '23.5"'],
      ['XXL', '50"', '31.5"', '24.5"'],
    ],
  },
  hoodies: {
    label: 'Hoodies & Sweatshirts',
    note: 'Garment measurements in inches. Heavyweight boxy fit — take your true size.',
    headers: ['Size', 'Chest (in)', 'Length (in)', 'Sleeve (in)'],
    rows: [
      ['S', '45"', '26.5"', '23.0"'],
      ['M', '47"', '27.5"', '23.5"'],
      ['L', '49"', '28.5"', '24.0"'],
      ['XL', '52"', '29.5"', '24.5"'],
    ],
  },
  bottoms: {
    label: 'Bottom Wear / Cargos',
    note: 'Garment measurements in inches. Relaxed wide-leg utility silhouette.',
    headers: ['Size', 'Waist (in)', 'Inseam (in)', 'Leg Opening (in)'],
    rows: [
      ['28', '29"', '30.5"', '9.5"'],
      ['30', '31"', '31.0"', '9.8"'],
      ['32', '33"', '31.5"', '10.2"'],
      ['34', '35"', '32.0"', '10.5"'],
      ['36', '37"', '32.0"', '10.8"'],
    ],
  },
  accessories: {
    label: 'Caps & Accessories',
    note: 'One size fits most with adjustable back closure. Measurements in inches.',
    headers: ['Size', 'Head Circumference (in)', 'Closure / Fit'],
    rows: [['Free Size', '21.5" – 23.5"', 'Adjustable Strap']],
  },
};

const SIZE_GUIDE_KEYS = ['tops', 'hoodies', 'bottoms', 'accessories'];

const TRUST_ICON_OPTIONS = [
  { value: 'truck', label: 'Shipping Truck', icon: Truck },
  { value: 'shield', label: 'Secure Shield', icon: ShieldCheck },
  { value: 'refresh', label: 'Exchange Arrows', icon: RefreshCw },
  { value: 'zap', label: 'Quality Bolt', icon: Zap },
  { value: 'award', label: 'Badge / Guarantee', icon: Award },
  { value: 'headphones', label: 'Support Headset', icon: Headphones },
  { value: 'package', label: 'Package / Dispatch', icon: Package },
  { value: 'sparkles', label: 'Fresh Drops', icon: Sparkles },
];

const TRUST_ICON_MAP = Object.fromEntries(TRUST_ICON_OPTIONS.map((o) => [o.value, o.icon]));

const DEFAULT_TRUST_BADGES = [
  { icon: 'truck', title: '24-Hour Dispatch', desc: 'Free express shipping on orders ₹1,999+' },
  { icon: 'shield', title: 'Safe Online Payment', desc: 'Pay using UPI, cards & netbanking via Razorpay' },
  { icon: 'refresh', title: '7-Day Size Exchange', desc: 'Easy size exchange within 7 days of delivery' },
  { icon: 'zap', title: '240–420 GSM Cotton', desc: 'Thick, soft cotton fabric made to last' },
];

function normalizeTrustBadges(incoming) {
  if (Array.isArray(incoming) && incoming.length > 0) {
    return incoming.map((item) => ({
      icon: TRUST_ICON_MAP[item?.icon] ? item.icon : 'truck',
      title: String(item?.title || ''),
      desc: String(item?.desc || ''),
    }));
  }
  return DEFAULT_TRUST_BADGES.map((b) => ({ ...b }));
}

function mergeSizeGuides(incoming) {
  const out = {};
  SIZE_GUIDE_KEYS.forEach((key) => {
    const def = DEFAULT_SIZE_GUIDES[key];
    const src = incoming?.[key];
    out[key] = {
      label: src?.label || def.label,
      note: src?.note || def.note,
      headers: Array.isArray(src?.headers) && src.headers.length > 0 ? src.headers : [...def.headers],
      rows: Array.isArray(src?.rows) && src.rows.length > 0 ? src.rows : def.rows.map((r) => [...r]),
    };
  });
  return out;
}

function serializeSnapshot(form, marqueeText) {
  if (!form) return '';
  return JSON.stringify({
    announcementEnabled: form.announcementEnabled,
    announcementText: form.announcementText,
    marqueeText,
    trustBadges: form.trustBadges,
    homepageSections: form.homepageSections,
    exchangePolicy: form.exchangePolicy,
    pages: form.pages,
    sizeGuides: form.sizeGuides,
  });
}

function StorefrontPolicyPreview({ activeTab, form, previewHtml }) {
  const storeName = form?.storeName || 'REDVEIN';
  const exchange = form?.exchangePolicy || {};

  return (
    <div className="bg-white border border-black/10 rounded-xl shadow-xs overflow-hidden">
      {/* Mini Browser Chrome */}
      <div className="bg-neutral-50 border-b border-black/10 px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
          <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
          <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
        </div>
        <div className="bg-white border border-black/10 rounded-md px-3 py-1 text-[11px] text-neutral-500 font-medium truncate max-w-xs">
          redvein.in{activeTab.publicPath}
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
          Live Preview
        </span>
      </div>

      {/* Customer-Facing Simulation */}
      <div className="bg-[#FAFAFA] p-4 sm:p-7">
        {activeTab.id === 'about' ? (
          <div className="space-y-6">
            <div className="border border-black/15 bg-white p-6 sm:p-10">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#8B0E18] font-bold mb-2 block">
                THE BRAND
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold uppercase leading-none text-[#0E0E0E]">
                About {storeName}
              </h2>
              <div
                className="mt-5 redvein-richtext text-sm text-black/80"
                dangerouslySetInnerHTML={{
                  __html: previewHtml || '<p class="text-neutral-400">No content yet.</p>',
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  stat: 'FORM & FUNCTION',
                  label: 'DESIGNED WITH INTENTION. WORN WITHOUT LIMITS.',
                },
                {
                  stat: 'THE ART OF LESS',
                  label: 'FEWER PIECES. STRONGER IDENTITY.',
                },
                {
                  stat: 'MADE TO BE DIFFERENT',
                  label: 'BEYOND TRENDS. BEYOND EXPECTATIONS.',
                },
              ].map((item) => (
                <div key={item.stat} className="bg-[#0E0E0E] text-white p-5 border border-black/20">
                  <p className="font-display text-sm sm:text-base font-extrabold">{item.stat}</p>
                  <p className="text-[11px] text-white/75 mt-1.5 uppercase leading-relaxed">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto bg-white border border-black/15 p-6 sm:p-10 space-y-6">
            <div className="border-b border-black/15 pb-4">
              <p className="text-[10px] font-mono uppercase tracking-widest text-black/50">
                REDVEIN STORE POLICY
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase mt-1 text-[#0E0E0E]">
                {activeTab.title}
              </h2>
            </div>

            {activeTab.id === 'returns' && (
              <div className="space-y-5">
                <div className="bg-[#0E0E0E] text-white p-5 space-y-2">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 shrink-0" />
                    <h3 className="font-display text-lg font-extrabold uppercase">
                      {exchange.headline || 'NO RETURNS – ONLY EXCHANGE'}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                    {exchange.shortNotice ||
                      'All sales are final. Returns are not accepted. Exchanges are available subject to our exchange policy.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="border border-black/15 bg-[#FAFAFA] p-4 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                      Exchange Eligibility Window
                    </p>
                    <p className="font-display text-xl font-extrabold text-[#0E0E0E]">
                      {exchange.eligibilityWindowDays || 7} Days from Delivery
                    </p>
                  </div>
                  <div className="border border-black/15 bg-[#FAFAFA] p-4 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                      Payment Policy
                    </p>
                    <p className="font-semibold text-[#0E0E0E]">
                      Prepaid Online Only (COD Not Available)
                    </p>
                  </div>
                </div>

                <div className="space-y-3 text-xs sm:text-sm text-black/80">
                  {exchange.conditions && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-black mb-1">
                        Exchange Conditions
                      </p>
                      <p>{exchange.conditions}</p>
                    </div>
                  )}
                  {exchange.instructions && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-black mb-1">
                        How To Request An Exchange
                      </p>
                      <p>{exchange.instructions}</p>
                    </div>
                  )}
                  {exchange.nonExchangeableNote && (
                    <div className="flex items-start gap-2 bg-[#EFEFF1] border border-black/15 p-3.5 text-xs">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <p>{exchange.nonExchangeableNote}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div
              className="redvein-richtext text-sm text-black/80 border-t border-black/10 pt-5"
              dangerouslySetInnerHTML={{
                __html: previewHtml || '<p class="text-neutral-400">No content yet.</p>',
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminHomepagePage() {
  const { settings, refreshStore } = useStore();
  const { showToast } = useToast();

  const [form, setForm] = useState(null);
  const [marqueeText, setMarqueeText] = useState('');
  const [activeTabId, setActiveTabId] = useState('about');
  const [activeGuideKey, setActiveGuideKey] = useState('tops');
  const [viewMode, setViewMode] = useState('edit'); // 'edit' | 'split' | 'preview'
  const [exchangeExpanded, setExchangeExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState('');

  const initializedRef = useRef(false);

  useEffect(() => {
    setPageSEO('Homepage & Content Studio | REDVEIN Admin');
  }, []);

  useEffect(() => {
    if (!settings) return;
    if (!initializedRef.current) {
      const nextMarquee = (settings.marqueeItems || []).join('\n');
      const nextForm = {
        ...settings,
        trustBadges: normalizeTrustBadges(settings.trustBadges),
        sizeGuides: mergeSizeGuides(settings.sizeGuides),
      };
      setForm(nextForm);
      setMarqueeText(nextMarquee);
      setSavedSnapshot(serializeSnapshot(nextForm, nextMarquee));
      initializedRef.current = true;
      return;
    }
    // Keep section visibility flags synced if toggled elsewhere (e.g. Banners or Offers pages)
    if (settings.homepageSections) {
      setForm((prev) =>
        prev
          ? {
              ...prev,
              homepageSections: {
                ...(prev.homepageSections || {}),
                showHero: settings.homepageSections.showHero,
                showCategories: settings.homepageSections.showCategories,
                showNewArrivals: settings.homepageSections.showNewArrivals,
                showOffers: settings.homepageSections.showOffers,
                showBestSellers: settings.homepageSections.showBestSellers,
                showMidBanner: settings.homepageSections.showMidBanner,
              },
            }
          : prev
      );
    }
  }, [settings]);

  const isDirty = useMemo(() => {
    if (!form) return false;
    return serializeSnapshot(form, marqueeText) !== savedSnapshot;
  }, [form, marqueeText, savedSnapshot]);

  const activeTab = useMemo(
    () => CMS_TABS.find((t) => t.id === activeTabId) || CMS_TABS[0],
    [activeTabId]
  );

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const payload = {
        announcementEnabled: form.announcementEnabled,
        announcementText: form.announcementText,
        marqueeItems: marqueeText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        trustBadges: (form.trustBadges || [])
          .map((b) => ({
            icon: b.icon || 'truck',
            title: String(b.title || '').trim(),
            desc: String(b.desc || '').trim(),
          }))
          .filter((b) => b.title || b.desc),
        homepageSections: form.homepageSections,
        exchangePolicy: form.exchangePolicy,
        pages: form.pages,
        sizeGuides: form.sizeGuides,
      };
      await api.put('/settings', payload);
      await refreshStore();
      setSavedSnapshot(serializeSnapshot(form, marqueeText));
      showToast('CMS changes saved & published live!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save changes', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return (
      <div className="bg-white border border-black/10 rounded-xl p-10 text-center text-xs text-neutral-500">
        Loading Content Studio...
      </div>
    );
  }

  const isPolicyTab = Boolean(activeTab.pageKey);
  const currentRichHtml = isPolicyTab ? normalizeToHtml(form.pages?.[activeTab.pageKey] || '') : '';
  const activeMarqueeList = marqueeText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Top Studio Header */}
      <div className="bg-white border border-black/10 rounded-xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-neutral-500">
                Content Studio
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                  isDirty
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-neutral-100 text-neutral-600 border border-black/10'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isDirty ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
                {isDirty ? 'Unsaved changes' : 'Synced with live site'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0E0E0E]">
              Homepage &amp; Policy CMS
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              Manage customer-facing brand info, store policies, and homepage sections.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Segmented Mode Controls */}
            <div className="inline-flex items-center bg-neutral-100 p-1 rounded-lg border border-black/10">
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'edit'
                    ? 'bg-white text-[#0E0E0E] shadow-xs'
                    : 'text-neutral-600 hover:text-[#0E0E0E]'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`hidden lg:inline-flex px-3 py-1.5 rounded-md text-xs font-medium items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'split'
                    ? 'bg-white text-[#0E0E0E] shadow-xs'
                    : 'text-neutral-600 hover:text-[#0E0E0E]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" /> Split
              </button>
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'preview' ? 'edit' : 'preview')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'preview'
                    ? 'bg-white text-[#0E0E0E] shadow-xs'
                    : 'text-neutral-600 hover:text-[#0E0E0E]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] bg-[#0E0E0E] text-white px-5 py-2.5 rounded-lg text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-2 hover:bg-neutral-800 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <Save className="w-4 h-4 text-[#E04B56]" />
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Modern Tab Navigation */}
        <div className="mt-5 pt-4 border-t border-black/10 flex items-center gap-2 overflow-x-auto pb-1">
          {CMS_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTabId(tab.id)}
                className={`px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-2 transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#0E0E0E] text-white border-[#0E0E0E] shadow-xs'
                    : 'bg-neutral-50 text-neutral-700 border-black/10 hover:bg-neutral-100 hover:text-[#0E0E0E]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#E04B56]' : 'text-neutral-500'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Section Sub-header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#0E0E0E]">
            {activeTab.title}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">{activeTab.subtitle}</p>
        </div>
        <a
          href={activeTab.publicPath}
          target="_blank"
          rel="noopener noreferrer"
          className="w-fit inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 bg-white border border-black/10 rounded-lg px-3.5 py-2 hover:border-black/30 hover:text-[#0E0E0E] transition-colors"
        >
          <span>Live Route: {activeTab.publicPath}</span>
          <ExternalLink className="w-3.5 h-3.5 text-neutral-500" />
        </a>
      </div>

      {/* TAB CONTENT: 4 Brand & Policy Rich-Text Sections (Displayed 1 at a time) */}
      {isPolicyTab ? (
        <div
          className={
            viewMode === 'split'
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
              : 'space-y-6'
          }
        >
          {/* Editor Column */}
          {viewMode !== 'preview' && (
            <div className={viewMode === 'split' ? 'lg:col-span-6 space-y-5' : 'space-y-5'}>
              {/* Optional Exchange Policy structured card on Return & Refund Policy tab */}
              {activeTab.id === 'returns' && (
                <div className="bg-white border border-black/10 rounded-xl shadow-xs overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExchangeExpanded((v) => !v)}
                    className="!rounded-none w-full px-5 py-4 flex items-center justify-between text-left hover:bg-neutral-50 transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0E0E0E]">
                        Exchange Highlight Banner &amp; Rules
                      </p>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        Configure the top storefront banner (“{form.exchangePolicy?.headline || 'NO RETURNS – ONLY EXCHANGE'}”) and {form.exchangePolicy?.eligibilityWindowDays ?? 7}-day window.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 shrink-0 ml-3">
                      {exchangeExpanded ? 'Hide' : 'Configure'}
                      {exchangeExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  {exchangeExpanded && (
                    <div className="p-5 pt-4 border-t border-black/10 space-y-4 text-xs">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2">
                          <label className="block font-semibold text-neutral-700 mb-1.5">
                            Policy Headline
                          </label>
                          <input
                            value={form.exchangePolicy?.headline || ''}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                exchangePolicy: { ...form.exchangePolicy, headline: e.target.value },
                              })
                            }
                            className="w-full min-h-[40px] rounded-lg border border-black/15 px-3 py-2 focus:outline-none focus:border-black"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1.5">
                            Eligibility Window (Days)
                          </label>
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
                            className="w-full min-h-[40px] rounded-lg border border-black/15 px-3 py-2 focus:outline-none focus:border-black"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1.5">
                          Storewide Policy Notice
                        </label>
                        <textarea
                          rows={2}
                          value={form.exchangePolicy?.shortNotice || ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              exchangePolicy: {
                                ...form.exchangePolicy,
                                shortNotice: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-black/15 px-3 py-2 focus:outline-none focus:border-black"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1.5">
                            Exchange Conditions
                          </label>
                          <textarea
                            rows={3}
                            value={form.exchangePolicy?.conditions || ''}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                exchangePolicy: {
                                  ...form.exchangePolicy,
                                  conditions: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-black/15 px-3 py-2 focus:outline-none focus:border-black"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1.5">
                            Exchange Instructions
                          </label>
                          <textarea
                            rows={3}
                            value={form.exchangePolicy?.instructions || ''}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                exchangePolicy: {
                                  ...form.exchangePolicy,
                                  instructions: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-black/15 px-3 py-2 focus:outline-none focus:border-black"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1.5">
                          Non-Exchangeable Items Note
                        </label>
                        <textarea
                          rows={2}
                          value={form.exchangePolicy?.nonExchangeableNote || ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              exchangePolicy: {
                                ...form.exchangePolicy,
                                nonExchangeableNote: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-black/15 px-3 py-2 focus:outline-none focus:border-black"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Spacious Rich Text Editor */}
              <RichTextEditor
                editorKey={activeTab.pageKey}
                value={form.pages?.[activeTab.pageKey] || ''}
                placeholder={activeTab.placeholder}
                onChange={(html) =>
                  setForm((prev) => ({
                    ...prev,
                    pages: { ...prev.pages, [activeTab.pageKey]: html },
                  }))
                }
              />
            </div>
          )}

          {/* Live Customer-Facing Preview */}
          {(viewMode === 'preview' || viewMode === 'split') && (
            <div className={viewMode === 'split' ? 'lg:col-span-6 lg:sticky lg:top-20' : ''}>
              <StorefrontPolicyPreview
                activeTab={activeTab}
                form={form}
                previewHtml={currentRichHtml}
              />
            </div>
          )}
        </div>
      ) : activeTabId === 'size-guides' ? (
        /* TAB CONTENT: Editable Size Guides Manager */
        (() => {
          const allGuides = mergeSizeGuides(form.sizeGuides);
          const currentGuide = allGuides[activeGuideKey] || allGuides.tops;
          const updateCurrentGuide = (patch) => {
            setForm((prev) => {
              const merged = mergeSizeGuides(prev.sizeGuides);
              return {
                ...prev,
                sizeGuides: {
                  ...merged,
                  [activeGuideKey]: { ...merged[activeGuideKey], ...patch },
                },
              };
            });
          };
          return (
            <div
              className={
                viewMode === 'split'
                  ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
                  : 'space-y-6'
              }
            >
              {viewMode !== 'preview' && (
                <div className={viewMode === 'split' ? 'lg:col-span-7 space-y-5' : 'space-y-5'}>
                  <div className="flex flex-wrap items-center gap-2">
                    {SIZE_GUIDE_KEYS.map((key) => {
                      const active = key === activeGuideKey;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setActiveGuideKey(key)}
                          className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0E0E0E] text-white border-[#0E0E0E]'
                              : 'bg-white text-[#3A3A3A] border-black/15 hover:border-[#0E0E0E]'
                          }`}
                        >
                          {allGuides[key].label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="bg-white border border-black/10 rounded-xl p-5 sm:p-6 shadow-xs space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1.5">
                          Guide Label
                        </label>
                        <input
                          value={currentGuide.label}
                          onChange={(e) => updateCurrentGuide({ label: e.target.value })}
                          className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1.5">
                          Measurement Note
                        </label>
                        <input
                          value={currentGuide.note}
                          onChange={(e) => updateCurrentGuide({ note: e.target.value })}
                          className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-black/10">
                      <p className="font-semibold text-neutral-700">Column Headers</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {currentGuide.headers.map((header, hIdx) => (
                          <input
                            key={`h-${hIdx}`}
                            value={header}
                            onChange={(e) => {
                              const nextHeaders = [...currentGuide.headers];
                              nextHeaders[hIdx] = e.target.value;
                              updateCurrentGuide({ headers: nextHeaders });
                            }}
                            className="w-full min-h-[38px] rounded-lg bg-neutral-50 border border-black/15 px-2.5 py-1.5 text-[#0E0E0E] font-semibold focus:border-[#0E0E0E] focus:outline-none"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-black/10">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-neutral-700">Measurement Rows</p>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentGuide({
                              rows: [...currentGuide.rows, currentGuide.headers.map(() => '')],
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-[#0E0E0E] text-white px-3.5 py-1.5 text-[11px] font-semibold hover:bg-[#3A3A3A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Row
                        </button>
                      </div>
                      <div className="space-y-2">
                        {currentGuide.rows.map((row, rIdx) => (
                          <div key={`r-${rIdx}`} className="flex items-center gap-2">
                            <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2 min-w-0">
                              {currentGuide.headers.map((_, cIdx) => (
                                <input
                                  key={`c-${rIdx}-${cIdx}`}
                                  value={row[cIdx] || ''}
                                  placeholder={currentGuide.headers[cIdx]}
                                  onChange={(e) => {
                                    const nextRows = currentGuide.rows.map((r, i) => {
                                      if (i !== rIdx) return r;
                                      const copy = [...r];
                                      copy[cIdx] = e.target.value;
                                      return copy;
                                    });
                                    updateCurrentGuide({ rows: nextRows });
                                  }}
                                  className="w-full min-h-[38px] rounded-lg bg-white border border-black/15 px-2.5 py-1.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                                />
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateCurrentGuide({
                                  rows: currentGuide.rows.filter((_, i) => i !== rIdx),
                                })
                              }
                              disabled={currentGuide.rows.length <= 1}
                              aria-label="Remove row"
                              className="p-2 text-red-700 border border-red-200 bg-red-50 hover:bg-red-700 hover:text-white rounded-lg disabled:opacity-40 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {(viewMode === 'preview' || viewMode === 'split') && (
                <div className={viewMode === 'split' ? 'lg:col-span-5 lg:sticky lg:top-20' : ''}>
                  <div className="bg-white border border-black/15 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
                    <div className="border-b border-black/15 pb-3">
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">
                        Live Modal Preview
                      </p>
                      <h3 className="font-display font-bold text-base uppercase text-[#0E0E0E] mt-0.5">
                        Size Guide ({currentGuide.label})
                      </h3>
                    </div>
                    <p className="text-xs text-neutral-600">{currentGuide.note}</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border border-black/15">
                        <thead className="bg-[#0E0E0E] text-white">
                          <tr>
                            {currentGuide.headers.map((h, i) => (
                              <th key={`ph-${i}`} className="p-2.5 text-left uppercase">
                                {h || `Col ${i + 1}`}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/10">
                          {currentGuide.rows.map((row, rIdx) => (
                            <tr key={`pr-${rIdx}`}>
                              {currentGuide.headers.map((_, cIdx) => (
                                <td key={`pc-${rIdx}-${cIdx}`} className={`p-2.5 ${cIdx === 0 ? 'font-bold' : ''}`}>
                                  {row[cIdx] || '—'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()
      ) : (
        /* TAB CONTENT 5: Storefront Layout & Announcement */
        <div
          className={
            viewMode === 'split'
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
              : 'space-y-6'
          }
        >
          {viewMode !== 'preview' && (
            <div className={viewMode === 'split' ? 'lg:col-span-6 space-y-6' : 'space-y-6'}>
              {/* Announcement & Marquee Card */}
              <div className="bg-white border border-black/10 rounded-xl p-5 sm:p-6 shadow-xs space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0E0E0E]">
                      Announcement &amp; Marquee Bar
                    </h3>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      Top header promo strip and scrolling homepage ticker.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2.5 bg-neutral-50 border border-black/10 rounded-full px-3.5 py-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0E0E0E]">
                      Show Top Bar
                    </span>
                    <ToggleSwitch
                      checked={Boolean(form.announcementEnabled)}
                      onChange={(val) => setForm({ ...form, announcementEnabled: val })}
                      ariaLabel="Show Top Bar"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1.5">
                    Top Announcement Text
                  </label>
                  <input
                    value={form.announcementText || ''}
                    onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                    className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1.5">
                    Marquee Ticker Items (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={marqueeText}
                    onChange={(e) => setMarqueeText(e.target.value)}
                    className="w-full rounded-xl bg-white border border-black/15 px-3 py-2.5 text-[#0E0E0E] leading-relaxed focus:border-[#0E0E0E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Trust Highlights Strip Editor Card */}
              <div className="bg-white border border-black/10 rounded-xl p-5 sm:p-6 shadow-xs space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0E0E0E]">
                      Homepage Trust Highlights
                    </h3>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      Edit the icon, heading, and description of the 4-item trust strip above the footer.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={(form.trustBadges || []).length >= 6}
                    onClick={() =>
                      setForm({
                        ...form,
                        trustBadges: [
                          ...(form.trustBadges || []),
                          { icon: 'truck', title: '', desc: '' },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-[#0E0E0E] text-white px-3.5 py-1.5 text-[11px] font-semibold hover:bg-[#3A3A3A] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Item
                  </button>
                </div>

                <div className="space-y-3">
                  {(form.trustBadges || []).map((badge, bIdx) => {
                    const PreviewIcon = TRUST_ICON_MAP[badge.icon] || Truck;
                    return (
                      <div
                        key={`tb-${bIdx}`}
                        className="rounded-xl border border-black/10 bg-neutral-50/70 p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#0E0E0E]">
                            <PreviewIcon className="w-4 h-4" strokeWidth={1.9} />
                            <span>Item {bIdx + 1}</span>
                          </div>
                          <button
                            type="button"
                            disabled={(form.trustBadges || []).length <= 1}
                            onClick={() =>
                              setForm({
                                ...form,
                                trustBadges: form.trustBadges.filter((_, i) => i !== bIdx),
                              })
                            }
                            aria-label="Remove trust highlight"
                            className="p-1.5 text-red-700 border border-red-200 bg-red-50 hover:bg-red-700 hover:text-white rounded-lg disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">
                              Icon
                            </label>
                            <select
                              value={badge.icon || 'truck'}
                              onChange={(e) => {
                                const next = form.trustBadges.map((item, i) =>
                                  i === bIdx ? { ...item, icon: e.target.value } : item
                                );
                                setForm({ ...form, trustBadges: next });
                              }}
                              className="w-full min-h-[38px] rounded-lg bg-white border border-black/15 px-3 py-1.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                            >
                              {TRUST_ICON_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">
                              Heading
                            </label>
                            <input
                              value={badge.title || ''}
                              placeholder="e.g. 24-Hour Dispatch"
                              onChange={(e) => {
                                const next = form.trustBadges.map((item, i) =>
                                  i === bIdx ? { ...item, title: e.target.value } : item
                                );
                                setForm({ ...form, trustBadges: next });
                              }}
                              className="w-full min-h-[38px] rounded-lg bg-white border border-black/15 px-3 py-1.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">
                            Description
                          </label>
                          <input
                            value={badge.desc || ''}
                            placeholder="Short supporting line..."
                            onChange={(e) => {
                              const next = form.trustBadges.map((item, i) =>
                                i === bIdx ? { ...item, desc: e.target.value } : item
                              );
                              setForm({ ...form, trustBadges: next });
                            }}
                            className="w-full min-h-[38px] rounded-lg bg-white border border-black/15 px-3 py-1.5 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Homepage Sections Visibility Card */}
              <div className="bg-white border border-black/10 rounded-xl p-5 sm:p-6 shadow-xs space-y-5 text-xs">
                <div className="border-b border-black/10 pb-3">
                  <h3 className="font-display text-base font-bold text-[#0E0E0E]">
                    Homepage Sections
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Toggle which sections are visible on the storefront homepage.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {[
                    ['showHero', 'Hero Banner'],
                    ['showCategories', 'Categories Grid'],
                    ['showNewArrivals', 'New Arrivals'],
                    ['showOffers', 'Active Offers'],
                    ['showBestSellers', 'Best Sellers'],
                    ['showMidBanner', 'Mid-Page Promo Banner'],
                  ].map(([key, label]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2.5 p-3 rounded-xl border border-black/10 bg-neutral-50/70"
                    >
                      <span className="font-semibold text-[#0E0E0E]">{label}</span>
                      <ToggleSwitch
                        checked={form.homepageSections?.[key] !== false}
                        ariaLabel={label}
                        onChange={(val) =>
                          setForm({
                            ...form,
                            homepageSections: {
                              ...form.homepageSections,
                              [key]: val,
                            },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Storefront Bar Live Preview */}
          {(viewMode === 'preview' || viewMode === 'split') && (
            <div className={viewMode === 'split' ? 'lg:col-span-6 lg:sticky lg:top-20' : ''}>
              <div className="bg-white border border-black/10 rounded-xl shadow-xs overflow-hidden">
                <div className="bg-neutral-50 border-b border-black/10 px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
                    <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
                    <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
                  </div>
                  <div className="bg-white border border-black/10 rounded-md px-3 py-1 text-[11px] text-neutral-500 font-medium">
                    redvein.in/
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    Live Preview
                  </span>
                </div>

                <div className="bg-[#FAFAFA] p-4 sm:p-6 space-y-5">
                  {form.announcementEnabled && (
                    <div className="bg-[#0E0E0E] text-white text-center px-4 py-2 text-[11px] font-medium tracking-wider uppercase">
                      {form.announcementText || 'ANNOUNCEMENT BAR TEXT'}
                    </div>
                  )}

                  {activeMarqueeList.length > 0 && (
                    <div className="bg-[#EFEFF1] border border-black/10 px-4 py-2 flex flex-wrap items-center gap-4 text-[10px] font-semibold uppercase tracking-wider text-[#0E0E0E]">
                      {activeMarqueeList.map((item, idx) => (
                        <span key={idx} className="inline-flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0E0E0E]" />
                          {item}
                        </span>
                      ))}
                    </div>
                  )}

                  {(form.trustBadges || []).length > 0 && (
                    <div className="bg-white border border-black/10 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {form.trustBadges.map((badge, idx) => {
                        const Icon = TRUST_ICON_MAP[badge.icon] || Truck;
                        return (
                          <div key={`prev-tb-${idx}`} className="flex items-center gap-3">
                            <Icon className="w-6 h-6 text-[#0E0E0E] shrink-0" strokeWidth={1.75} />
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#0E0E0E] truncate">
                                {badge.title || 'Untitled'}
                              </p>
                              <p className="text-[11px] text-[#52525B] leading-snug">
                                {badge.desc || 'Short description'}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {!form.announcementEnabled && activeMarqueeList.length === 0 && (
                    <div className="bg-white border border-dashed border-black/20 p-6 text-center text-xs text-neutral-500">
                      Top announcement bar and marquee ticker are currently hidden.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
