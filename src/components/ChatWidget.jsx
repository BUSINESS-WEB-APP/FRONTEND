import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageCircle,
  X,
  Send,
  RotateCcw,
  ArrowRight,
  Copy,
  PackageSearch,
  Headphones,
  CheckCircle2,
  Bot,
} from 'lucide-react';
import api, { formatINR, resolveImageUrl, validateExternalUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { runLocalStorefrontFallback } from '../utils/chatFallback';
import { renderBrandText } from './BrandLogo';

const DEFAULT_WELCOME =
  'Welcome to REDVEIN. Ask me about heavyweight drops, sizing, order tracking, active coupons, or store policies.';

const DEFAULT_PROMPTS = [
  'Best Sellers',
  'New Drops',
  'Track My Order',
  'Exchange Policy',
  'Size Guide',
  'Active Coupons',
  'Talk to Support',
];

function renderFormattedText(text) {
  const lines = String(text || '').split('\n');
  return lines.map((line, lineIdx) => {
    const segments = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <span key={lineIdx} className={lineIdx > 0 ? 'block mt-1.5' : 'block'}>
        {segments.map((seg, segIdx) => {
          if (seg.startsWith('**') && seg.endsWith('**')) {
            return (
              <strong key={segIdx} className="font-bold text-[#0E0E0E]">
                {renderBrandText(seg.slice(2, -2), { className: 'tracking-[0.06em]' })}
              </strong>
            );
          }
          if (seg.startsWith('`') && seg.endsWith('`')) {
            return (
              <code
                key={segIdx}
                className="bg-black/10 px-1 py-0.5 text-[11px] font-mono uppercase"
              >
                {seg.slice(1, -1)}
              </code>
            );
          }
          return (
            <span key={segIdx}>
              {renderBrandText(seg, { className: 'tracking-[0.06em]' })}
            </span>
          );
        })}
      </span>
    );
  });
}

function InlineOrderLookup({ pendingOrderNumber = '', onLookup, disabled }) {
  const [orderNumber, setOrderNumber] = useState(pendingOrderNumber);
  const [email, setEmail] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!orderNumber.trim() || !email.trim()) return;
    onLookup({ orderNumber: orderNumber.trim().toUpperCase(), email: email.trim() });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-2.5 rounded-xl bg-[#FAFAFA] border border-black/10 p-3 space-y-2"
    >
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#0E0E0E]">
        <PackageSearch className="w-3.5 h-3.5 text-[#8B0E18]" />
        {pendingOrderNumber ? `Verify Email for ${pendingOrderNumber}` : 'Order Lookup'}
      </div>
      {!pendingOrderNumber && (
        <input
          type="text"
          required
          placeholder="Order No. (e.g. RF-261205-2088)"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
          className="w-full rounded-lg bg-white border border-black/15 px-3 py-2 text-[11px] uppercase focus:border-[#0E0E0E] focus:outline-none"
        />
      )}
      <input
        type="email"
        required
        placeholder="Checkout Email Address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full rounded-lg bg-white border border-black/15 px-3 py-2 text-[11px] focus:border-[#0E0E0E] focus:outline-none"
      />
      <button
        type="submit"
        disabled={disabled}
        className="w-full rounded-full bg-[#0E0E0E] text-white py-2 text-[10px] font-semibold uppercase tracking-wider hover:bg-[#8B0E18] transition-colors cursor-pointer disabled:opacity-50"
      >
        Check Order Status
      </button>
    </form>
  );
}

