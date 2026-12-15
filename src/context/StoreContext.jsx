import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { cachedGet, getCachedSnapshot, invalidateApiCache } from '../api/client';
import { prefetchCoreRoutes } from '../utils/prefetch';

const StoreContext = createContext(null);
const BOOTSTRAP_STORAGE_KEY = 'redvein_store_bootstrap_v1';
const BUSTED_AT_KEY = 'redvein_store_busted_at';

function readCachedBootstrap() {
  try {
    const raw =
      sessionStorage.getItem(BOOTSTRAP_STORAGE_KEY) ||
      localStorage.getItem(BOOTSTRAP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // ignore storage errors
  }
  return null;
}

export const StoreProvider = ({ children }) => {
  const initial = useMemo(() => readCachedBootstrap(), []);
  const [settings, setSettings] = useState(initial?.settings || null);
  const [categories, setCategories] = useState(initial?.categories || []);
  const [banners, setBanners] = useState(initial?.banners || []);
  const [offers, setOffers] = useState(initial?.offers || []);
  const [loading, setLoading] = useState(!initial);

  const lastSyncRef = useRef(0);

  const applyBootstrap = useCallback((payload) => {
    const next = {
      settings: payload.settings || null,
      categories: payload.categories || [],
      banners: payload.banners || [],
      offers: payload.offers || [],
    };
    setSettings(next.settings);
    setCategories(next.categories);
    setBanners(next.banners);
    setOffers(next.offers);
    lastSyncRef.current = Date.now();
    try {
      const serialized = JSON.stringify(next);
      sessionStorage.setItem(BOOTSTRAP_STORAGE_KEY, serialized);
      localStorage.setItem(BOOTSTRAP_STORAGE_KEY, serialized);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const fetchStore = useCallback(
    async (force = false) => {
      const hasInMemory = Boolean(getCachedSnapshot('/storefront/bootstrap'));
      const bustedAt = Number(localStorage.getItem(BUSTED_AT_KEY) || 0);
      const bypassHttpCache = force || !hasInMemory || bustedAt > lastSyncRef.current;
      if (bypassHttpCache) invalidateApiCache('/storefront/bootstrap');
      try {
        const data = await cachedGet('/storefront/bootstrap', {
          ttlMs: 45000,
          force: bypassHttpCache,
        });
        applyBootstrap(data);
      } catch (err) {
        // Fallback for backends without /storefront/bootstrap deployed yet
        if (err?.response?.status === 404 || !err?.response) {
          try {
            const [setRes, catRes, banRes, offRes] = await Promise.all([
              cachedGet('/settings', { ttlMs: 45000, force: bypassHttpCache }),
              cachedGet('/categories', { ttlMs: 45000, force: bypassHttpCache }),
              cachedGet('/banners', { ttlMs: 45000, force: bypassHttpCache }),
              cachedGet('/offers', { ttlMs: 45000, force: bypassHttpCache }),
            ]);
            applyBootstrap({
              settings: setRes.settings,
              categories: catRes.categories,
              banners: banRes.banners,
              offers: offRes.offers,
            });
          } catch (fallbackErr) {
            console.error('Failed to load store data', fallbackErr);
          }
        } else {
          console.error('Failed to load store data', err);
        }
      } finally {
        setLoading(false);
      }
    },
    [applyBootstrap]
  );

  const updateStoreData = useCallback((partial = {}) => {
    const existing = readCachedBootstrap() || {};
    const merged = {
      settings: partial.settings !== undefined ? partial.settings : existing.settings ?? null,
      categories: partial.categories !== undefined ? partial.categories : existing.categories ?? [],
      banners: partial.banners !== undefined ? partial.banners : existing.banners ?? [],
      offers: partial.offers !== undefined ? partial.offers : existing.offers ?? [],
    };
    if (partial.settings !== undefined) setSettings(merged.settings);
    if (partial.categories !== undefined) setCategories(merged.categories);
    if (partial.banners !== undefined) setBanners(merged.banners);
    if (partial.offers !== undefined) setOffers(merged.offers);
    const now = Date.now();
    lastSyncRef.current = now;
    try {
      const serialized = JSON.stringify(merged);
      sessionStorage.setItem(BOOTSTRAP_STORAGE_KEY, serialized);
      localStorage.setItem(BOOTSTRAP_STORAGE_KEY, serialized);
      localStorage.setItem(BUSTED_AT_KEY, String(now));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const updateSettings = useCallback(
    (nextSettings) => updateStoreData({ settings: nextSettings }),
    [updateStoreData]
  );

  const refreshStore = useCallback(() => {
    try {
      localStorage.setItem(BUSTED_AT_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
    return fetchStore(true);
  }, [fetchStore]);

  useEffect(() => {
    fetchStore(false).finally(() => {
      prefetchCoreRoutes();
    });
  }, [fetchStore]);

  // Keep open storefront tabs synchronized immediately when Admin modifies banners/offers/settings
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === BOOTSTRAP_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === 'object') {
            setSettings(parsed.settings || null);
            setCategories(parsed.categories || []);
            setBanners(parsed.banners || []);
            setOffers(parsed.offers || []);
            sessionStorage.setItem(BOOTSTRAP_STORAGE_KEY, e.newValue);
            lastSyncRef.current = Date.now();
          }
        } catch {
          // ignore malformed payload
        }
      }
    };
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'hidden') return;
      const bustedAt = Number(localStorage.getItem(BUSTED_AT_KEY) || 0);
      if (bustedAt > lastSyncRef.current) {
        fetchStore(true);
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [fetchStore]);

  const value = useMemo(
    () => ({
      settings,
      categories,
      banners,
      offers,
      loading,
      refreshStore,
      updateSettings,
      updateStoreData,
    }),
    [settings, categories, banners, offers, loading, refreshStore, updateSettings, updateStoreData]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export const useStore = () => useContext(StoreContext);
