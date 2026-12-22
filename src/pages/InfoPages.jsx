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
  Layers,
  Users,
  Sparkles,
  Truck,
} from 'lucide-react';
import api, { setPageSEO } from '../api/client';
import BrandLogo, { BrandWordmark } from '../components/BrandLogo';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import SocialLinks from '../components/SocialLinks';
import { normalizeToHtml } from '../utils/richText';

export function AboutPage() {
  const { settings } = useStore();
  useEffect(() => {
    setPageSEO('About Us | REDVEIN', 'The story and fabric philosophy behind REDVEIN streetwear.', {
      canonicalPath: '/about',
    });
  }, []);

  const aboutHtml = normalizeToHtml(settings?.pages?.aboutContent);
  const storeName = settings?.storeName || 'REDVEIN';
  const studioCity = settings?.contactInfo?.address || 'Pudukkottai, Tamil Nadu';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Dark Architectural Typographic Header */}
      <section className="rounded-2xl bg-[#0E0E0E] text-white border border-black/20 p-6 sm:p-10 lg:p-14 shadow-[0_24px_60px_-28px_rgba(14,14,14,0.35)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <span className="w-6 h-[1.5px] bg-[#E04B56]" />
              <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E04B56] font-bold">
                The Brand
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[52px] font-black uppercase tracking-tight leading-[0.96] text-white">
              About {storeName}
            </h1>

            <p className="text-sm sm:text-base text-white/75 max-w-xl leading-relaxed">
              Modern everyday streetwear crafted for men and women — built around heavyweight
              cotton fabrics, clean silhouettes, and wearing your own identity.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-white text-[#0E0E0E] px-6 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] hover:bg-[#8B0E18] hover:text-white transition-colors"
              >
                <span>Explore Drops</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 text-white px-5 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] hover:bg-white hover:text-[#0E0E0E] hover:border-white transition-colors"
              >
                Contact Studio
              </Link>
            </div>
          </div>

          {/* Typographic Brand Specification Panel (No Image) */}
          <div className="lg:col-span-5 rounded-xl border border-white/15 bg-white/[0.04] p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <BrandLogo variant="light" className="w-6 h-6" alt={storeName} />
                <BrandWordmark name={storeName} variant="light" className="text-sm tracking-[0.22em]" />
              </div>
              <span className="rounded-full border border-white/20 px-3 py-0.5 text-[10px] font-mono uppercase tracking-widest text-white/80">
                Men &amp; Women
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-mono">
              <div className="border-l-2 border-[#E04B56] pl-3">
                <p className="text-[10px] text-white/50 uppercase tracking-wider">Founded By</p>
                <p className="font-bold text-white mt-0.5 uppercase">Two Brothers</p>
              </div>
              <div className="border-l-2 border-white/25 pl-3">
                <p className="text-[10px] text-white/50 uppercase tracking-wider">Fabric Weight</p>
                <p className="font-bold text-white mt-0.5 uppercase">240–420 GSM</p>
              </div>
              <div className="border-l-2 border-white/25 pl-3">
                <p className="text-[10px] text-white/50 uppercase tracking-wider">Dispatch</p>
                <p className="font-bold text-white mt-0.5 uppercase">Within 24 Hrs</p>
              </div>
              <div className="border-l-2 border-[#E04B56] pl-3">
                <p className="text-[10px] text-white/50 uppercase tracking-wider">Studio</p>
                <p className="font-bold text-white mt-0.5 uppercase leading-snug">{studioCity}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Story Manifesto (Clean Typographic Two-Column) */}
      <section className="rounded-2xl border border-black/10 bg-white p-6 sm:p-10 lg:p-14 shadow-[0_20px_50px_-28px_rgba(14,14,14,0.08)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#8B0E18] font-bold">
              Our Story
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#0E0E0E] leading-tight">
              Two Brothers. One Vision.
            </h2>
            <div className="w-10 h-[2px] bg-[#0E0E0E] pt-0.5" />
            <p className="text-xs text-[#52525B] leading-relaxed">
              Every piece starts with proportion, heavyweight comfort, and everyday wearability.
            </p>
          </div>

          <div className="lg:col-span-8">
            <div
              className="redvein-richtext text-sm sm:text-[16px] text-[#27272A] leading-[1.75] [&>h1:first-child]:hidden [&>p:last-child]:mb-0"
              dangerouslySetInnerHTML={{ __html: aboutHtml }}
            />
          </div>
        </div>
      </section>

      {/* Brand Craft Metrics Strip */}
      <section className="rounded-2xl border border-black/10 bg-white overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/10">
        {[
          {
            icon: Layers,
            title: '240–420 GSM Cotton',
            desc: 'Thick, structured fabrics built for everyday comfort.',
          },
          {
            icon: Users,
            title: 'Men & Women Fits',
            desc: 'Clean silhouettes made for every style and movement.',
          },
          {
            icon: Sparkles,
            title: 'Small-Batch Drops',
            desc: 'Focused releases crafted without fast-fashion waste.',
          },
          {
            icon: Truck,
            title: '24-Hour Dispatch',
            desc: 'Express India shipping and 7-day size exchange.',
          },
        ].map((item) => (
          <div key={item.title} className="p-5 sm:p-6 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-full bg-[#0E0E0E] text-white flex items-center justify-center shrink-0">
              <item.icon className="w-4 h-4 text-[#E04B56]" />
            </div>
            <div>
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0E0E0E]">
                {item.title}
              </h2>
              <p className="text-xs text-[#52525B] mt-1 leading-relaxed">{item.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Three Core Brand Philosophy Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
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
          <div
            key={item.stat}
            className="rounded-2xl bg-[#0E0E0E] text-white p-7 sm:p-8 border border-black/20 flex flex-col gap-4 hover:border-[#8B0E18]/70 transition-colors"
          >
            <div className="w-8 h-[2px] bg-[#8B0E18]" />
            <div>
              <p className="font-display text-xl lg:text-2xl font-extrabold tracking-tight uppercase">
                {item.stat}
              </p>
              <p className="text-xs font-mono text-white/75 mt-2 uppercase leading-relaxed tracking-wide">
                {item.label}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Bottom Editorial Shop CTA */}
      <section className="rounded-2xl border border-black/10 bg-[#F4F4F5] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8B0E18] font-bold">
            REDVEIN Collection
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-tight text-[#0E0E0E] mt-1">
            Wear Your Own Style
          </h2>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1">
            Discover heavyweight tees, overshirts, and relaxed bottoms crafted for daily wear.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-[#0E0E0E] text-white px-6 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] hover:bg-[#8B0E18] transition-colors"
          >
            <span>Shop All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/new-arrivals"
            className="inline-flex items-center gap-2 rounded-full border border-black/25 bg-white text-[#0E0E0E] px-5 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] hover:border-[#0E0E0E] transition-colors"
          >
            New Arrivals
          </Link>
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
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 sm:space-y-10">
      {/* Open Editorial Header */}
      <section className="text-center max-w-2xl mx-auto space-y-3 pb-2">
        <p className="text-[11px] font-mono uppercase tracking-[0.24em] text-[#8B0E18] font-bold">
          Support
        </p>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold uppercase tracking-tight text-[#0E0E0E]">
          Contact Us
        </h1>
        <p className="text-sm text-[#52525B] leading-relaxed">
          Questions about orders, sizing, or exchanges? Reach out below — our team replies within 24 hours.
        </p>
      </section>

      {/* 3-Column Quick Contact Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 border-y border-black/10 divide-y md:divide-y-0 md:divide-x divide-black/10">
        <div className="py-5 px-4 sm:px-6 flex items-center gap-3.5 md:justify-center">
          <span className="w-10 h-10 rounded-full border border-black/15 flex items-center justify-center shrink-0 text-[#0E0E0E]">
            <MapPin className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-widest text-[#52525B]">Location</p>
            <p className="text-xs sm:text-sm font-medium text-[#0E0E0E] mt-0.5">
              {contact.address || 'Pudukkottai, Tamil Nadu, India'}
            </p>
          </div>
        </div>

        <div className="py-5 px-4 sm:px-6 flex items-center gap-3.5 md:justify-center">
          <span className="w-10 h-10 rounded-full border border-black/15 flex items-center justify-center shrink-0 text-[#0E0E0E]">
            <Mail className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-widest text-[#52525B]">Email</p>
            <a
              href={`mailto:${contact.email || 'redvein.co@gmail.com'}`}
              className="text-xs sm:text-sm font-medium text-[#0E0E0E] hover:underline mt-0.5 inline-block break-all"
            >
              {contact.email || 'redvein.co@gmail.com'}
            </a>
          </div>
        </div>

        <div className="py-5 px-4 sm:px-6 flex items-center gap-3.5 md:justify-center">
          <span className="w-10 h-10 rounded-full border border-black/15 flex items-center justify-center shrink-0 text-[#0E0E0E]">
            <Phone className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-widest text-[#52525B]">Phone</p>
            <a
              href={`tel:${(contact.phone || '+91 9677493165').replace(/\s+/g, '')}`}
              className="text-xs sm:text-sm font-medium text-[#0E0E0E] hover:underline mt-0.5 inline-block"
            >
              {contact.phone || '+91 9677493165'}
            </a>
          </div>
        </div>
      </section>

      {/* Main Split: Form + Customer Care Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white rounded-2xl border border-black/10 p-6 sm:p-8 lg:p-10 space-y-5 text-xs font-mono"
        >
          <div className="border-b border-black/10 pb-4">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#8B0E18] font-bold">
              Write to Us
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold uppercase mt-0.5 text-[#0E0E0E]">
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

        <aside className="lg:col-span-4 rounded-2xl bg-[#0E0E0E] text-white p-7 sm:p-8 space-y-6 font-mono text-xs">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#E04B56] font-bold">
              Help Desk
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold uppercase mt-1">
              Customer Care
            </h2>
            <p className="text-white/70 mt-2.5 leading-relaxed font-sans text-sm">
              Need help picking a size, checking an order status, or requesting a 7-day size exchange? Our team responds within 24 hours.
            </p>
          </div>

          <div className="border-t border-white/15 pt-5 space-y-2.5">
            <p className="text-[10px] uppercase tracking-widest text-white/50">Quick Links</p>
            <div className="flex flex-col gap-2">
              <Link
                to="/track-order"
                className="flex items-center justify-between py-2 border-b border-white/10 text-white/90 hover:text-white group"
              >
                <span>Track Your Order</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/return-refund-policy"
                className="flex items-center justify-between py-2 border-b border-white/10 text-white/90 hover:text-white group"
              >
                <span>Size Exchange Policy</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/about"
                className="flex items-center justify-between py-2 text-white/90 hover:text-white group"
              >
                <span>About REDVEIN</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          <div className="pt-4 border-t border-white/15">
            <p className="text-[10px] uppercase tracking-widest text-white/50 mb-3">
              Connect With Us
            </p>
            <SocialLinks size="lg" />
          </div>
        </aside>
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

  const richHtml = normalizeToHtml(config.content);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
      <section className="rounded-2xl bg-[#0E0E0E] text-white border border-black/20 p-6 sm:p-10 flex flex-col md:flex-row md:items-end justify-between gap-4 shadow-[0_20px_50px_-28px_rgba(14,14,14,0.3)]">
        <div>
          <div className="inline-flex items-center gap-2.5 mb-2">
            <span className="w-5 h-[1.5px] bg-[#E04B56]" />
            <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E04B56] font-bold">
              REDVEIN Store Policy
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-black uppercase tracking-tight">
            {config.title}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { key: 'returns', to: '/return-refund-policy', label: 'Exchange Policy' },
            { key: 'privacy', to: '/privacy-policy', label: 'Privacy Policy' },
            { key: 'terms', to: '/terms-conditions', label: 'Terms' },
          ].map((tab) => (
            <Link
              key={tab.key}
              to={tab.to}
              className={`rounded-full px-3.5 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider border transition-colors ${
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

      <div className="bg-white rounded-2xl border border-black/10 p-6 sm:p-10 lg:p-12 shadow-[0_20px_50px_-28px_rgba(14,14,14,0.08)] space-y-8">
        {type === 'returns' && (
          <div className="space-y-6">
            <div className="rounded-xl bg-[#0E0E0E] text-white p-6 space-y-2.5">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-white/10 text-[#E04B56] flex items-center justify-center shrink-0">
                  <RefreshCw className="w-4 h-4" />
                </span>
                <h2 className="font-display text-lg sm:text-xl font-extrabold uppercase">
                  {exchange.headline || '7-DAY SIZE EXCHANGE POLICY'}
                </h2>
              </div>
              <p className="text-sm text-white/80 leading-relaxed">
                {exchange.shortNotice ||
                  'We do not accept returns, but you can easily exchange your size within 7 days of delivery.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="rounded-xl border border-black/10 bg-[#FAFAFA] p-5 space-y-1.5">
                <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                  Exchange Eligibility Window
                </h3>
                <p className="font-display text-2xl font-extrabold text-[#0E0E0E]">
                  {exchange.eligibilityWindowDays || 7} Days from Delivery
                </p>
              </div>
              <div className="rounded-xl border border-black/10 bg-[#FAFAFA] p-5 space-y-1.5">
                <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                  Payment Policy
                </h3>
                <p className="font-bold text-[#0E0E0E] text-base pt-1">
                  Prepaid Online Only (COD Not Available)
                </p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-[#3F3F46] leading-relaxed">
              <div>
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0E0E0E] mb-1.5">
                  Exchange Conditions
                </h3>
                <p>{exchange.conditions}</p>
              </div>
              <div>
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0E0E0E] mb-1.5">
                  How To Request An Exchange
                </h3>
                <p>{exchange.instructions}</p>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-[#F4F4F5] border border-black/10 p-4 text-xs text-[#27272A]">
                <ShieldAlert className="w-4 h-4 text-[#8B0E18] shrink-0 mt-0.5" />
                <p>{exchange.nonExchangeableNote}</p>
              </div>
            </div>
          </div>
        )}

        <div
          className={`redvein-richtext text-sm sm:text-[15px] text-[#27272A] leading-relaxed ${
            type === 'returns' ? 'border-t border-black/10 pt-6' : ''
          }`}
          dangerouslySetInnerHTML={{ __html: richHtml }}
        />
      </div>
    </div>
  );
}
