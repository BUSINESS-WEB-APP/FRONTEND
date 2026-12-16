import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Plus, Save, Trash2, Mail, ArrowRight, Eye, Send, MessageCircle } from 'lucide-react';
import api, { cachedGet, getCachedSnapshot, invalidateApiCache, setPageSEO } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import WebsitePreviewModal from '../../components/WebsitePreviewModal';

const CHAT_ADMIN_URL = '/chat/admin';
let chatAdminEndpointMissing = false;

const DEFAULT_CHATBOT_CONFIG = {
  enabled: true,
  botName: 'REDVEIN CONCIERGE',
  welcomeMessage:
    'Welcome to REDVEIN. Ask me about heavyweight drops, sizing, order tracking, active coupons, or store policies.',
  quickPrompts: [
    'Best Sellers',
    'New Drops',
    'Track My Order',
    'Exchange Policy',
    'Size Guide',
    'Active Coupons',
    'Talk to Support',
  ],
  customFaqs: [],
};

function mergeConfig(incoming) {
  if (!incoming) return DEFAULT_CHATBOT_CONFIG;
  return {
    ...DEFAULT_CHATBOT_CONFIG,
    ...incoming,
    quickPrompts: incoming.quickPrompts || DEFAULT_CHATBOT_CONFIG.quickPrompts,
    customFaqs: incoming.customFaqs || [],
  };
}

