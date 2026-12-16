import { useEffect, useState } from 'react';
import { Mail, Phone, MapPin, Send, RefreshCw, ShieldAlert } from 'lucide-react';
import api, { resolveImageUrl, setPageSEO } from '../api/client';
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

  const rawAboutImg = settings?.homepageSections?.editorialImage || '';
  const aboutImg =
    rawAboutImg &&
    !rawAboutImg.includes('hero-unisex-4') &&
    !rawAboutImg.includes('hero-2') &&
    !rawAboutImg.includes('redvein-brothers-story') &&
    !rawAboutImg.includes('redvein-story-hoodie')
      ? resolveImageUrl(rawAboutImg)
      : '/redvein-story-wide.jpg';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="relative overflow-hidden border border-black/20 bg-[#0E0E0E] text-[#FAFAFA]">
        {/* Mobile visual on top, Desktop full-height right-aligned seamless background */}
        <div className="relative lg:absolute lg:inset-y-0 lg:right-0 w-full lg:w-[68%] aspect-[16/9] lg:aspect-auto lg:h-full overflow-hidden bg-[#0E0E0E]">
          <img
            src={aboutImg}
            alt="REDVEIN Streetwear — Our Story"
            className="w-full h-full object-contain object-center lg:object-right"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#0E0E0E] via-[#0E0E0E]/60 via-40% to-transparent pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="lg:hidden absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0E0E0E] to-transparent pointer-events-none"
          />
        </div>

        {/* Left Copy over dark background */}
        <div className="relative z-10 max-w-2xl p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#E04B56] font-bold mb-1.5">
            THE BRAND
          </span>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold uppercase leading-none text-white">
            About {settings?.storeName || 'REDVEIN'}
          </h1>
          <div
            className="mt-5 redvein-richtext redvein-richtext-dark text-sm text-white/85"
            dangerouslySetInnerHTML={{ __html: aboutHtml }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
          <div key={item.stat} className="bg-[#0E0E0E] text-white p-8 border border-black/20">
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-black/15 pb-5 mb-8">
        <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">CUSTOMER SUPPORT</p>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase mt-1">Contact Us</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-[#0E0E0E] text-white p-7 space-y-5 font-mono text-xs flex flex-col justify-between">
          <div className="space-y-5">
            <h2 className="font-display text-xl font-bold uppercase">Studio Desk</h2>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-white/80 shrink-0 mt-0.5" />
              <span>{contact.address || 'Pudukkottai, Tamil Nadu, India'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-white/80 shrink-0" />
              <span>{contact.email || 'redvein.co@gmail.com'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-white/80 shrink-0" />
              <span>{contact.phone || '+91 9677493165'}</span>
            </div>
          </div>

          <div className="pt-5 border-t border-white/15">
            <p className="text-[10px] uppercase tracking-widest text-white/55 mb-3">
              Follow Our Channels
            </p>
            <SocialLinks size="lg" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white rounded-2xl border border-black/15 p-7 space-y-4 text-xs font-mono">
          <h2 className="font-display text-xl font-extrabold uppercase">Send an Enquiry</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="YOUR NAME *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl bg-white border border-black/20 px-3.5 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="EMAIL ADDRESS *"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl bg-white border border-black/20 px-3.5 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              placeholder="PHONE NUMBER"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-xl bg-white border border-black/20 px-3.5 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
            />
            <input
              required
              placeholder="SUBJECT *"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="rounded-xl bg-white border border-black/20 px-3.5 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
            />
          </div>
          <textarea
            rows={5}
            required
            placeholder="HOW CAN WE HELP? *"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full rounded-xl bg-white border border-black/20 px-3.5 py-2.5 focus:border-[#0E0E0E] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="rounded-full bg-[#0E0E0E] text-white px-7 py-2.5 text-[11px] font-mono font-semibold uppercase tracking-widest inline-flex items-center gap-2 hover:bg-[#3A3A3A] transition-colors cursor-pointer"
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

  const richHtml = normalizeToHtml(config.content);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white border border-black/20 p-6 sm:p-12 space-y-8">
        <div className="border-b border-black/15 pb-5">
          <p className="text-[11px] font-mono uppercase tracking-widest text-black/50">
            REDVEIN STORE POLICY
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase mt-1">
            {config.title}
          </h1>
        </div>

        {type === 'returns' && (
          <div className="space-y-6">
            <div className="bg-[#0E0E0E] text-white p-6 space-y-2">
              <div className="flex items-center gap-2.5">
                <RefreshCw className="w-5 h-5" />
                <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase">
                  {exchange.headline || '7-DAY SIZE EXCHANGE POLICY'}
                </h2>
              </div>
              <p className="text-sm text-white/85 leading-relaxed">
                {exchange.shortNotice ||
                  'We do not accept returns, but you can easily exchange your size within 7 days of delivery.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="border border-black/15 bg-[#FAFAFA] p-5 space-y-1.5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
                  Exchange Eligibility Window
                </h3>
                <p className="font-display text-2xl font-extrabold">
                  {exchange.eligibilityWindowDays || 7} Days from Delivery
                </p>
              </div>
              <div className="border border-black/15 bg-[#FAFAFA] p-5 space-y-1.5">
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
              <div className="flex items-start gap-2.5 bg-[#EFEFF1] border border-black/15 p-4 text-xs">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <p>{exchange.nonExchangeableNote}</p>
              </div>
            </div>
          </div>
        )}

        <div
          className="redvein-richtext text-sm text-black/80 border-t border-black/10 pt-6"
          dangerouslySetInnerHTML={{ __html: richHtml }}
        />
      </div>
    </div>
  );
}
