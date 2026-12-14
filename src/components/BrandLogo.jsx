import { resolveImageUrl } from '../api/client';

/**
 * Centralized brand logo slot for REDVEIN.
 * Preserves existing placement & proportions across storefront and admin panel.
 * Once the final logo asset is uploaded (e.g. via public/uploads/brand/redvein-logo.png
 * or SiteSettings.logoUrl), update UPLOADED_LOGO_PATH or pass src to switch site-wide.
 */
export const UPLOADED_LOGO_PATH = '';

export default function BrandLogo({
  src = '',
  variant = 'dark',
  className = 'w-7 h-7',
  alt = 'REDVEIN',
}) {
  const activeSrc = src || UPLOADED_LOGO_PATH;
  if (activeSrc) {
    return (
      <img
        src={resolveImageUrl(activeSrc)}
        alt={alt}
        className={`${className} object-contain shrink-0`}
      />
    );
  }

  const isLight = variant === 'light';
  const bg = isLight ? '#F5F5F0' : '#171717';
  const fg = isLight ? '#171717' : '#F5F5F0';

  return (
    <svg viewBox="0 0 40 40" className={`${className} shrink-0`} aria-hidden="true">
      <rect width="40" height="40" fill={bg} />
      <path
        d="M10 11h12c4.5 0 7 2.5 7 6.2 0 2.8-1.5 5-4.3 5.9L30 30h-5.6l-4.5-6h-4.4v6H10V11zm5.5 4.8v4h6.3c1.6 0 2.5-.8 2.5-2s-.9-2-2.5-2h-6.3z"
        fill={fg}
      />
    </svg>
  );
}
