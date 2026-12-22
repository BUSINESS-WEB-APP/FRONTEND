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
  const textColor = variant === 'light' ? 'text-[#FAFAFA]' : 'text-[#0E0E0E]';
  const veinAccent = 'text-[#8B0E18]';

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

/**
 * Renders plain text with any standalone "REDVEIN" styled in the official
 * Syncopate brand wordmark font with the crimson V (#8B0E18).
 * Skips occurrences inside emails, domains, or paths (e.g. redvein.co@gmail.com).
 */
export function renderBrandText(text, { variant, className = 'tracking-[0.08em]' } = {}) {
  const input = String(text ?? '');
  if (!input || !/redvein/i.test(input)) return input;

  const textColor =
    variant === 'light'
      ? 'text-[#FAFAFA]'
      : variant === 'dark'
      ? 'text-[#0E0E0E]'
      : '';

  const parts = input.split(/(?<![@.\w/-])(REDVEIN)(?!\.\w|[@\w/-])/gi);
  if (parts.length === 1) return input;

  return parts.map((part, idx) => {
    if (part.toUpperCase() === 'REDVEIN') {
      return (
        <span
          key={idx}
          className={`font-brand font-bold uppercase whitespace-nowrap not-italic ${textColor} ${className}`}
        >
          RED<span className="text-[#8B0E18]">V</span>EIN
        </span>
      );
    }
    return part;
  });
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
