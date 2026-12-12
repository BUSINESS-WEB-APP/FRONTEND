import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import SocialLinks from './SocialLinks';
import { prefetchRouteForPath } from '../utils/prefetch';

export default function Footer() {
  const { settings, categories } = useStore();
  const contact = settings?.contactInfo || {};
  const policy = settings?.exchangePolicy || {};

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
      className="bg-[#171717] text-white border-t border-black mt-20"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand + Colorful Social Media */}
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <svg viewBox="0 0 40 40" className="w-8 h-8 shrink-0" aria-hidden="true">
              <rect width="40" height="40" fill="#F5F5F0" />
              <path
                d="M10 11h12c4.5 0 7 2.5 7 6.2 0 2.8-1.5 5-4.3 5.9L30 30h-5.6l-4.5-6h-4.4v6H10V11zm5.5 4.8v4h6.3c1.6 0 2.5-.8 2.5-2s-.9-2-2.5-2h-6.3z"
                fill="#171717"
              />
            </svg>
            <span className="font-display font-extrabold text-xl tracking-tight">
              {settings?.storeName || 'RAWFORM®'}
            </span>
          </div>
          <p className="text-xs text-white/70 leading-relaxed max-w-xs">
            {settings?.tagline || 'ENGINEERED STREETWEAR & UTILITY APPAREL.'} Heavyweight fabrics,
            architectural cuts, and small-batch drops built in India.
          </p>

          <div className="mt-5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#C6B69A] mb-2.5">
              Connect With Us
            </p>
            <SocialLinks />
          </div>
        </div>

        {/* Collections */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-[#C6B69A] mb-4">
            Collections
          </h4>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li>
              <Link to="/shop" className="hover:text-white transition-colors">
                Shop All
              </Link>
            </li>
            <li>
              <Link to="/new-arrivals" className="hover:text-white transition-colors">
                New Arrivals
              </Link>
            </li>
            <li>
              <Link to="/best-sellers" className="hover:text-white transition-colors">
                Best Sellers
              </Link>
            </li>
            {categories.slice(0, 5).map((c) => (
              <li key={c._id}>
                <Link to={`/category/${c.slug}`} className="hover:text-white transition-colors">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Customer Care & Policy */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-[#C6B69A] mb-4">
            Support &amp; Policy
          </h4>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li>
              <Link to="/track-order" className="hover:text-white transition-colors">
                Track Your Order
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-white transition-colors">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white transition-colors">
                Contact Us
              </Link>
            </li>
            <li>
              <Link to="/return-refund-policy" className="hover:text-white transition-colors">
                Return &amp; Exchange Policy
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms-conditions" className="hover:text-white transition-colors">
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>

          <div className="mt-5 p-3.5 border border-white/15 bg-white/5 text-[11px]">
            <p className="font-bold uppercase text-[#C6B69A]">
              {policy.headline || 'NO RETURNS – ONLY EXCHANGE'}
            </p>
            <p className="text-white/70 mt-1 leading-relaxed">
              {policy.shortNotice ||
                'All sales are final. Returns are not accepted. Exchanges are available subject to our exchange policy.'}
            </p>
          </div>
        </div>

        {/* Studio Contact (No Admin links) */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-[#C6B69A] mb-4">
            Studio &amp; Dispatch
          </h4>
          <div className="space-y-2 text-xs text-white/75 leading-relaxed">
            <p>{contact.address || 'Unit 14, Lower Parel Creative District, Mumbai 400013'}</p>
            <p>Email: {contact.email || 'support@rawform.in'}</p>
            <p>Phone: {contact.phone || '+91 98200 44120'}</p>
            <p>{contact.hours || 'Mon – Sat, 10:00 AM – 7:00 PM IST'}</p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4 sm:px-6 lg:px-8 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-white/55 text-center sm:text-left">
        <p>© {new Date().getFullYear()} {settings?.storeName || 'RAWFORM®'}. ALL RIGHTS RESERVED.</p>
        <p>PREPAID ONLINE PAYMENTS VIA RAZORPAY • CASH ON DELIVERY NOT AVAILABLE</p>
      </div>
    </footer>
  );
}
