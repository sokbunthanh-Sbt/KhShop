import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react';
import { storage } from '../utils/storage';
import { authService } from '../services/authService';
import { useAuth } from './AuthContext';

const AdminAuthContext = createContext(null);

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

export const AdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState(null);
  const [rateLimitedUntil, setRateLimitedUntil] = useState(null);
  const { updateUser, user, isInitialized } = useAuth();

  useEffect(() => {
    if (isInitialized) {
      setAdmin(user && (user.role === 'admin' || user.role === 'superAdmin' || user.role === 'staff') ? user : null);
    }
  }, [isInitialized, user]);

  useEffect(() => {
    const handler = () => {
      setAdmin(null);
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

  const login = useCallback(async ({ email, password }) => {
    if (rateLimitedUntil && Date.now() < rateLimitedUntil) {
      const seconds = Math.ceil((rateLimitedUntil - Date.now()) / 1000);
      const message = `Too many failed login attempts. Please try again later. Try again in ${formatRetryAfter(seconds)}.`;
      setError(message);
      throw new Error(message);
    }

    setLoading(true);
    setError(null);
    try {
      const data = await authService.login({ email, password });
      const user = data.data?.user || data.user || null;

      if (user?.role !== 'admin' && user?.role !== 'superAdmin' && user?.role !== 'staff') {
        const message = 'Invalid email or password.';
        setError(message);
        throw new Error(message);
      }

      storage.set('user', user);
      storage.set('token', data.data?.token || data.token);
      setAdmin(user);
      setRateLimitedUntil(null);
      updateUser(user, data.data?.token || data.token);
      return data;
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
        err?.response?.data?.message ||
        err?.message ||
        'Login failed.';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, [updateUser, rateLimitedUntil]);

  const logout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authService.logout();
    } catch {
      // Token may already be expired/invalid — still clear local state
    } finally {
      storage.remove('user');
      storage.remove('token');
      setAdmin(null);
      updateUser(null, null);
      setLoggingOut(false);
    }
  }, [updateUser, loggingOut]);

  const value = useMemo(
    () => ({
      admin,
      isAuthenticated: Boolean(admin),
      isAdmin: admin?.role === 'admin' || admin?.role === 'superAdmin',
      isStaff: admin?.role === 'staff',
      isStaffOrAdmin: admin?.role === 'staff' || admin?.role === 'admin' || admin?.role === 'superAdmin',
      loading,
      loggingOut,
      error,
      rateLimited: Boolean(rateLimitedUntil && rateLimitedUntil > Date.now()),
      rateLimitedUntil,
      login,
      logout,
      updateUser: (fields) => {
        setAdmin((prev) => {
          if (!prev) return prev;
          const next = { ...prev, ...fields };
          storage.set('user', next);
          updateUser(next);
          return next;
        });
      },
    }),
    [admin, loading, loggingOut, error, rateLimitedUntil, login, logout, updateUser]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => useContext(AdminAuthContext);
