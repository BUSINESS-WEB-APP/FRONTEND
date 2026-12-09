import { useStore } from '../context/StoreContext';

export default function SocialLinks({ size = 'md', showLabels = false }) {
  const { settings } = useStore();
  const contact = settings?.contactInfo || {};

  const items = [
    {
      name: 'Instagram',
      url: contact.instagram || 'https://instagram.com',
      style: {
        background:
          'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)',
      },
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-white stroke-[2]" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      ),
    },
    {
      name: 'Facebook',
      url: contact.facebook || 'https://facebook.com',
      style: { backgroundColor: '#1877F2' },
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
        </svg>
      ),
    },
    {
      name: 'YouTube',
      url: contact.youtube || 'https://youtube.com',
      style: { backgroundColor: '#FF0000' },
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      ),
    },
    {
      name: 'WhatsApp',
      url: contact.whatsapp || 'https://wa.me/919820044120',
      style: { backgroundColor: '#25D366' },
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
          <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .11 5.36.11 11.95c0 2.11.55 4.17 1.6 5.98L0 24l6.22-1.63a11.9 11.9 0 0 0 5.84 1.49h.01c6.58 0 11.95-5.36 11.95-11.95 0-3.19-1.24-6.19-3.5-8.43zM12.07 21.84h-.01a9.89 9.89 0 0 1-5.04-1.38l-.36-.22-3.69.97.99-3.6-.24-.37a9.87 9.87 0 0 1-1.51-5.29c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.89-9.93 9.89zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z" />
        </svg>
      ),
    },
  ].filter((item) => item.url && item.url.trim() !== '');

  const btnSize = size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';

  return (
    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
      {items.map((item) => (
        <a
          key={item.name}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Connect with RAWFORM on ${item.name}`}
          className={`group inline-flex items-center justify-center gap-2 rounded-full text-white shadow-sm ring-1 ring-white/15 hover:-translate-y-1 hover:scale-105 hover:shadow-lg transition-all duration-300 ${
            showLabels ? 'px-4 py-2 text-xs font-medium' : btnSize
          }`}
          style={item.style}
        >
          <span className="transition-transform duration-300 group-hover:scale-110">{item.icon}</span>
          {showLabels && <span>{item.name}</span>}
        </a>
      ))}
    </div>
  );
}
