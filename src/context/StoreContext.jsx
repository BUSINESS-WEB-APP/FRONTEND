import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const StoreContext = createContext(null);

export const StoreProvider = ({ children }) => {
  const [settings, setSettings] = useState(null);
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshStore = useCallback(async () => {
    try {
      const [setRes, catRes, banRes, offRes] = await Promise.all([
        api.get('/settings'),
        api.get('/categories'),
        api.get('/banners'),
        api.get('/offers'),
      ]);
      setSettings(setRes.data.settings);
      setCategories(catRes.data.categories || []);
      setBanners(banRes.data.banners || []);
      setOffers(offRes.data.offers || []);
    } catch (err) {
      console.error('Failed to load store data', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        banners,
        offers,
        loading,
        refreshStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => useContext(StoreContext);
