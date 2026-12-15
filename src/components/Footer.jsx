import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import SocialLinks from './SocialLinks';
import BrandLogo, { BrandWordmark } from './BrandLogo';
import { prefetchRouteForPath } from '../utils/prefetch';

export default function Footer() {
  const { settings, categories } = useStore();
  const contact = settings?.contactInfo || {};
  const policy = settings?.exchangePolicy || {};
  const brandName = settings?.storeName || 'REDVEIN';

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
      className="bg-[#0E0E0E] text-white border-t border-black mt-20"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand + Social Media */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <BrandLogo src={settings?.logoUrl} variant="light" className="w-8 h-8" alt={brandName} />
            <BrandWordmark
              name={brandName}
              variant="light"
              className="text-sm sm:text-base tracking-[0.24em]"
            />
          </div>
          <p className="text-xs text-white/70 leading-relaxed max-w-xs">
            {settings?.tagline || 'ENGINEERED STREETWEAR & UTILITY APPAREL.'} Heavyweight fabrics,
            architectural cuts, and small-batch drops built in India.
          </p>

          <div className="mt-5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#E04B56] mb-2.5">
              Connect With Us
            </p>
            <SocialLinks />
          </div>
        </div>

        {/* Collections */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-[#E04B56] mb-4">
            Collections
          </h4>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li>
              <Link to="/men" className="hover:text-white transition-colors">
                Men
              </Link>
            </li>
            <li>
              <Link to="/women" className="hover:text-white transition-colors">
                Women
              </Link>
            </li>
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
            {categories.slice(0, 4).map((c) => (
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
          <h4 className="text-xs font-semibold uppercase tracking-widest text-[#E04B56] mb-4">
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
            <p className="font-bold uppercase text-[#E04B56]">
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
          <h4 className="text-xs font-semibold uppercase tracking-widest text-[#E04B56] mb-4">
            Studio &amp; Dispatch
          </h4>
          <div className="space-y-2 text-xs text-white/75 leading-relaxed">
            <p>{contact.address || 'Unit 14, Lower Parel Creative District, Mumbai 400013'}</p>
            <p>Email: {contact.email || 'support@redvein.in'}</p>
            <p>Phone: {contact.phone || '+91 98200 44120'}</p>
            <p>{contact.hours || 'Mon – Sat, 10:00 AM – 7:00 PM IST'}</p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4 sm:px-6 lg:px-8 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-white/55 text-center sm:text-left">
        <p>© {new Date().getFullYear()} {brandName}. ALL RIGHTS RESERVED.</p>
        <p>PREPAID ONLINE PAYMENTS VIA RAZORPAY • CASH ON DELIVERY NOT AVAILABLE</p>
      </div>
    </footer>
  );
}
