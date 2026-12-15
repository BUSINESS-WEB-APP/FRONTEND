import { resolveImageUrl } from '../api/client';

/**
 * Official REDVEIN Brand Wordmark & Optional Logo Asset.
 * Displays wide Syncopate typography (RED + Crimson V + EIN) without fallback square icons.
 */
export const UPLOADED_LOGO_PATH = '';

export function BrandWordmark({
  name = 'REDVEIN',
  variant = 'dark',
  className = 'text-sm sm:text-base tracking-[0.2em]',
}) {
  const clean = String(name || 'REDVEIN').replace(/®/g, '').trim() || 'REDVEIN';
  const textColor = variant === 'light' ? 'text-[#F5EDE3]' : 'text-[#0E0E0E]';
  const veinAccent = variant === 'light' ? 'text-[#D91E2E]' : 'text-[#8B0E18]';

  if (clean.toUpperCase() === 'REDVEIN') {
    return (
      <span
        className={`font-brand font-bold uppercase leading-none whitespace-nowrap select-none ${textColor} ${className}`}
      >
        RED<span className={veinAccent}>V</span>EIN
      </span>
    );
  }

  return (
    <span
      className={`font-brand font-bold uppercase leading-none whitespace-nowrap select-none ${textColor} ${className}`}
    >
      {clean}
    </span>
  );
}

export default function BrandLogo({
  src = '',
  className = 'w-7 h-7',
  alt = 'REDVEIN',
}) {
  const activeSrc = src || UPLOADED_LOGO_PATH;
  if (!activeSrc) {
    return null;
  }

  return (
    <img
      src={resolveImageUrl(activeSrc)}
      alt={alt}
      className={`${className} object-contain shrink-0`}
    />
  );
}
