import { createContext, useCallback, useContext, useEffect, useState } from 'react';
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

  const login = async (email, password, isAdmin = false) => {
    const endpoint = isAdmin ? '/auth/admin-login' : '/auth/login';
    const { data } = await api.post(endpoint, { email, password });
    localStorage.setItem('rawform_token', data.token);
    await refreshUser();
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('rawform_token', data.token);
    await refreshUser();
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('rawform_token');
    setUser(null);
  };

  const toggleWishlist = async (product) => {
    const productId = product._id || product;
    if (user) {
      const { data } = await api.post(`/auth/wishlist/${productId}`);
      setUser((prev) => (prev ? { ...prev, wishlist: data.wishlist } : prev));
      return data.added;
    } else {
      const exists = guestWishlist.some((p) => p._id === productId);
      const updated = exists
        ? guestWishlist.filter((p) => p._id !== productId)
        : [...guestWishlist, product];
      setGuestWishlist(updated);
      localStorage.setItem('rawform_guest_wishlist', JSON.stringify(updated));
      return !exists;
    }
  };

  const isWishlisted = (productId) => {
    if (user) {
      return (user.wishlist || []).some((p) => (p._id || p) === productId);
    }
    return guestWishlist.some((p) => p._id === productId);
  };

  const wishlistItems = user ? user.wishlist || [] : guestWishlist;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        toggleWishlist,
        isWishlisted,
        wishlistItems,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
