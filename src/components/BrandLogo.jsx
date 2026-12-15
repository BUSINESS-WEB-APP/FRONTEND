import { resolveImageUrl } from '../api/client';

/**
 * Official REDVEIN Brand Logo & Wordmark.
 * Renders the crimson-framed arterial vein emblem paired with wide Syncopate typography
 * matching the official brand identity (#8B0E18 Crimson, #F5EDE3 Ivory, #0E0E0E Charcoal, #3A3A3A Stone).
 */
export const UPLOADED_LOGO_PATH = '';

export function BrandWordmark({
  name = 'REDVEIN',
  variant = 'dark',
  className = 'text-sm sm:text-base tracking-[0.2em]',
}) {
  const clean = String(name || 'REDVEIN').trim();
  const textColor = variant === 'light' ? 'text-[#F5EDE3]' : 'text-[#0E0E0E]';
  const veinAccent = variant === 'light' ? 'text-[#C81927]' : 'text-[#8B0E18]';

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
  const boxFill = isLight ? '#0E0E0E' : '#0E0E0E';
  const frameStroke = isLight ? '#A81320' : '#8B0E18';
  const mainVein = isLight ? '#D91E2E' : '#C81927';
  const subVein = '#8B0E18';

  return (
    <svg viewBox="0 0 40 40" className={`${className} shrink-0`} aria-hidden="true">
      <rect width="40" height="40" fill={boxFill} />
      <rect x="7" y="3" width="26" height="34" fill="none" stroke={frameStroke} strokeWidth="1.6" />
      <path
        d="M10 36 C14 28, 19 21, 22 14 C25 8, 28 5, 31 4"
        fill="none"
        stroke={mainVein}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M17 24 C15 19, 13 16, 10 13 M21 17 C25 15, 28 13, 31 9 M24 10 C23 7, 21 5, 19 4 M14 29 C18 28, 22 26, 25 23 M22 14 C19 11, 17 9, 15 7"
        fill="none"
        stroke={subVein}
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}