export default function AdminChatbotPage() {
  const { settings, refreshStore } = useStore();
  const { showToast } = useToast();

  const cachedAdmin = getCachedSnapshot(CHAT_ADMIN_URL);
  const cachedEnq = getCachedSnapshot('/enquiries');
  const initialChatbotEnq = (cachedEnq?.enquiries || []).filter(
    (e) => e.source === 'chatbot' || String(e.subject || '').startsWith('[Chatbot]')
  );

  const [config, setConfig] = useState(() =>
    mergeConfig(cachedAdmin?.chatbotConfig || settings?.chatbotConfig)
  );
  const [newPrompt, setNewPrompt] = useState('');
  const [newFaq, setNewFaq] = useState({ question: '', keywordsText: '', answer: '' });
  const [stats, setStats] = useState(() => ({
    count: cachedAdmin?.chatbotEnquiriesCount ?? initialChatbotEnq.length ?? 0,
    recent: cachedAdmin?.recentChatbotEnquiries ?? initialChatbotEnq.slice(0, 10) ?? [],
  }));
  const [loading, setLoading] = useState(
    () => !cachedAdmin && !settings && !cachedEnq
  );
  const [saving, setSaving] = useState(false);
  const [backendFallbackNotice, setBackendFallbackNotice] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  const loadChatbotAdmin = async (force = false) => {
    setBackendFallbackNotice('');
    if (!chatAdminEndpointMissing) {
      try {
        const data = await cachedGet(CHAT_ADMIN_URL, { ttlMs: 30000, force });
        if (data.chatbotConfig) {
          setConfig(mergeConfig(data.chatbotConfig));
        }
        setStats({
          count: data.chatbotEnquiriesCount || 0,
          recent: data.recentChatbotEnquiries || [],
        });
        setLoading(false);
        return;
      } catch (err) {
        if (err?.response?.status === 404) {
          chatAdminEndpointMissing = true;
        }
      }
    }

    // Fast fallback for older backend deployments without /api/chat/admin
    try {
      const [settingsRes, enquiriesRes] = await Promise.allSettled([
        settings ? Promise.resolve({ settings }) : cachedGet('/settings', { ttlMs: 45000 }),
        cachedGet('/enquiries', { ttlMs: 30000, force }),
      ]);

      const fetchedSettings =
        settingsRes.status === 'fulfilled' ? settingsRes.value?.settings : settings;
      const allEnquiries =
        enquiriesRes.status === 'fulfilled' ? enquiriesRes.value?.enquiries || [] : [];
      const chatbotEnquiries = allEnquiries.filter(
        (e) => e.source === 'chatbot' || String(e.subject || '').startsWith('[Chatbot]')
      );

      if (fetchedSettings?.chatbotConfig) {
        setConfig(mergeConfig(fetchedSettings.chatbotConfig));
      } else {
        setBackendFallbackNotice(
          'Loaded default chatbot configuration. Note: Redeploy the latest Backend to persist custom chatbot rules if /api/chat/admin is missing on the server.'
        );
      }

      setStats({
        count: chatbotEnquiries.length,
        recent: chatbotEnquiries.slice(0, 10),
      });
    } catch {
      showToast('Failed to load chatbot settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Chatbot Manager | REDVEIN Admin');
    loadChatbotAdmin(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveConfig = async (nextConfig = config) => {
    setSaving(true);
    try {
      const { data } = await api.put('/settings', { chatbotConfig: nextConfig });
      invalidateApiCache('/chat/admin');
      invalidateApiCache('/settings');
      await refreshStore();
      if (data?.settings && !data.settings.chatbotConfig) {
        showToast(
          'Settings updated, but the backend server does not have chatbotConfig schema deployed yet.',
          'info'
        );
      } else {
        showToast('Chatbot settings saved & synced to storefront');
      }
    } catch {
      showToast('Failed to save chatbot settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPrompt = () => {
    const clean = newPrompt.trim();
    if (!clean) return;
    if (config.quickPrompts.includes(clean)) {
      showToast('Prompt already exists', 'info');
      return;
    }
    setConfig((prev) => ({ ...prev, quickPrompts: [...prev.quickPrompts, clean] }));
    setNewPrompt('');
  };

  const handleRemovePrompt = (chip) => {
    setConfig((prev) => ({
      ...prev,
      quickPrompts: prev.quickPrompts.filter((p) => p !== chip),
    }));
  };

  const handleAddFaq = (e) => {
    e.preventDefault();
    if (!newFaq.question.trim() || !newFaq.answer.trim()) return;
    const keywords = newFaq.keywordsText
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    const faqItem = {
      question: newFaq.question.trim(),
      keywords,
      answer: newFaq.answer.trim(),
      isActive: true,
    };
    setConfig((prev) => ({
      ...prev,
      customFaqs: [...(prev.customFaqs || []), faqItem],
    }));
    setNewFaq({ question: '', keywordsText: '', answer: '' });
  };

  const toggleFaqActive = (index) => {
    setConfig((prev) => ({
      ...prev,
      customFaqs: prev.customFaqs.map((item, i) =>
        i === index ? { ...item, isActive: !item.isActive } : item
      ),
    }));
  };

  const removeFaq = (index) => {
    setConfig((prev) => ({
      ...prev,
      customFaqs: prev.customFaqs.filter((_, i) => i !== index),
    }));
  };

  if (loading) {
    return (
      <div className="p-8 text-xs uppercase tracking-widest text-[#52525B]">
        Loading chatbot configuration...
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#52525B]">
            Storefront Concierge
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#0E0E0E]">
            Chatbot Manager
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="min-h-[42px] border border-[#0E0E0E] bg-white text-[#0E0E0E] px-4 py-2.5 font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" /> Website Preview
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveConfig(config)}
            className="min-h-[42px] bg-[#0E0E0E] text-white px-5 py-2.5 font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#3A3A3A] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-[#E04B56]" />
            {saving ? 'Saving...' : 'Save All Changes'}
          </button>
        </div>
      </div>

      {backendFallbackNotice && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-3 text-xs leading-relaxed">
          {backendFallbackNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* General Bot Settings */}
        <div className="lg:col-span-6 bg-white text-[#0E0E0E] border border-black/15 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-black/10 pb-3">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#8B0E18]" />
              <h2 className="font-display text-base font-extrabold uppercase text-[#0E0E0E]">
                Widget Configuration
              </h2>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enabled !== false}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                className="w-4 h-4 accent-[#0E0E0E]"
              />
              <span className="font-bold uppercase text-[#0E0E0E]">
                {config.enabled !== false ? 'Active' : 'Hidden'}
              </span>
            </label>
          </div>

          <div>
            <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">
              Assistant Name
            </label>
            <input
              value={config.botName}
              onChange={(e) => setConfig({ ...config, botName: e.target.value })}
              className="w-full min-h-[40px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase text-[#3A3A3A] mb-1">
              Welcome Message
            </label>
            <textarea
              rows={3}
              value={config.welcomeMessage}
              onChange={(e) => setConfig({ ...config, welcomeMessage: e.target.value })}
              className="w-full rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
            />
          </div>

          {/* Quick Prompts */}
          <div className="pt-2 border-t border-black/10 space-y-2.5">
            <label className="block font-semibold uppercase text-[#3A3A3A]">
              Quick-Reply Chips
            </label>
            <div className="flex flex-wrap gap-2">
              {config.quickPrompts.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FAFAFA] border border-black/15 px-3 py-1 text-[11px] font-semibold uppercase text-[#0E0E0E]"
                >
                  {chip}
                  <button
                    type="button"
                    onClick={() => handleRemovePrompt(chip)}
                    aria-label={`Remove ${chip}`}
                    className="text-red-600 hover:text-red-800 cursor-pointer font-bold"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddPrompt();
                  }
                }}
                placeholder="Add quick chip (e.g. Hoodies Under ₹3000)"
                className="flex-1 min-h-[38px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddPrompt}
                className="min-h-[38px] rounded-full bg-[#0E0E0E] text-white px-4 font-semibold uppercase hover:bg-[#3A3A3A] cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
        </div>

        {/* Escalation Tickets Overview */}
        <div className="lg:col-span-6 bg-white border border-black/10 p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-black/10 pb-3">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#0E0E0E]" />
              <h2 className="font-display text-base font-extrabold uppercase text-[#0E0E0E]">
                Chatbot Escalations ({stats.count})
              </h2>
            </div>
            <Link
              to="/admin/enquiries"
              className="inline-flex items-center gap-1 font-bold uppercase text-[#0E0E0E] hover:underline"
            >
              Open Inbox <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {stats.recent.length === 0 ? (
            <p className="text-[#52525B] py-6 text-center bg-[#FAFAFA] border border-black/10">
              No support tickets escalated from the chatbot yet.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
              {stats.recent.map((enq) => (
                <div
                  key={enq._id}
                  className="bg-[#FAFAFA] border border-black/10 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold uppercase text-[#0E0E0E] truncate">
                      {enq.subject}
                    </span>
                    <span className="bg-[#8B0E18] text-[#FAFAFA] px-2 py-0.5 text-[10px] font-bold uppercase shrink-0">
                      {enq.status}
                    </span>
                  </div>
                  <p className="text-[#666666]">
                    {enq.name} ({enq.email})
                  </p>
                  <p className="text-[#3A3A3A] line-clamp-2">{enq.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Custom FAQs Manager */}
      <div className="bg-white border border-black/10 p-4 sm:p-6 space-y-5">
        <div className="border-b border-black/10 pb-3">
          <h2 className="font-display text-base font-extrabold uppercase text-[#0E0E0E]">
            Custom FAQ Rules
          </h2>
          <p className="text-[#52525B] mt-0.5">
            Define custom question/keyword answers. Matched automatically before general fallback.
          </p>
        </div>

        <div className="space-y-3">
          {(config.customFaqs || []).map((faq, idx) => (
            <div
              key={`${faq.question}-${idx}`}
              className="border border-black/15 bg-[#FAFAFA] p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold uppercase text-[#0E0E0E]">{faq.question}</span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                      faq.isActive !== false
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-black/10 text-black/60'
                    }`}
                  >
                    {faq.isActive !== false ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="text-[#3A3A3A] leading-relaxed">{faq.answer}</p>
                {Array.isArray(faq.keywords) && faq.keywords.length > 0 && (
                  <p className="text-[11px] text-[#52525B]">
                    Keywords: {faq.keywords.join(', ')}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleFaqActive(idx)}
                  className="border border-black/20 bg-white px-2.5 py-1.5 font-semibold uppercase hover:border-black cursor-pointer"
                >
                  {faq.isActive !== false ? 'Pause' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => removeFaq(idx)}
                  aria-label="Delete FAQ"
                  className="p-1.5 border border-red-200 bg-red-50 text-red-700 hover:bg-red-700 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add FAQ Form */}
        <form onSubmit={handleAddFaq} className="bg-[#FAFAFA] text-[#0E0E0E] border border-black/15 rounded-xl p-4 space-y-3">
          <p className="font-bold uppercase text-[#0E0E0E]">Add New FAQ Rule</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Question (e.g. Do you ship internationally?)"
              value={newFaq.question}
              onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
              className="w-full min-h-[38px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
            />
            <input
              placeholder="Keywords comma-separated (e.g. international, overseas, global)"
              value={newFaq.keywordsText}
              onChange={(e) => setNewFaq({ ...newFaq, keywordsText: e.target.value })}
              className="w-full min-h-[38px] rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
            />
          </div>
          <textarea
            required
            rows={2}
            placeholder="Bot Answer..."
            value={newFaq.answer}
            onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
            className="w-full rounded-xl bg-white border border-black/15 px-3 py-2 text-[#0E0E0E] focus:border-[#0E0E0E] focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <button
              type="submit"
              className="min-h-[36px] rounded-full bg-[#0E0E0E] text-white px-4 py-1.5 text-[11px] font-semibold uppercase hover:bg-[#3A3A3A] cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add FAQ to Draft
            </button>
            <span className="text-[11px] text-[#52525B]">
              Remember to click &ldquo;Save All Changes&rdquo; above to publish updates.
            </span>
          </div>
        </form>
      </div>

      {previewOpen && (
        <WebsitePreviewModal
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title={`Chatbot Website Preview — ${config.botName || 'REDVEIN CONCIERGE'}`}
          subtitle="How your Concierge Widget and quick replies appear to storefront visitors"
          urlPath="/"
        >
          <div className="p-5 sm:p-10 space-y-6">
            {config.enabled === false && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2 text-xs font-semibold max-w-md mx-auto">
                Note: Widget visibility is set to Hidden — shoppers will not see the chatbot until enabled.
              </div>
            )}

            <div className="max-w-sm mx-auto bg-white border border-black/20 shadow-2xl overflow-hidden flex flex-col">
              <div className="bg-[#0E0E0E] text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-[#8B0E18] text-[#FAFAFA] flex items-center justify-center">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-display text-xs font-extrabold uppercase tracking-wider text-white">
                      {config.botName || 'REDVEIN CONCIERGE'}
                    </p>
                    <p className="text-[10px] text-[#E04B56]">Online • Store Assistant</p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-[#FAFAFA] space-y-3 text-xs">
                <div className="bg-white border border-black/10 p-3 text-[#0E0E0E] leading-relaxed">
                  {config.welcomeMessage || DEFAULT_CHATBOT_CONFIG.welcomeMessage}
                </div>

                {(config.quickPrompts || []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {config.quickPrompts.map((chip) => (
                      <span
                        key={chip}
                        className="bg-white border border-black/20 px-2.5 py-1 text-[10px] font-semibold uppercase text-[#0E0E0E]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-[10px] text-neutral-500 pt-1">
                  Active Custom FAQ Rules: {(config.customFaqs || []).filter((f) => f.isActive !== false).length}
                </p>
              </div>

              <div className="p-3 bg-white border-t border-black/10 flex items-center gap-2">
                <div className="flex-1 border border-black/15 px-3 py-2 text-[11px] text-neutral-400">
                  Ask about drops, sizing, orders...
                </div>
                <span className="bg-[#0E0E0E] text-white p-2">
                  <Send className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>

            <div className="flex justify-center">
              <span className="inline-flex items-center gap-2 bg-[#0E0E0E] text-white border border-[#8B0E18]/40/40 px-4 py-2.5 text-xs font-bold uppercase tracking-wider shadow-lg">
                <MessageCircle className="w-4 h-4 text-[#E04B56]" />
                Need Help?
              </span>
            </div>
          </div>
        </WebsitePreviewModal>
      )}
    </div>
  );
}
