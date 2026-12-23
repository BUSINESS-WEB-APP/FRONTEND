import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { ADMIN_TOKEN_KEY, CUSTOMER_TOKEN_KEY } from '../api/client';

const AuthContext = createContext(null);

const isOnAdminRoute = () =>
  typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const onAdmin = isOnAdminRoute();
    const tokenKey = onAdmin ? ADMIN_TOKEN_KEY : CUSTOMER_TOKEN_KEY;
    let token = localStorage.getItem(tokenKey);

    // One-time migration for existing admin sessions stored before token separation
    if (!token && onAdmin) {
      const legacyToken = localStorage.getItem(CUSTOMER_TOKEN_KEY);
      if (legacyToken) {
        try {
          const { data } = await api.get('/auth/me', {
            headers: { Authorization: `Bearer ${legacyToken}` },
          });
          if (data?.user?.role === 'admin') {
            localStorage.setItem(ADMIN_TOKEN_KEY, legacyToken);
            setUser(data.user);
            setLoading(false);
            return;
          }
        } catch {
          // Ignore legacy check failure and continue signed out for admin
        }
      }
      setUser(null);
      setLoading(false);
      return;
    }

    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(data.user);
    } catch (err) {
      if (err?.response?.status === 401) {
        localStorage.removeItem(tokenKey);
        setUser(null);
      }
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
    const tokenKey = isAdmin ? ADMIN_TOKEN_KEY : CUSTOMER_TOKEN_KEY;
    localStorage.setItem(tokenKey, data.token);
    setUser(data.user);
    setLoading(false);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem(CUSTOMER_TOKEN_KEY, data.token);
    setUser(data.user);
    setLoading(false);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    if (isOnAdminRoute()) {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    } else {
      localStorage.removeItem(CUSTOMER_TOKEN_KEY);
      localStorage.removeItem('redvein_cart');
      localStorage.removeItem('redvein_guest_wishlist');
    }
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
