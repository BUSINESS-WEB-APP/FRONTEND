import { validateExternalUrl } from '../api/client';
import { useStore } from '../context/StoreContext';

const safeSocialUrl = (raw, fallback = '') => {
  const res = validateExternalUrl(raw);
  if (res.valid && res.url) return res.url;
  return fallback;
};

export default function SocialLinks({ size = 'md', showLabels = false, variant = 'light' }) {
  const { settings } = useStore();
  const contact = settings?.contactInfo || {};
  const iconClass = size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  const items = [
    {
      name: 'Facebook',
      url: safeSocialUrl(contact.facebook, 'https://facebook.com'),
      icon: (
        <svg viewBox="0 0 24 24" className={`${iconClass} fill-current`} aria-hidden="true">
          <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.991 3.657 9.128 8.438 9.879v-6.988h-2.54V12.02h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562v1.875h2.773l-.443 2.888h-2.33v6.988C18.343 21.145 22 17.008 22 12.017 22 6.484 17.523 2 12 2z" />
        </svg>
      ),
    },
    {
      name: 'Instagram',
      url: safeSocialUrl(contact.instagram, 'https://instagram.com'),
      icon: (
        <svg
          viewBox="0 0 24 24"
          className={`${iconClass} fill-none stroke-current stroke-[1.9]`}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" ry="5.5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
    {
      name: 'YouTube',
      url: safeSocialUrl(contact.youtube, 'https://youtube.com'),
      icon: (
        <svg viewBox="0 0 24 24" className={`${iconClass} fill-current`} aria-hidden="true">
          <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19.1c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.43zM9.75 15.02V8.48l5.75 3.27-5.75 3.27z" />
        </svg>
      ),
    },
    {
      name: 'WhatsApp',
      url: safeSocialUrl(contact.whatsapp, ''),
      icon: (
        <svg viewBox="0 0 24 24" className={`${iconClass} fill-current`} aria-hidden="true">
          <path d="M12.04 2C6.51 2 2.02 6.48 2.02 12c0 1.77.46 3.5 1.34 5.02L2 22l5.12-1.34A9.96 9.96 0 0 0 12.04 22c5.52 0 10.01-4.48 10.01-10S17.56 2 12.04 2zm5.82 14.12c-.24.69-1.42 1.32-1.96 1.4-.51.07-1.15.1-1.86-.12-.43-.14-.98-.32-1.69-.63-2.98-1.28-4.92-4.27-5.07-4.47-.15-.2-1.21-1.6-1.21-3.06 0-1.46.76-2.18 1.03-2.47.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.25.6.84 2.05.91 2.2.08.15.13.33.03.53-.1.2-.15.32-.3.5-.15.17-.32.39-.45.52-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.02 1.12.99 2.07 1.3 2.37 1.45.3.15.47.12.65-.08.18-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.08.12.08.71-.16 1.4z" />
        </svg>
      ),
    },
  ].filter((item) => item.url && item.url.trim() !== '');

  return (
    <div className="flex flex-wrap items-center gap-5 sm:gap-6">
      {items.map((item) => (
        <a
          key={item.name}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Connect with REDVEIN on ${item.name}`}
          title={item.name}
          className={`group inline-flex items-center justify-center gap-2 transition-all duration-200 hover:scale-110 ${
            variant === 'dark'
              ? 'text-[#111111]/80 hover:text-[#111111]'
              : 'text-white/85 hover:text-white'
          } ${
            showLabels ? 'text-xs font-medium' : 'p-1'
          }`}
        >
          {item.icon}
          {showLabels && <span>{item.name}</span>}
        </a>
      ))}
    </div>
  );
}
