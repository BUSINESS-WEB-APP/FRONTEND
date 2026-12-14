import { useState } from 'react';
import { X, Monitor, Tablet, Smartphone, ExternalLink, RefreshCw, Eye } from 'lucide-react';

const STOREFRONT_ROUTES = [
  { path: '/', label: 'Home' },
  { path: '/shop', label: 'Shop All' },
  { path: '/new-arrivals', label: 'New Arrivals' },
  { path: '/best-sellers', label: 'Best Sellers' },
  { path: '/about', label: 'About Us' },
  { path: '/contact', label: 'Contact Us' },
  { path: '/return-refund-policy', label: 'Return & Exchange Policy' },
  { path: '/privacy-policy', label: 'Privacy Policy' },
  { path: '/terms-conditions', label: 'Terms & Conditions' },
];

const VIEWPORT_WIDTHS = {
  desktop: 'w-full',
  tablet: 'w-[768px] max-w-full',
  mobile: 'w-[390px] max-w-full',
};

/**
 * Reusable browser-framed storefront preview modal.
 * Supports either live iframe browsing (`iframePath`) or instant draft JSX preview (`children`).
 */
export default function WebsitePreviewModal({
  open,
  onClose,
  title = 'Website Preview',
  subtitle = 'Customer-facing storefront view',
  urlPath = '/',
  iframePath = null,
  showViewportSwitch = true,
  children,
}) {
  const [viewport, setViewport] = useState('desktop');
  const [currentRoute, setCurrentRoute] = useState(iframePath || urlPath || '/');
  const [reloadKey, setReloadKey] = useState(0);

  if (!open) return null;

  const isIframe = Boolean(iframePath);
  const displayPath = isIframe ? currentRoute : urlPath;

  return (
    <div className="fixed inset-0 z-[95] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white border border-black/15 rounded-xl w-full max-w-6xl h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-4 sm:px-5 py-3 bg-[#171717] text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
              <Eye className="w-4 h-4 text-[#C6B69A]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                {title}
              </h3>
              <p className="text-[11px] text-white/65 truncate">{subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isIframe && (
              <select
                aria-label="Preview storefront route"
                value={currentRoute}
                onChange={(e) => setCurrentRoute(e.target.value)}
                className="h-8 rounded-md bg-white/10 border border-white/20 text-white text-xs px-2.5 focus:outline-none cursor-pointer"
              >
                {STOREFRONT_ROUTES.map((r) => (
                  <option key={r.path} value={r.path} className="text-[#171717] bg-white">
                    {r.label} ({r.path})
                  </option>
                ))}
              </select>
            )}

            {showViewportSwitch && (
              <div className="hidden sm:inline-flex items-center bg-white/10 rounded-lg p-0.5 border border-white/15">
                {[
                  { id: 'desktop', icon: Monitor, label: 'Desktop' },
                  { id: 'tablet', icon: Tablet, label: 'Tablet' },
                  { id: 'mobile', icon: Smartphone, label: 'Mobile' },
                ].map((vp) => {
                  const Icon = vp.icon;
                  return (
                    <button
                      key={vp.id}
                      type="button"
                      onClick={() => setViewport(vp.id)}
                      title={`${vp.label} preview`}
                      className={`px-2 py-1 rounded-md text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        viewport === vp.id
                          ? 'bg-white text-[#171717] font-semibold'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">{vp.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {isIframe && (
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                title="Refresh preview"
                className="h-8 px-2.5 rounded-md bg-white/10 border border-white/15 text-white hover:bg-white/20 inline-flex items-center gap-1 text-xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}

            <a
              href={displayPath}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-3 rounded-md bg-[#C6B69A] text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white transition-colors"
            >
              <span>Open Live</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="h-8 w-8 rounded-md flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mini Browser Address Bar */}
        <div className="bg-neutral-100 border-b border-black/10 px-4 py-2 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
            <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
            <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
          </div>
          <div className="bg-white border border-black/10 rounded-md px-3 py-1 text-[11px] text-neutral-600 font-medium truncate max-w-md">
            redvein.in{displayPath}
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            {viewport}
          </span>
        </div>

        {/* Preview Stage */}
        <div className="flex-1 bg-[#E5E5E0] overflow-auto flex justify-center p-2 sm:p-5">
          <div
            className={`${VIEWPORT_WIDTHS[viewport]} transition-all duration-200 ${
              isIframe ? 'h-full bg-white shadow-xl border border-black/15' : 'h-fit min-h-full bg-[#F5F5F0] shadow-xl border border-black/15'
            }`}
          >
            {isIframe ? (
              <iframe
                key={`${currentRoute}-${reloadKey}`}
                title="REDVEIN Live Storefront Preview"
                src={currentRoute}
                className="w-full h-full border-0 bg-white"
              />
            ) : (
              children
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
