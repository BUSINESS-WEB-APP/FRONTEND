import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_ORIGIN = rawApiUrl.replace(/\/api$/i, '');
export const API_BASE_URL = API_ORIGIN ? `${API_ORIGIN}/api` : '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rawform_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const formatINR = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
};

export const resolveImageUrl = (url) => {
  if (!url) {
    return `${API_ORIGIN}/uploads/catalog/tee-black.jpg`;
  }
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }
  const normalized = url.startsWith('/') ? url : `/${url}`;
  if (API_ORIGIN && normalized.startsWith('/uploads/')) {
    return `${API_ORIGIN}${normalized}`;
  }
  return normalized;
};

const upsertMeta = (attr, key, content) => {
  if (!content) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

export const setPageSEO = (
  title,
  description,
  { canonicalPath, image, type = 'website', noIndex = false } = {}
) => {
  if (title) document.title = title;
  if (description) upsertMeta('name', 'description', description);

  upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

  const origin = window.location.origin;
  const cleanPath = canonicalPath ?? window.location.pathname;
  const canonicalUrl = `${origin}${cleanPath}`;

  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', canonicalUrl);

  upsertMeta('property', 'og:title', title || document.title);
  if (description) upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:type', type);
  if (image) {
    const resolved = resolveImageUrl(image);
    const absImg =
      resolved.startsWith('http://') || resolved.startsWith('https://')
        ? resolved
        : `${origin}${resolved}`;
    upsertMeta('property', 'og:image', absImg);
  }

  upsertMeta('name', 'twitter:title', title || document.title);
  if (description) upsertMeta('name', 'twitter:description', description);
};

export const setStructuredData = (id, schemaObj) => {
  const scriptId = `jsonld-${id}`;
  let script = document.getElementById(scriptId);
  if (!schemaObj) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schemaObj);
};

export default api;
