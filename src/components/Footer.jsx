import { Link } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import SocialLinks from './SocialLinks';
import BrandLogo, { BrandWordmark, renderBrandText } from './BrandLogo';
import { prefetchRouteForPath } from '../utils/prefetch';

export default function Footer() {
  const { settings } = useStore();
  const contact = settings?.contactInfo || {};
  const brandName = settings?.storeName || 'REDVEIN';
  const email = contact.email || 'redvein.co@gmail.com';
  const phone = contact.phone || '+91 9677493165';
  const address = contact.address || 'Pudukkottai, Tamil Nadu, India';

  const handleFooterClick = (e) => {
    const anchor = e.target.closest('a[href]');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    if (href.startsWith('/') && href === `${window.location.pathname}${window.location.search}`) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  };

  const handleFooterPrefetch = (e) => {
    const anchor = e.target.closest('a[href]');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    if (href.startsWith('/')) {
      prefetchRouteForPath(href);
    }
  };

  return (
    <footer
      onClick={handleFooterClick}
      onMouseOver={handleFooterPrefetch}
      onFocus={handleFooterPrefetch}
      className="bg-[#0E0E0E] text-white border-t-2 border-[#8B0E18] mt-20"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.9fr_1.05fr_1.1fr] gap-x-10 gap-y-10">
        {/* Brand Description & Direct Contact */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <BrandLogo src={settings?.logoUrl} variant="light" className="w-8 h-8" alt={brandName} />
            <BrandWordmark
              name={brandName}
              variant="light"
              className="text-sm sm:text-base tracking-[0.24em]"
            />
          </div>
          <p className="text-xs text-white/65 leading-relaxed max-w-xs">
            {renderBrandText(
              settings?.tagline || 'Everyday streetwear for men & women.',
              { variant: 'light', className: 'text-[0.95em] tracking-[0.1em]' }
            )}{' '}
            Heavyweight fabrics, clean fits, and fresh drops made in India.
          </p>

          <ul className="space-y-2.5 text-xs text-white/75 pt-1">
            <li>
              <a
                href={`tel:${phone.replace(/\s+/g, '')}`}
                className="group inline-flex items-center gap-2.5 hover:text-[#E04B56] transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0 group-hover:border-[#E04B56]/40 transition-colors">
                  <Phone className="w-3.5 h-3.5 text-white/70 group-hover:text-[#E04B56] transition-colors" strokeWidth={1.75} />
                </span>
                <span>{phone}</span>
              </a>
            </li>
            <li>
              <a
                href={`mailto:${email}`}
                className="group inline-flex items-center gap-2.5 hover:text-[#E04B56] transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0 group-hover:border-[#E04B56]/40 transition-colors">
                  <Mail className="w-3.5 h-3.5 text-white/70 group-hover:text-[#E04B56] transition-colors" strokeWidth={1.75} />
                </span>
                <span>{email}</span>
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                <MapPin className="w-3.5 h-3.5 text-white/70" strokeWidth={1.75} />
              </span>
              <span className="leading-snug">{address}</span>
            </li>
          </ul>
        </div>

        {/* Our Company */}
        <div>
          <h4 className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-[#E04B56] pb-3 border-b border-white/10 mb-4">
            Our Company
          </h4>
          <ul className="space-y-2.5 text-sm text-white/70">
            <li>
              <Link to="/" className="hover:text-[#E04B56] transition-colors">
                Home
              </Link>
            </li>
            <li>
              <Link to="/shop" className="hover:text-[#E04B56] transition-colors">
                All Products
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-[#E04B56] transition-colors">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-[#E04B56] transition-colors">
                Contact Us
              </Link>
            </li>
          </ul>
        </div>

        {/* Customer Service */}
        <div>
          <h4 className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-[#E04B56] pb-3 border-b border-white/10 mb-4">
            Customer Service
          </h4>
          <ul className="space-y-2.5 text-sm text-white/70">
            <li>
              <Link to="/track-order" className="hover:text-[#E04B56] transition-colors">
                Track Your Order
              </Link>
            </li>
            <li>
              <Link to="/return-refund-policy" className="hover:text-[#E04B56] transition-colors">
                Return &amp; Exchange Policy
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" className="hover:text-[#E04B56] transition-colors">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms-conditions" className="hover:text-[#E04B56] transition-colors">
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>

        {/* Connect / Updates */}
        <div className="space-y-4">
          <h4 className="font-brand text-xs font-bold uppercase tracking-[0.1em] text-[#E04B56] pb-3 border-b border-white/10">
            Connect With{' '}
            <BrandWordmark
              name={brandName}
              variant="light"
              className="text-xs tracking-[0.1em]"
            />
          </h4>
          <p className="text-xs text-white/65 leading-relaxed">
            Stay in the loop with{' '}
            <BrandWordmark
              name={brandName}
              variant="light"
              className="text-[0.95em] tracking-[0.1em]"
            />
            . Get the latest drops, exclusive updates, and new arrivals.
          </p>
          <Link
            to="/account?mode=register"
            className="group inline-flex items-center gap-2 rounded-full bg-white text-[#0E0E0E] border border-white px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] hover:bg-[#8B0E18] hover:border-[#8B0E18] hover:text-white transition-all"
          >
            <span>Join Now</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <div className="pt-2">
            <SocialLinks />
          </div>
        </div>
      </div>

      {/* Bottom Legal & Payment Bar */}
      <div className="border-t border-white/10 bg-black/25">
        <div className="py-5 px-4 sm:px-6 lg:px-8 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-white/55 text-center sm:text-left">
          <p>
            © {new Date().getFullYear()}{' '}
            <BrandWordmark
              name={brandName}
              variant="light"
              className="text-[10px] tracking-[0.14em]"
            />
            . All Rights Reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {['UPI', 'Cards', 'Netbanking', 'Razorpay'].map((method) => (
              <span
                key={method}
                className="rounded border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium tracking-wider text-white/75 uppercase"
              >
                {method}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
