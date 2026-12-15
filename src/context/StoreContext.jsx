import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cachedGet, invalidateApiCache } from '../api/client';
import { prefetchCoreRoutes } from '../utils/prefetch';

const StoreContext = createContext(null);
const BOOTSTRAP_STORAGE_KEY = 'redvein_store_bootstrap_v1';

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
      if (force) invalidateApiCache('/storefront/bootstrap');
      try {
        const data = await cachedGet('/storefront/bootstrap', { ttlMs: 45000, force });
        applyBootstrap(data);
      } catch (err) {
        // Fallback for backends without /storefront/bootstrap deployed yet
        if (err?.response?.status === 404 || !err?.response) {
          try {
            const [setRes, catRes, banRes, offRes] = await Promise.all([
              cachedGet('/settings', { ttlMs: 45000, force }),
              cachedGet('/categories', { ttlMs: 45000, force }),
              cachedGet('/banners', { ttlMs: 45000, force }),
              cachedGet('/offers', { ttlMs: 45000, force }),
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

  const updateSettings = useCallback((nextSettings) => {
    setSettings(nextSettings);
    try {
      const existing = readCachedBootstrap() || {};
      const serialized = JSON.stringify({ ...existing, settings: nextSettings });
      sessionStorage.setItem(BOOTSTRAP_STORAGE_KEY, serialized);
      localStorage.setItem(BOOTSTRAP_STORAGE_KEY, serialized);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const refreshStore = useCallback(() => fetchStore(true), [fetchStore]);

  useEffect(() => {
    fetchStore(false).finally(() => {
      prefetchCoreRoutes();
    });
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
    }),
    [settings, categories, banners, offers, loading, refreshStore, updateSettings]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export const useStore = () => useContext(StoreContext);
