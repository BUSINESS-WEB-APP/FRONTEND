import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  Phone,
  MapPin,
  Send,
  RefreshCw,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import api, { setPageSEO } from '../api/client';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import SocialLinks from '../components/SocialLinks';
import { normalizeToHtml, formatBrandInHtml } from '../utils/richText';
import { BrandWordmark, renderBrandText } from '../components/BrandLogo';

export function AboutPage() {
  const { settings } = useStore();
  useEffect(() => {
    setPageSEO('About Us | REDVEIN', 'The story and fabric philosophy behind REDVEIN streetwear.', {
      canonicalPath: '/about',
    });
  }, []);

  const aboutHtml = formatBrandInHtml(normalizeToHtml(settings?.pages?.aboutContent));
  const storeName = settings?.storeName || 'REDVEIN';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
      {/* Compact Dark Header Box */}
      <section className="rounded-2xl bg-[#0E0E0E] text-white border border-black/20 px-6 py-5 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_16px_40px_-24px_rgba(14,14,14,0.3)]">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[1.5px] bg-[#E04B56]" />
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#E04B56] font-bold">
              The Brand
            </span>
          </div>
          <h1 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide leading-tight text-white">
            About{' '}
            <BrandWordmark
              name={storeName}
              variant="light"
              className="text-[0.9em] tracking-[0.14em]"
            />
          </h1>
          <p className="text-xs sm:text-sm text-white/75 max-w-lg leading-relaxed">
            Modern everyday streetwear crafted for men and women — heavyweight cotton, clean silhouettes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#0E0E0E] px-5 py-2 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] hover:bg-[#8B0E18] hover:text-white transition-colors"
          >
            <span>Explore Drops</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center rounded-full border border-white/30 bg-white/5 text-white px-4 py-2 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] hover:bg-white hover:text-[#0E0E0E] hover:border-white transition-colors"
          >
            Contact
          </Link>
        </div>
      </section>

      {/* Editorial Story */}
      <section className="rounded-2xl border border-black/10 bg-white p-6 sm:p-8 lg:p-10 shadow-[0_16px_40px_-24px_rgba(14,14,14,0.08)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div className="lg:col-span-4 space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#8B0E18] font-bold">
              Our Story
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-tight text-[#0E0E0E] leading-tight">
              Two Brothers. One Vision.
            </h2>
            <div className="w-10 h-[2px] bg-[#0E0E0E]" />
            <p className="text-xs text-[#52525B] leading-relaxed">
              Every piece starts with proportion, heavyweight comfort, and everyday wearability.
            </p>
          </div>

          <div className="lg:col-span-8">
            <div
              className="redvein-richtext text-sm sm:text-[15px] text-[#27272A] leading-[1.75] [&>h1:first-child]:hidden [&>p:last-child]:mb-0"
              dangerouslySetInnerHTML={{ __html: aboutHtml }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { settings } = useStore();
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const contact = settings?.contactInfo || {};

  useEffect(() => {
    setPageSEO('Contact Us | REDVEIN', 'Reach out to REDVEIN customer care and studio.', {
      canonicalPath: '/contact',
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post('/enquiries', form);
      showToast('Enquiry sent! Our team will respond within 24 hours.');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send enquiry', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
      {/* Compact Dark Header Box */}
      <section className="rounded-2xl bg-[#0E0E0E] text-white border border-black/20 px-6 py-5 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_16px_40px_-24px_rgba(14,14,14,0.3)]">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[1.5px] bg-[#E04B56]" />
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#E04B56] font-bold">
              Customer Support
            </span>
          </div>
          <h1 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide leading-tight text-white">
            Contact Us
          </h1>
          <p className="text-xs sm:text-sm text-white/75 max-w-lg leading-relaxed">
            Questions about orders, sizing, or exchanges? Reach out to our team directly.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-white/25 bg-white/5 px-4 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-white/85 shrink-0 self-start sm:self-auto">
          Replies Within 24 Hours
        </span>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-[#0E0E0E] text-white border border-black/20 p-6 sm:p-7 space-y-6 font-mono text-xs flex flex-col justify-between">
          <div className="space-y-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#E04B56] font-bold">Direct Desk</p>
              <h2 className="font-display text-base sm:text-lg font-bold uppercase tracking-wide mt-1">
                Studio Support
              </h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5">
                <span className="w-9 h-9 rounded-full bg-white/10 text-[#E04B56] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/50">Location</p>
                  <p className="text-white/90 mt-0.5 leading-relaxed">
                    {contact.address || 'Pudukkottai, Tamil Nadu, India'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="w-9 h-9 rounded-full bg-white/10 text-[#E04B56] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/50">Email</p>
                  <a
                    href={`mailto:${contact.email || 'redvein.co@gmail.com'}`}
                    className="text-white/90 hover:text-[#E04B56] transition-colors mt-0.5 inline-block"
                  >
                    {contact.email || 'redvein.co@gmail.com'}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="w-9 h-9 rounded-full bg-white/10 text-[#E04B56] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/50">Phone</p>
                  <a
                    href={`tel:${(contact.phone || '+91 9677493165').replace(/\s+/g, '')}`}
                    className="text-white/90 hover:text-[#E04B56] transition-colors mt-0.5 inline-block"
                  >
                    {contact.phone || '+91 9677493165'}
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-white/15">
            <p className="text-[10px] uppercase tracking-widest text-white/55 mb-3">
              Follow Our Channels
            </p>
            <SocialLinks size="lg" />
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-2xl border border-black/10 p-6 sm:p-7 shadow-[0_16px_40px_-24px_rgba(14,14,14,0.08)] space-y-5 text-xs font-mono"
        >
          <div className="border-b border-black/10 pb-4">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#8B0E18] font-bold">Message Us</p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase mt-0.5 text-[#0E0E0E]">
              Send an Enquiry
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-[#3F3F46] mb-1.5">
                Your Name *
              </label>
              <input
                required
                placeholder="Full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-[#3F3F46] mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-[#3F3F46] mb-1.5">
                Phone Number
              </label>
              <input
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-[#3F3F46] mb-1.5">
                Subject *
              </label>
              <input
                required
                placeholder="Order, size, or product enquiry"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold tracking-wider text-[#3F3F46] mb-1.5">
              Message *
            </label>
            <textarea
              rows={5}
              required
              placeholder="Tell us how we can help..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="rounded-full bg-[#0E0E0E] text-white px-7 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-widest inline-flex items-center gap-2 hover:bg-[#8B0E18] transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> {sending ? 'Sending...' : 'Submit Enquiry'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function PolicyPage({ type }) {
  const { settings } = useStore();
  const exchange = settings?.exchangePolicy || {};

  const config = {
    privacy: {
      title: 'Privacy Policy',
      content: settings?.pages?.privacyPolicy,
    },
    terms: {
      title: 'Terms & Conditions',
      content: settings?.pages?.termsConditions,
    },
    returns: {
      title: 'Return & Exchange Policy',
      content: settings?.pages?.returnRefundPolicy,
    },
  }[type];

  useEffect(() => {
    setPageSEO(`${config.title} | REDVEIN`);
  }, [config.title]);

  const richHtml = formatBrandInHtml(normalizeToHtml(config.content));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
      {/* Compact Dark Header Box */}
      <section className="rounded-2xl bg-[#0E0E0E] text-white border border-black/20 px-6 py-5 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_16px_40px_-24px_rgba(14,14,14,0.3)]">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[1.5px] bg-[#E04B56]" />
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#E04B56] font-bold">
              {renderBrandText('REDVEIN Store Policy', {
                variant: 'light',
                className: 'tracking-[0.14em]',
              })}
            </span>
          </div>
          <h1 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide leading-tight text-white">
            {config.title}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {[
            { key: 'returns', to: '/return-refund-policy', label: 'Exchange Policy' },
            { key: 'privacy', to: '/privacy-policy', label: 'Privacy Policy' },
            { key: 'terms', to: '/terms-conditions', label: 'Terms' },
          ].map((tab) => (
            <Link
              key={tab.key}
              to={tab.to}
              className={`rounded-full px-3.5 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.12em] border transition-colors ${
                type === tab.key
                  ? 'bg-white text-[#0E0E0E] border-white'
                  : 'border-white/25 text-white/80 hover:border-white hover:text-white'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </section>

      <div className="bg-white rounded-2xl border border-black/10 p-6 sm:p-8 lg:p-10 shadow-[0_16px_40px_-24px_rgba(14,14,14,0.08)] space-y-6">
        {type === 'returns' && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 border-b border-black/10 pb-4">
              <span className="w-9 h-9 rounded-full bg-[#0E0E0E] text-[#E04B56] flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4" />
              </span>
              <div className="space-y-1">
                <h2 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#0E0E0E]">
                  {exchange.headline || '7-DAY SIZE EXCHANGE POLICY'}
                </h2>
                <p className="text-sm text-[#3F3F46] leading-relaxed">
                  {exchange.shortNotice ||
                    'We do not accept returns, but you can easily exchange your size within 7 days of delivery.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="rounded-xl border border-black/10 bg-[#FAFAFA] p-4 space-y-1">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                  Exchange Window
                </h3>
                <p className="font-display text-lg font-extrabold text-[#0E0E0E]">
                  {exchange.eligibilityWindowDays || 7} Days from Delivery
                </p>
              </div>
              <div className="rounded-xl border border-black/10 bg-[#FAFAFA] p-4 space-y-1">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
                  Payment Policy
                </h3>
                <p className="font-bold text-[#0E0E0E] text-sm pt-0.5">
                  Prepaid Online Only (COD Not Available)
                </p>
              </div>
            </div>

            {(exchange.conditions || exchange.instructions || exchange.nonExchangeableNote) && (
              <div className="space-y-4 text-sm text-[#3F3F46] leading-relaxed">
                {exchange.conditions && (
                  <div>
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0E0E0E] mb-1">
                      Exchange Conditions
                    </h3>
                    <p>{exchange.conditions}</p>
                  </div>
                )}
                {exchange.instructions && (
                  <div>
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0E0E0E] mb-1">
                      How To Request An Exchange
                    </h3>
                    <p>{exchange.instructions}</p>
                  </div>
                )}
                {exchange.nonExchangeableNote && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-[#F4F4F5] border border-black/10 p-3.5 text-xs text-[#27272A]">
                    <ShieldAlert className="w-4 h-4 text-[#8B0E18] shrink-0 mt-0.5" />
                    <p>{exchange.nonExchangeableNote}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {richHtml && (
          <div
            className={`redvein-richtext text-sm sm:text-[15px] text-[#27272A] leading-relaxed ${
              type === 'returns' ? 'border-t border-black/10 pt-5' : ''
            }`}
            dangerouslySetInnerHTML={{ __html: richHtml }}
          />
        )}
      </div>
    </div>
  );
}
