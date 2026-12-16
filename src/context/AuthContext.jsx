import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('redvein_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('redvein_token');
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
    localStorage.setItem('redvein_token', data.token);
    setUser(data.user);
    setLoading(false);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('redvein_token', data.token);
    setUser(data.user);
    setLoading(false);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('redvein_token');
    localStorage.removeItem('redvein_cart');
    localStorage.removeItem('redvein_guest_wishlist');
    setUser(null);
  }, []);

  const toggleWishlist = useCallback(
    async (product) => {
      if (!user) return false;
      const productId = product._id || product;
      const { data } = await api.post(`/auth/wishlist/${productId}`);
      setUser((prev) => (prev ? { ...prev, wishlist: data.wishlist } : prev));
      return data.added;
    },
    [user]
  );

  const ensureWishlistItem = useCallback(async (productId, targetUser = null) => {
    const activeUser = targetUser || user;
    if (!activeUser || !productId) return { added: false, alreadySaved: false };
    const exists = (activeUser.wishlist || []).some(
      (p) => String(p._id || p) === String(productId)
    );
    if (exists) {
      return { added: false, alreadySaved: true };
    }
    const { data } = await api.post(`/auth/wishlist/${productId}`);
    setUser((prev) => (prev ? { ...prev, wishlist: data.wishlist } : prev));
    return { added: Boolean(data.added), alreadySaved: false };
  }, [user]);

  const isWishlisted = useCallback(
    (productId) => {
      if (!user) return false;
      return (user.wishlist || []).some((p) => (p._id || p) === productId);
    },
    [user]
  );

  const wishlistItems = useMemo(() => (user ? user.wishlist || [] : []), [user]);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      refreshUser,
      toggleWishlist,
      ensureWishlistItem,
      isWishlisted,
      wishlistItems,
    }),
    [user, loading, login, register, logout, refreshUser, toggleWishlist, ensureWishlistItem, isWishlisted, wishlistItems]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
