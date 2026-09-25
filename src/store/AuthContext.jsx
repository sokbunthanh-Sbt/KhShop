import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react';
import { storage } from '../utils/storage';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

const formatRetryAfter = (seconds) => {
  const total = Math.max(1, Math.ceil(Number(seconds)));
  if (total < 60) return `${total} second${total === 1 ? '' : 's'}`;
  const minutes = Math.ceil(total / 60);
  return `${minutes} minute${minutes === 1 ? '' : 's'}`;
};

const readRetryAfter = (err) => {
  const header = err?.response?.headers?.['retry-after'];
  const body = err?.response?.data?.retry_after;
  const raw = body ?? header;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [rateLimitedUntil, setRateLimitedUntil] = useState(null);

  useEffect(() => {
    let active = true;

    const initializeAuth = async () => {
      try {
        const token = storage.get('token');
        const storedUser = storage.get('user');

        if (!token) {
          if (storedUser) storage.remove('user');
          if (active) setUser(null);
          return;
        }

        if (storedUser && storedUser.role) {
          if (active) setUser(storedUser);
          return;
        }

        try {
          const data = await authService.getProfile();
          const userData = data?.data || data?.user || null;
          if (userData && userData.role) {
            storage.set('user', userData);
            if (active) setUser(userData);
          } else {
            storage.remove('token');
            storage.remove('user');
            if (active) setUser(null);
          }
        } catch {
          storage.remove('token');
          storage.remove('user');
          if (active) setUser(null);
        }
      } finally {
        if (active) setIsInitialized(true);
      }
    };

    initializeAuth();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handler = () => {
      setUser(null);
      storage.remove('user');
      storage.remove('token');
    };
    window.addEventListener('auth:401', handler);
    return () => window.removeEventListener('auth:401', handler);
  }, []);

  useEffect(() => {
    if (!rateLimitedUntil) return undefined;
    const remaining = rateLimitedUntil - Date.now();
    if (remaining <= 0) {
      setRateLimitedUntil(null);
      return undefined;
    }
    const timer = setTimeout(() => setRateLimitedUntil(null), remaining);
    return () => clearTimeout(timer);
  }, [rateLimitedUntil]);

  const login = async (credentials) => {
    if (rateLimitedUntil && Date.now() < rateLimitedUntil) {
      const seconds = Math.ceil((rateLimitedUntil - Date.now()) / 1000);
      const message = `Too many failed login attempts. Please try again later. Try again in ${formatRetryAfter(seconds)}.`;
      setError(message);
      throw new Error(message);
    }

    setLoading(true);
    setError(null);
    try {
      const data = await authService.login(credentials);
      const userData = data.data?.user || data.user || null;

      if (userData?.role === 'admin' || userData?.role === 'superAdmin' || userData?.role === 'staff') {
        const message = 'Invalid email or password.';
        setError(message);
        throw new Error(message);
      }

      const token = data.data?.token || data.token || data.access_token;
      storage.set('token', token);
      storage.set('user', userData);
      setUser(userData);
      setRateLimitedUntil(null);
      return userData;
    } catch (err) {
      if (err?.response?.status === 429) {
        const retryAfter = readRetryAfter(err);
        const base = 'Too many failed login attempts. Please try again later.';
        const message = retryAfter
          ? `${base} Try again in ${formatRetryAfter(retryAfter)}.`
          : base;
        if (retryAfter) {
          setRateLimitedUntil(Date.now() + retryAfter * 1000);
        }
        setError(message);
        throw new Error(message);
      }

      const message =
        err?.response?.data?.message || err?.message || 'Login failed. Please try again.';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    setError(null);
    try {
      const data = await authService.register(payload);
      return data.data?.user || data.user || data;
    } catch (err) {
      const hasFieldErrors = err?.response?.data?.errors;
      if (!hasFieldErrors) {
        const message = err?.response?.data?.message || 'Registration failed. Please try again.';
        setError(message);
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const forgotPassword = async (email) => {
    setLoading(true);
    setError(null);
    try {
      return await authService.forgotPassword(email);
    } catch (err) {
      const message = err?.response?.data?.message || 'Something went wrong.';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Token may already be expired/invalid — still clear local state
    } finally {
      storage.remove('user');
      storage.remove('token');
      setUser(null);
    }
  };

  const updateUser = useCallback((data) => {
    setUser((prev) => {
      const next = { ...prev, ...data };
      storage.set('user', next);
      return next;
    });
  }, []);

  const setUserAuth = useCallback((userData, token) => {
    if (token) storage.set('token', token);
    if (userData) {
      storage.set('user', userData);
      setUser(userData);
    } else {
      storage.remove('user');
      storage.remove('token');
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isInitialized,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin' || user?.role === 'superAdmin',
      isStaff: user?.role === 'staff',
      isStaffOrAdmin: user?.role === 'staff' || user?.role === 'admin' || user?.role === 'superAdmin',
      loading,
      error,
      rateLimited: Boolean(rateLimitedUntil && rateLimitedUntil > Date.now()),
      rateLimitedUntil,
      login,
      register,
      logout,
      forgotPassword,
      updateUser,
      setUserAuth,
    }),
    [user, isInitialized, loading, error, rateLimitedUntil, updateUser, setUserAuth]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
