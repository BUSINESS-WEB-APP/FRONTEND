import { useEffect, useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, RefreshCw, ShieldAlert } from 'lucide-react';
import api, { resolveImageUrl, setPageSEO } from '../api/client';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import SocialLinks from '../components/SocialLinks';
import { normalizeToHtml } from '../utils/richText';

export function AboutPage() {
  const { settings } = useStore();
  useEffect(() => {
    setPageSEO('About Us | RAWFORM®', 'The story and fabric philosophy behind RAWFORM streetwear.', {
      canonicalPath: '/about',
    });
  }, []);

  const aboutHtml = normalizeToHtml(settings?.pages?.aboutContent);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-2 border border-black/15 bg-white">
        <div className="p-8 sm:p-14 flex flex-col justify-center">
          <span className="text-[11px] font-mono uppercase tracking-widest text-black/50 mb-2">
            THE BRAND
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase leading-none">
            About {settings?.storeName || 'RAWFORM®'}
          </h1>
          <div
            className="mt-6 rawform-richtext text-sm text-black/80"
            dangerouslySetInnerHTML={{ __html: aboutHtml }}
          />
        </div>
        <div className="aspect-[4/3] lg:aspect-auto bg-neutral-200">
          <img
            src={resolveImageUrl(settings?.homepageSections?.editorialImage || '/uploads/catalog/hero-1.jpg')}
            alt="RAWFORM Studio"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            stat: '01 — FORM & FUNCTION',
            label: 'DESIGNED WITH INTENTION. WORN WITHOUT LIMITS.',
          },
          {
            stat: '02 — THE ART OF LESS',
            label: 'FEWER PIECES. STRONGER IDENTITY.',
          },
          {
            stat: '03 — MADE TO BE DIFFERENT',
            label: 'BEYOND TRENDS. BEYOND EXPECTATIONS.',
          },
        ].map((item) => (
          <div key={item.stat} className="bg-[#111111] text-white p-8 border border-black/20">
            <p className="font-display text-xl lg:text-2xl font-extrabold tracking-tight">
              {item.stat}
            </p>
            <p className="text-xs font-mono text-white/75 mt-2 uppercase leading-relaxed">
              {item.label}
            </p>
          </div>
        ))}
      </div>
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
    setPageSEO('Contact Us | RAWFORM®', 'Reach out to RAWFORM customer care and studio.', {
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-black/15 pb-5 mb-8">
        <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">CUSTOMER SUPPORT</p>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase mt-1">Contact Us</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-[#111111] text-white p-7 space-y-5 font-mono text-xs flex flex-col justify-between">
          <div className="space-y-5">
            <h2 className="font-display text-xl font-bold uppercase">Studio Desk</h2>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-white/80 shrink-0 mt-0.5" />
              <span>{contact.address || 'Unit 14, Lower Parel Creative District, Mumbai 400013'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-white/80 shrink-0" />
              <span>{contact.email || 'support@rawform.in'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-white/80 shrink-0" />
              <span>{contact.phone || '+91 98200 44120'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-white/80 shrink-0" />
              <span>{contact.hours || 'Mon – Sat, 10:00 AM – 7:00 PM IST'}</span>
            </div>
          </div>

          <div className="pt-5 border-t border-white/15">
            <p className="text-[10px] uppercase tracking-widest text-white/55 mb-3">
              Follow Our Channels
            </p>
            <SocialLinks size="lg" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-black/20 p-7 space-y-4 text-xs font-mono">
          <h2 className="font-display text-xl font-extrabold uppercase">Send an Enquiry</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="YOUR NAME *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="border border-black/30 px-3 py-2.5 focus:border-black focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="EMAIL ADDRESS *"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="border border-black/30 px-3 py-2.5 focus:border-black focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              placeholder="PHONE NUMBER"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="border border-black/30 px-3 py-2.5 focus:border-black focus:outline-none"
            />
            <input
              required
              placeholder="SUBJECT *"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="border border-black/30 px-3 py-2.5 focus:border-black focus:outline-none"
            />
          </div>
          <textarea
            rows={5}
            required
            placeholder="HOW CAN WE HELP? *"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full border border-black/30 px-3 py-2.5 focus:border-black focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="bg-[#111111] text-white px-7 py-3.5 font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-black/85"
          >
            <Send className="w-4 h-4" /> {sending ? 'Sending...' : 'Submit Enquiry'}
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
    setPageSEO(`${config.title} | RAWFORM®`);
  }, [config.title]);

  const richHtml = normalizeToHtml(config.content);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white border border-black/20 p-6 sm:p-12 space-y-8">
        <div className="border-b border-black/15 pb-5">
          <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">
            RAWFORM® STORE POLICY
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase mt-1">
            {config.title}
          </h1>
        </div>

        {type === 'returns' && (
          <div className="space-y-6">
            <div className="bg-[#111111] text-white p-6 space-y-2">
              <div className="flex items-center gap-2.5">
                <RefreshCw className="w-5 h-5" />
                <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase">
                  {exchange.headline || 'NO RETURNS – ONLY EXCHANGE'}
                </h2>
              </div>
              <p className="text-sm text-white/85 leading-relaxed">
                {exchange.shortNotice ||
                  'All sales are final. Returns are not accepted. Exchanges are available subject to our exchange policy.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="border border-black/15 bg-[#FAF9F6] p-5 space-y-1.5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
                  Exchange Eligibility Window
                </h3>
                <p className="font-display text-2xl font-extrabold">
                  {exchange.eligibilityWindowDays || 7} Days from Delivery
                </p>
              </div>
              <div className="border border-black/15 bg-[#FAF9F6] p-5 space-y-1.5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
                  Payment Policy
                </h3>
                <p className="font-semibold">Prepaid Online Only (COD Not Available)</p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-black/80 leading-relaxed">
              <div>
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-black mb-1.5">
                  Exchange Conditions
                </h3>
                <p>{exchange.conditions}</p>
              </div>
              <div>
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-black mb-1.5">
                  How To Request An Exchange
                </h3>
                <p>{exchange.instructions}</p>
              </div>
              <div className="flex items-start gap-2.5 bg-[#EFECE6] border border-black/15 p-4 text-xs">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <p>{exchange.nonExchangeableNote}</p>
              </div>
            </div>
          </div>
        )}

        <div
          className="rawform-richtext text-sm text-black/80 border-t border-black/10 pt-6"
          dangerouslySetInnerHTML={{ __html: richHtml }}
        />
      </div>
    </div>
  );
}
