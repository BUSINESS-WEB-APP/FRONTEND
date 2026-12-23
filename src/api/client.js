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

export const CUSTOMER_TOKEN_KEY = 'redvein_token';
export const ADMIN_TOKEN_KEY = 'redvein_admin_token';

export function isAdminContext(url = '') {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
    return true;
  }
  return String(url || '').startsWith('/admin') || String(url || '').startsWith('/auth/admin-login');
}

api.interceptors.request.use((config) => {
  const tokenKey = isAdminContext(config.url) ? ADMIN_TOKEN_KEY : CUSTOMER_TOKEN_KEY;
  const token = localStorage.getItem(tokenKey);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const MAX_CLIENT_CACHE = 120;
const responseCache = new Map();
const inflightRequests = new Map();

export function getCachedSnapshot(url) {
  const entry = responseCache.get(url);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(url);
    return null;
  }
  return entry.data;
}

export async function cachedGet(url, { ttlMs = 45000, force = false } = {}) {
  if (!force) {
    const cached = getCachedSnapshot(url);
    if (cached) return cached;

    const inflight = inflightRequests.get(url);
    if (inflight) return inflight;
  }

  const sep = url.includes('?') ? '&' : '?';
  const requestUrl = force ? `${url}${sep}_=${Date.now()}` : url;

  const reqPromise = api
    .get(requestUrl)
    .then((res) => {
      if (responseCache.size >= MAX_CLIENT_CACHE && !responseCache.has(url)) {
        const oldest = responseCache.keys().next().value;
        if (oldest !== undefined) responseCache.delete(oldest);
      }
      responseCache.set(url, { data: res.data, expiresAt: Date.now() + ttlMs });
      return res.data;
    })
    .finally(() => {
      inflightRequests.delete(url);
    });

  inflightRequests.set(url, reqPromise);
  return reqPromise;
}

export function invalidateApiCache(prefix = '') {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.startsWith(prefix)) {
      responseCache.delete(key);
    }
  }
}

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
  const resolved = image ? resolveImageUrl(image) : '/redvein-share-logo.jpg';
  const absImg =
    resolved.startsWith('http://') || resolved.startsWith('https://')
      ? resolved
      : `${origin}${resolved}`;
  upsertMeta('property', 'og:image', absImg);

  upsertMeta('name', 'twitter:title', title || document.title);
  if (description) upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', absImg);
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

export const validateExternalUrl = (raw) => {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { valid: true, url: '' };
  if (/\s/.test(trimmed)) return { valid: false, url: trimmed };
  if ((trimmed.match(/https?:\/\//gi) || []).length > 1) {
    return { valid: false, url: trimmed };
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) {
      return { valid: false, url: trimmed };
    }
    return { valid: true, url: candidate };
  } catch {
    return { valid: false, url: trimmed };
  }
};

export default api;