function InlineSupportForm({ user, onSubmitted }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    subject: 'Storefront Support Enquiry',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;
    setSubmitting(true);
    try {
      let replyMsg = 'Your ticket has been sent to our support team.';
      try {
        const { data } = await api.post('/chat/escalate', form);
        if (data?.message) replyMsg = data.message;
      } catch (primaryErr) {
        if (primaryErr?.response?.status && primaryErr.response.status !== 404) {
          throw primaryErr;
        }
        const subject = form.subject.startsWith('[Chatbot]')
          ? form.subject
          : `[Chatbot] ${form.subject}`;
        const { data } = await api.post('/enquiries', { ...form, subject });
        if (data?.message) replyMsg = data.message;
      }
      setSubmitted(true);
      showToast('Support ticket submitted');
      onSubmitted?.(replyMsg);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit ticket', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="mt-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2 text-[11px] text-emerald-900">
        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
        <span>Ticket received! Our team will respond via email shortly.</span>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-2.5 rounded-xl bg-[#FAFAFA] border border-black/10 p-3 space-y-2"
    >
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#0E0E0E]">
        <Headphones className="w-3.5 h-3.5 text-[#8B0E18]" /> Raise Support Ticket
      </div>
      <input
        type="text"
        required
        placeholder="Your Name *"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        className="w-full rounded-lg bg-white border border-black/15 px-3 py-2 text-[11px] focus:border-[#0E0E0E] focus:outline-none"
      />
      <input
        type="email"
        required
        placeholder="Email Address *"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className="w-full rounded-lg bg-white border border-black/15 px-3 py-2 text-[11px] focus:border-[#0E0E0E] focus:outline-none"
      />
      <input
        type="text"
        required
        placeholder="Subject *"
        value={form.subject}
        onChange={(e) => setForm({ ...form, subject: e.target.value })}
        className="w-full rounded-lg bg-white border border-black/15 px-3 py-2 text-[11px] focus:border-[#0E0E0E] focus:outline-none"
      />
      <textarea
        rows={2}
        required
        placeholder="Describe how we can help..."
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
        className="w-full rounded-lg bg-white border border-black/15 px-3 py-2 text-[11px] focus:border-[#0E0E0E] focus:outline-none resize-none"
      />
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full bg-[#0E0E0E] text-white py-2 text-[10px] font-semibold uppercase tracking-wider hover:bg-[#8B0E18] transition-colors cursor-pointer disabled:opacity-50"
      >
        {submitting ? 'Sending...' : 'Submit Ticket'}
      </button>
    </form>
  );
}

export default function ChatWidget() {
  const { user } = useAuth();
  const { settings, categories, offers } = useStore();

  const botConfig = settings?.chatbotConfig;
  if (botConfig?.enabled === false) return null;

  const storageKey = `redvein_chat_history_${user?._id || 'guest'}`;
  const botName = botConfig?.botName || 'REDVEIN CONCIERGE';
  const welcomeMessage = botConfig?.welcomeMessage || DEFAULT_WELCOME;
  const quickPrompts =
    Array.isArray(botConfig?.quickPrompts) && botConfig.quickPrompts.length > 0
      ? botConfig.quickPrompts
      : DEFAULT_PROMPTS;

  return (
    <ChatWidgetInner
      key={storageKey}
      user={user}
      settings={settings}
      categories={categories}
      offers={offers}
      storageKey={storageKey}
      botName={botName}
      welcomeMessage={welcomeMessage}
      quickPrompts={quickPrompts}
    />
  );
}

function ChatWidgetInner({
  user,
  settings,
  categories,
  offers,
  storageKey,
  botName,
  welcomeMessage,
  quickPrompts,
}) {
  const { showToast } = useToast();
  const promptList = useMemo(() => quickPrompts, [quickPrompts]);

  const createWelcomeMsg = () => ({
    id: `welcome-${Date.now()}`,
    sender: 'bot',
    text: welcomeMessage,
    quickReplies: promptList,
    timestamp: Date.now(),
  });

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore invalid storage
    }
    return [createWelcomeMsg()];
  });

  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  // Persist messages
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore storage quota errors
    }
  }, [messages, storageKey]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, sending]);

  // Escape key closes drawer
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const sendMessage = async (textToSend, extraPayload = {}) => {
    const clean = String(textToSend || '').trim();
    if (!clean && !extraPayload.orderNumber) return;
    if (sending) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean || `Track order ${extraPayload.orderNumber}`,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      let data;
      try {
        const res = await api.post('/chat/message', {
          message: clean,
          ...extraPayload,
        });
        data = res.data;
      } catch {
        data = await runLocalStorefrontFallback({
          message: clean,
          orderNumber: extraPayload.orderNumber,
          email: extraPayload.email,
          user,
          settings,
          categories,
          offers,
        });
      }

      const botMsg = {
        id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'bot',
        text: data.reply,
        quickReplies: data.quickReplies || [],
        products: data.products || [],
        orders: data.orders || [],
        coupons: data.coupons || [],
        action: data.action || null,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'bot',
          text: 'Connection issue reaching REDVEIN assistant. Please try again in a moment.',
          quickReplies: quickPrompts.slice(0, 4),
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleReset = () => {
    const fresh = [createWelcomeMsg()];
    setMessages(fresh);
    try {
      localStorage.setItem(storageKey, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  const handleCopyCoupon = (code) => {
    navigator.clipboard?.writeText(code);
    showToast(`Copied code ${code}`);
  };

  const lastBotMsgIndex = [...messages].reverse().findIndex((m) => m.sender === 'bot');
  const activeBotIdx = lastBotMsgIndex >= 0 ? messages.length - 1 - lastBotMsgIndex : -1;

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-[60]">
      {open ? (
        <section
          aria-label={botName}
          className="w-[calc(100vw-1.5rem)] sm:w-[392px] h-[min(500px,calc(100dvh-7rem))] sm:h-[min(560px,calc(100dvh-8rem))] bg-[#F6F6F7] border border-black/10 rounded-2xl shadow-[0_24px_64px_-12px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <header className="bg-[#0E0E0E] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-9 h-9 rounded-xl bg-[#8B0E18] text-[#FAFAFA] flex items-center justify-center shrink-0 shadow-sm">
                <Bot className="w-[18px] h-[18px]" strokeWidth={2} />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0E0E0E]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-xs font-bold uppercase tracking-wider truncate">
                    {renderBrandText(botName, { variant: 'light', className: 'tracking-[0.12em]' })}
                  </span>
                </div>
                <p className="text-[10px] text-white/60 tracking-wide mt-0.5">
                  Online • Instant Store Assistant
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="w-8 h-8 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close chat"
                className="w-8 h-8 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto no-scrollbar px-3.5 py-4 space-y-3">
            {messages.map((msg, idx) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[86%] px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                      isUser
                        ? 'bg-[#0E0E0E] text-white rounded-2xl rounded-br-sm shadow-sm'
                        : 'bg-white text-[#27272A] rounded-2xl rounded-bl-sm border border-black/[0.06] shadow-[0_2px_10px_-4px_rgba(0,0,0,0.08)]'
                    }`}
                  >
                    <div>{isUser ? msg.text : renderFormattedText(msg.text)}</div>

                    {/* Product Cards */}
                    {Array.isArray(msg.products) && msg.products.length > 0 && (
                      <div className="mt-2.5 space-y-2">
                        {msg.products.map((prod) => {
                          const price =
                            prod.discountPrice && prod.discountPrice > 0
                              ? prod.discountPrice
                              : prod.price;
                          return (
                            <Link
                              key={prod._id}
                              to={`/product/${prod.slug}`}
                              onClick={() => setOpen(false)}
                              className="flex items-center gap-2.5 rounded-xl bg-[#FAFAFA] border border-black/[0.08] hover:border-black/30 hover:bg-white p-2 transition-all group"
                            >
                              <img
                                src={resolveImageUrl(prod.image)}
                                alt={prod.name}
                                className="w-12 h-14 rounded-lg object-contain object-center p-0.5 bg-white border border-black/[0.05] shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                {prod.categoryName && (
                                  <p className="text-[9px] uppercase tracking-wider text-[#71717A] truncate">
                                    {prod.categoryName}
                                  </p>
                                )}
                                <p className="font-semibold text-[11px] uppercase text-[#0E0E0E] truncate group-hover:underline">
                                  {prod.name}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="font-mono font-bold text-[11px] text-[#0E0E0E]">
                                    {formatINR(price)}
                                  </span>
                                  {prod.isComingSoon ? (
                                    <span className="rounded-full text-[8.5px] font-semibold uppercase px-2 py-0.5 bg-[#8B0E18] text-white leading-none">
                                      Coming Soon
                                    </span>
                                  ) : prod.totalStock <= 0 ? (
                                    <span className="rounded-full text-[8.5px] font-semibold uppercase px-2 py-0.5 bg-black/10 text-black/60 leading-none">
                                      Sold Out
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-black/35 group-hover:text-black shrink-0" />
                            </Link>
                          );
                        })}
                      </div>
                    )}

                    {/* Order Cards */}
                    {Array.isArray(msg.orders) && msg.orders.length > 0 && (
                      <div className="mt-2.5 space-y-2">
                        {msg.orders.map((ord) => (
                          <div
                            key={ord.orderNumber}
                            className="rounded-xl bg-[#FAFAFA] border border-black/10 p-3 text-[11px] space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-bold text-[#0E0E0E]">
                                #{ord.orderNumber}
                              </span>
                              <span className="rounded-full bg-[#8B0E18] text-white px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider leading-none">
                                {ord.orderStatus.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <p className="text-[#52525B]">
                              {ord.itemsCount} item{ord.itemsCount === 1 ? '' : 's'} •{' '}
                              <span className="font-semibold text-[#0E0E0E]">
                                {formatINR(ord.totalAmount)}
                              </span>
                            </p>
                            <p className="text-[10px] text-[#71717A]">
                              {ord.carrier} • AWB: <span className="font-mono">{ord.trackingNumber}</span>
                            </p>
                            {ord.latestNote && (
                              <p className="text-[10px] text-[#3F3F46] italic">“{ord.latestNote}”</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Coupon Cards */}
                    {Array.isArray(msg.coupons) && msg.coupons.length > 0 && (
                      <div className="mt-2.5 space-y-2">
                        {msg.coupons.map((c) => (
                          <div
                            key={c.code}
                            className="flex items-center justify-between gap-2 rounded-xl bg-[#FAFAFA] border border-dashed border-[#0E0E0E]/35 px-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-extrabold text-[11px] text-[#0E0E0E]">
                                  {c.code}
                                </span>
                                <span className="rounded-full bg-[#8B0E18] text-white px-2 py-0.5 text-[9px] font-semibold uppercase leading-none">
                                  {c.discountLabel}
                                </span>
                              </div>
                              <p className="text-[10px] text-[#71717A] truncate mt-0.5">
                                {c.description}
                                {c.minOrderAmount > 0
                                  ? ` • Min ${formatINR(c.minOrderAmount)}`
                                  : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyCoupon(c.code)}
                              aria-label={`Copy coupon ${c.code}`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center bg-white border border-black/15 hover:border-black hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer shrink-0"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline Action Widgets */}
                    {(msg.action?.type === 'order_lookup' ||
                      msg.action?.type === 'order_email_verify') && (
                      <InlineOrderLookup
                        pendingOrderNumber={msg.action.pendingOrderNumber || ''}
                        disabled={sending}
                        onLookup={({ orderNumber, email }) =>
                          sendMessage(`Track order ${orderNumber}`, { orderNumber, email })
                        }
                      />
                    )}

                    {msg.action?.type === 'support_form' && (
                      <InlineSupportForm
                        user={user}
                        onSubmitted={(replyText) =>
                          setMessages((prev) => [
                            ...prev,
                            {
                              id: `b-sup-${Date.now()}`,
                              sender: 'bot',
                              text: replyText,
                              quickReplies: ['Best Sellers', 'Track My Order'],
                              timestamp: Date.now(),
                            },
                          ])
                        }
                      />
                    )}

                    {msg.action?.type === 'link' && msg.action.to && (
                      <Link
                        to={msg.action.to}
                        onClick={() => setOpen(false)}
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#0E0E0E] text-white px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider hover:bg-[#8B0E18] transition-colors"
                      >
                        {msg.action.label || 'Open Page'} <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>

                  {/* Quick-Reply Chips for the latest bot message */}
                  {!isUser &&
                    idx === activeBotIdx &&
                    Array.isArray(msg.quickReplies) &&
                    msg.quickReplies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2 max-w-[96%]">
                        {msg.quickReplies.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            disabled={sending}
                            onClick={() => sendMessage(chip)}
                            className="rounded-full bg-white border border-black/15 shadow-[0_1px_4px_rgba(0,0,0,0.04)] hover:border-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white text-[#0E0E0E] px-3 py-1.5 text-[10.5px] font-medium tracking-wide transition-all cursor-pointer disabled:opacity-50"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start">
                <div className="bg-white rounded-2xl rounded-bl-sm border border-black/[0.06] shadow-[0_2px_10px_-4px_rgba(0,0,0,0.08)] px-4 py-3 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0E0E0E]/45 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0E0E0E]/45 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0E0E0E]/45 animate-bounce" />
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="px-3 py-2.5 bg-white border-t border-black/[0.08] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about tees, sizing, orders..."
              className="flex-1 min-w-0 bg-[#F4F4F5] border border-transparent rounded-full px-4 py-2.5 text-base sm:text-xs text-[#0E0E0E] placeholder:text-[#71717A] focus:bg-white focus:border-[#0E0E0E]/35 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 rounded-full bg-[#0E0E0E] text-white flex items-center justify-center hover:bg-[#8B0E18] transition-colors cursor-pointer disabled:opacity-40 shrink-0"
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          </form>
        </section>
      ) : (
        <div className="flex flex-col items-end gap-2.5">
          {(() => {
            const rawWa = settings?.contactInfo?.whatsapp;
            const waCheck = validateExternalUrl(rawWa);
            const digits = String(settings?.contactInfo?.phone || '+91 9677493165').replace(/\D/g, '');
            const whatsappUrl =
              waCheck.valid && waCheck.url
                ? waCheck.url
                : digits
                ? `https://wa.me/${digits}`
                : '';
            if (!whatsappUrl) return null;
            return (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                title="Chat on WhatsApp"
                className="group flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-2.5 rounded-full bg-[#0E0E0E] text-white border border-[#25D366]/55 shadow-[0_10px_28px_rgba(0,0,0,0.28)] hover:bg-[#1C1C1C] hover:border-[#25D366] hover:scale-[1.03] active:scale-95 transition-all"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 sm:w-4 sm:h-4 fill-[#25D366] shrink-0"
                  aria-hidden="true"
                >
                  <path d="M12.04 2C6.51 2 2.02 6.48 2.02 12c0 1.77.46 3.5 1.34 5.02L2 22l5.12-1.34A9.96 9.96 0 0 0 12.04 22c5.52 0 10.01-4.48 10.01-10S17.56 2 12.04 2zm5.82 14.12c-.24.69-1.42 1.32-1.96 1.4-.51.07-1.15.1-1.86-.12-.43-.14-.98-.32-1.69-.63-2.98-1.28-4.92-4.27-5.07-4.47-.15-.2-1.21-1.6-1.21-3.06 0-1.46.76-2.18 1.03-2.47.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.25.6.84 2.05.91 2.2.08.15.13.33.03.53-.1.2-.15.32-.3.5-.15.17-.32.39-.45.52-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.02 1.12.99 2.07 1.3 2.37 1.45.3.15.47.12.65-.08.18-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.08.12.08.71-.16 1.4z" />
                </svg>
                <span className="hidden sm:inline text-[11px] font-semibold uppercase tracking-[0.12em] text-white/95 whitespace-nowrap">
                  WhatsApp
                </span>
              </a>
            );
          })()}

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open REDVEIN Chatbot"
            className="group relative flex items-center justify-center gap-2.5 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-full bg-[#0E0E0E] text-white border border-[#8B0E18] shadow-[0_10px_28px_rgba(0,0,0,0.3)] hover:bg-[#262626] hover:scale-[1.03] active:scale-95 transition-all cursor-pointer"
          >
            <span className="relative flex items-center justify-center">
              <MessageCircle className="w-5 h-5 sm:w-4 sm:h-4 text-[#E04B56]" strokeWidth={2.2} />
              <span className="sm:hidden absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#8B0E18] ring-2 ring-[#0E0E0E]" />
            </span>
            <span className="hidden sm:inline font-display text-xs font-extrabold uppercase tracking-wider">
              Need Help?
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
