import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [guestWishlist, setGuestWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('rawform_guest_wishlist') || '[]');
    } catch {
      return [];
    }
  });

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('rawform_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('rawform_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email, password, isAdmin = false) => {
    const endpoint = isAdmin ? '/auth/admin-login' : '/auth/login';
    const { data } = await api.post(endpoint, { email, password });
    localStorage.setItem('rawform_token', data.token);
    setUser(data.user);
    setLoading(false);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('rawform_token', data.token);
    setUser(data.user);
    setLoading(false);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('rawform_token');
    setUser(null);
  }, []);

  const toggleWishlist = useCallback(
    async (product) => {
      const productId = product._id || product;
      if (user) {
        const { data } = await api.post(`/auth/wishlist/${productId}`);
        setUser((prev) => (prev ? { ...prev, wishlist: data.wishlist } : prev));
        return data.added;
      }
      let added = false;
      setGuestWishlist((prev) => {
        const exists = prev.some((p) => p._id === productId);
        added = !exists;
        const updated = exists ? prev.filter((p) => p._id !== productId) : [...prev, product];
        localStorage.setItem('rawform_guest_wishlist', JSON.stringify(updated));
        return updated;
      });
      return added;
    },
    [user]
  );

  const isWishlisted = useCallback(
    (productId) => {
      if (user) {
        return (user.wishlist || []).some((p) => (p._id || p) === productId);
      }
      return guestWishlist.some((p) => p._id === productId);
    },
    [user, guestWishlist]
  );

  const wishlistItems = useMemo(
    () => (user ? user.wishlist || [] : guestWishlist),
    [user, guestWishlist]
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      refreshUser,
      toggleWishlist,
      isWishlisted,
      wishlistItems,
    }),
    [user, loading, login, register, logout, refreshUser, toggleWishlist, isWishlisted, wishlistItems]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
