import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Plus, Save, Trash2, Mail, ArrowRight } from 'lucide-react';
import api, { setPageSEO } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';

const DEFAULT_CHATBOT_CONFIG = {
  enabled: true,
  botName: 'RAWFORM CONCIERGE',
  welcomeMessage:
    'Welcome to RAWFORM®. Ask me about heavyweight drops, sizing, order tracking, active coupons, or store policies.',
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

export default function AdminChatbotPage() {
  const { settings, refreshStore } = useStore();
  const { showToast } = useToast();

  const [config, setConfig] = useState(DEFAULT_CHATBOT_CONFIG);
  const [newPrompt, setNewPrompt] = useState('');
  const [newFaq, setNewFaq] = useState({ question: '', keywordsText: '', answer: '' });
  const [stats, setStats] = useState({ count: 0, recent: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [backendFallbackNotice, setBackendFallbackNotice] = useState('');

  const loadChatbotAdmin = async () => {
    setBackendFallbackNotice('');
    try {
      const { data } = await api.get('/chat/admin');
      if (data.chatbotConfig) {
        setConfig({
          ...DEFAULT_CHATBOT_CONFIG,
          ...data.chatbotConfig,
          quickPrompts: data.chatbotConfig.quickPrompts || DEFAULT_CHATBOT_CONFIG.quickPrompts,
          customFaqs: data.chatbotConfig.customFaqs || [],
        });
      }
      setStats({
        count: data.chatbotEnquiriesCount || 0,
        recent: data.recentChatbotEnquiries || [],
      });
    } catch {
      // Fallback for older backend deployments where /api/chat/admin isn't deployed yet
      try {
        const [settingsRes, enquiriesRes] = await Promise.allSettled([
          settings ? Promise.resolve({ data: { settings } }) : api.get('/settings'),
          api.get('/enquiries'),
        ]);

        const fetchedSettings =
          settingsRes.status === 'fulfilled' ? settingsRes.value?.data?.settings : settings;
        const allEnquiries =
          enquiriesRes.status === 'fulfilled' ? enquiriesRes.value?.data?.enquiries || [] : [];
        const chatbotEnquiries = allEnquiries.filter(
          (e) => e.source === 'chatbot' || String(e.subject || '').startsWith('[Chatbot]')
        );

        if (fetchedSettings?.chatbotConfig) {
          setConfig({
            ...DEFAULT_CHATBOT_CONFIG,
            ...fetchedSettings.chatbotConfig,
            quickPrompts:
              fetchedSettings.chatbotConfig.quickPrompts || DEFAULT_CHATBOT_CONFIG.quickPrompts,
            customFaqs: fetchedSettings.chatbotConfig.customFaqs || [],
          });
        } else {
          setConfig(DEFAULT_CHATBOT_CONFIG);
          setBackendFallbackNotice(
            'Loaded default chatbot configuration. Note: Redeploy the latest Backend to persist custom chatbot rules if /api/chat/admin is missing on the server.'
          );
        }

        setStats({
          count: chatbotEnquiries.length,
          recent: chatbotEnquiries.slice(0, 10),
        });
      } catch {
        setConfig(DEFAULT_CHATBOT_CONFIG);
        showToast('Failed to load chatbot settings', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSEO('Chatbot Manager | RAWFORM® Admin');
    loadChatbotAdmin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveConfig = async (nextConfig = config) => {
    setSaving(true);
    try {
      const { data } = await api.put('/settings', { chatbotConfig: nextConfig });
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
      <div className="p-8 text-xs uppercase tracking-widest text-[#777777]">
        Loading chatbot configuration...
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#777777]">
            Storefront Concierge
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171717]">
            Chatbot Manager
          </h1>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => saveConfig(config)}
          className="min-h-[42px] bg-[#171717] text-white px-5 py-2.5 font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#333333] transition-colors cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4 text-[#C6B69A]" />
          {saving ? 'Saving...' : 'Save All Changes'}
        </button>
      </div>

      {backendFallbackNotice && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-3 text-xs leading-relaxed">
          {backendFallbackNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* General Bot Settings */}
        <div className="lg:col-span-6 bg-white border border-black/10 p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-black/10 pb-3">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#171717]" />
              <h2 className="font-display text-base font-extrabold uppercase text-[#171717]">
                Widget Configuration
              </h2>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enabled !== false}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                className="w-4 h-4 accent-[#171717]"
              />
              <span className="font-bold uppercase text-[#171717]">
                {config.enabled !== false ? 'Active' : 'Hidden'}
              </span>
            </label>
          </div>

          <div>
            <label className="block font-semibold uppercase mb-1 text-[#333333]">
              Assistant Name
            </label>
            <input
              value={config.botName}
              onChange={(e) => setConfig({ ...config, botName: e.target.value })}
              className="w-full min-h-[40px] border border-black/20 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase mb-1 text-[#333333]">
              Welcome Message
            </label>
            <textarea
              rows={3}
              value={config.welcomeMessage}
              onChange={(e) => setConfig({ ...config, welcomeMessage: e.target.value })}
              className="w-full border border-black/20 px-3 py-2"
            />
          </div>

          {/* Quick Prompts */}
          <div className="pt-2 border-t border-black/10 space-y-2.5">
            <label className="block font-semibold uppercase text-[#333333]">
              Quick-Reply Chips
            </label>
            <div className="flex flex-wrap gap-2">
              {config.quickPrompts.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-1.5 bg-[#F5F5F0] border border-black/20 px-2.5 py-1 text-[11px] font-semibold uppercase text-[#171717]"
                >
                  {chip}
                  <button
                    type="button"
                    onClick={() => handleRemovePrompt(chip)}
                    aria-label={`Remove ${chip}`}
                    className="text-red-700 hover:text-red-900 cursor-pointer font-bold"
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
                className="flex-1 min-h-[38px] border border-black/20 px-3 py-2"
              />
              <button
                type="button"
                onClick={handleAddPrompt}
                className="min-h-[38px] bg-[#171717] text-white px-3.5 font-semibold uppercase hover:bg-[#333333] cursor-pointer flex items-center gap-1"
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
              <Mail className="w-4 h-4 text-[#171717]" />
              <h2 className="font-display text-base font-extrabold uppercase text-[#171717]">
                Chatbot Escalations ({stats.count})
              </h2>
            </div>
            <Link
              to="/admin/enquiries"
              className="inline-flex items-center gap-1 font-bold uppercase text-[#171717] hover:underline"
            >
              Open Inbox <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {stats.recent.length === 0 ? (
            <p className="text-[#777777] py-6 text-center bg-[#F5F5F0] border border-black/10">
              No support tickets escalated from the chatbot yet.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
              {stats.recent.map((enq) => (
                <div
                  key={enq._id}
                  className="bg-[#F5F5F0] border border-black/10 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold uppercase text-[#171717] truncate">
                      {enq.subject}
                    </span>
                    <span className="bg-[#171717] text-[#C6B69A] px-2 py-0.5 text-[10px] font-bold uppercase shrink-0">
                      {enq.status}
                    </span>
                  </div>
                  <p className="text-[#666666]">
                    {enq.name} ({enq.email})
                  </p>
                  <p className="text-[#333333] line-clamp-2">{enq.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Custom FAQs Manager */}
      <div className="bg-white border border-black/10 p-4 sm:p-6 space-y-5">
        <div className="border-b border-black/10 pb-3">
          <h2 className="font-display text-base font-extrabold uppercase text-[#171717]">
            Custom FAQ Rules
          </h2>
          <p className="text-[#777777] mt-0.5">
            Define custom question/keyword answers. Matched automatically before general fallback.
          </p>
        </div>

        <div className="space-y-3">
          {(config.customFaqs || []).map((faq, idx) => (
            <div
              key={`${faq.question}-${idx}`}
              className="border border-black/15 bg-[#F5F5F0] p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold uppercase text-[#171717]">{faq.question}</span>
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
                <p className="text-[#333333] leading-relaxed">{faq.answer}</p>
                {Array.isArray(faq.keywords) && faq.keywords.length > 0 && (
                  <p className="text-[11px] text-[#777777]">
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
        <form onSubmit={handleAddFaq} className="border-t border-black/10 pt-4 space-y-3">
          <p className="font-bold uppercase text-[#171717]">Add New FAQ Rule</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Question (e.g. Do you ship internationally?)"
              value={newFaq.question}
              onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
              className="w-full min-h-[38px] border border-black/20 px-3 py-2"
            />
            <input
              placeholder="Keywords comma-separated (e.g. international, overseas, global)"
              value={newFaq.keywordsText}
              onChange={(e) => setNewFaq({ ...newFaq, keywordsText: e.target.value })}
              className="w-full min-h-[38px] border border-black/20 px-3 py-2"
            />
          </div>
          <textarea
            required
            rows={2}
            placeholder="Bot Answer..."
            value={newFaq.answer}
            onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
            className="w-full border border-black/20 px-3 py-2"
          />
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <button
              type="submit"
              className="min-h-[38px] bg-[#171717] text-white px-4 py-2 font-semibold uppercase hover:bg-[#333333] cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add FAQ to Draft
            </button>
            <span className="text-[11px] text-[#777777]">
              Remember to click &ldquo;Save All Changes&rdquo; above to publish updates.
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
