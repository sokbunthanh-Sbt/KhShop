import { createContext, useContext, useEffect, useMemo, useState, useRef } from 'react';
import { storage } from '../utils/storage';
import { wishlistService } from '../services/wishlistService';
import { useAuth } from './AuthContext';
import { onContentReady, onCartSettled } from '../utils/startupGate';

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const isAuth = Boolean(user);
  const prevAuthRef = useRef(isAuth);
  const hasSyncedRef = useRef(false);

  const [guestWishlist, setGuestWishlist] = useState(() => storage.get('wishlist', []));
  const [authWishlist, setAuthWishlist] = useState([]);
  const [wishlistLoaded, setWishlistLoaded] = useState(() => !isAuth);
  const [loading, setLoading] = useState(false);
  const [togglingWishlistId, setTogglingWishlistId] = useState(null);
  const [removingWishlistIds, setRemovingWishlistIds] = useState(() => new Set());
  const removingWishlistRef = useRef(new Set());
  const initialLoadScheduledRef = useRef(false);
  const wishlistLoadedRef = useRef(wishlistLoaded);
  const loadInFlightRef = useRef(false);
  const syncInFlightRef = useRef(null);

  useEffect(() => {
    wishlistLoadedRef.current = wishlistLoaded;
  }, [wishlistLoaded]);

  const wishlist = isAuth ? authWishlist : guestWishlist;

  // Persist guest wishlist to localStorage
  useEffect(() => {
    if (!isAuth) {
      storage.set('wishlist', guestWishlist);
    }
  }, [guestWishlist, isAuth]);

  const loadAuthWishlist = async () => {
    // The interceptor reads the token from storage on every request, so token
    // presence — not the render-time `isAuth` closure — is the real "can this
    // request authenticate" signal. A stale `isAuth` can be true after auth:401
    // already removed the token (headerless request → bogus 401), or false
    // right after login while the fresh token is already stored (Login's
    // awaited sync must still fetch).
    if (!storage.get('token') || loadInFlightRef.current) return;
    loadInFlightRef.current = true;
    setLoading(true);
    try {
      const res = await wishlistService.getAll();
      const items = res?.data?.wishlists || [];
      setAuthWishlist(items);
      setWishlistLoaded(true);
    } catch {
      setWishlistLoaded(true);
    } finally {
      loadInFlightRef.current = false;
      setLoading(false);
    }
  };

  /**
   * Synchronize guest localStorage wishlist with the authenticated backend wishlist.
   * Safe to call multiple times — concurrent callers share one in-flight promise
   * so Login's awaited sync and the startup gate never interleave merge + fetch,
   * and hasSyncedRef prevents duplicate merges.
   * Returns a promise so callers (e.g. Login) can await completion.
   */
  const syncAfterAuth = () => {
    if (syncInFlightRef.current) return syncInFlightRef.current;
    // No token → auth was already torn down (an earlier 401 removed it).
    // Never send headerless requests, and leave hasSyncedRef untouched so the
    // guest-wishlist merge retries on the next successful login.
    if (!storage.get('token')) return Promise.resolve();

    const p = (async () => {
      if (!hasSyncedRef.current) {
        hasSyncedRef.current = true;

        const guestItems = storage.get('wishlist', []);
        const guestProductIds = guestItems.map((item) => item.product_id || item.id);

        if (guestProductIds.length > 0) {
          try {
            await wishlistService.merge(guestProductIds);
            storage.remove('wishlist');
            setGuestWishlist([]);
          } catch {
            // Merge failed — keep guest wishlist intact in localStorage
          }
        }
      }

      // Always fetch latest auth wishlist to ensure UI is up to date
      await loadAuthWishlist();
    })().finally(() => {
      if (syncInFlightRef.current === p) syncInFlightRef.current = null;
    });

    syncInFlightRef.current = p;
    return p;
  };

  // On login: merge guest wishlist into backend; On logout: clear auth wishlist
  useEffect(() => {
    const wasAuth = prevAuthRef.current;
    prevAuthRef.current = isAuth;

    if (isAuth && !wasAuth) {
      setWishlistLoaded(false);
      setLoading(true);
      initialLoadScheduledRef.current = false;
    } else if (!isAuth && wasAuth) {
      hasSyncedRef.current = false;
      initialLoadScheduledRef.current = false;
      removingWishlistRef.current = new Set();
      setRemovingWishlistIds(new Set());
      setAuthWishlist([]);
      setWishlistLoaded(true);
      setLoading(false);
    }
  }, [isAuth]);

  // Initial auth wishlist load: after main content, then after Cart (startup priority).
  // Explicit loads (add/remove/login sync/Wishlist page needs) stay immediate via loadAuthWishlist/syncAfterAuth.
  useEffect(() => {
    if (!isAuth || wishlistLoaded || initialLoadScheduledRef.current) return undefined;
    initialLoadScheduledRef.current = true;

    let cancelled = false;
    let stopCart = null;

    const stopContent = onContentReady(() => {
      if (cancelled) return;
      stopCart = onCartSettled(() => {
        if (cancelled) return;
        if (wishlistLoadedRef.current || loadInFlightRef.current) return;
        syncAfterAuth();
      });
    });

    return () => {
      cancelled = true;
      stopContent();
      if (stopCart) stopCart();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuth, wishlistLoaded]);

  const addToWishlist = (product) => {
    if (isAuth) {
      return wishlistService
        .add(product.id)
        .then(() => loadAuthWishlist());
    } else {
      setGuestWishlist((prev) => {
        if (prev.some((item) => (item.product_id || item.id) === product.id)) {
          return prev;
        }
        return [...prev, { product_id: product.id, id: null, product }];
      });
      return Promise.resolve();
    }
  };

  const removeFromWishlist = (wishlistId) => {
    if (isAuth) {
      // Block duplicate DELETE while this wishlist row is already in flight.
      if (removingWishlistRef.current.has(wishlistId)) {
        return Promise.resolve();
      }

      removingWishlistRef.current.add(wishlistId);
      setRemovingWishlistIds(new Set(removingWishlistRef.current));

      return wishlistService
        .remove(wishlistId)
        .then(() => loadAuthWishlist())
        .catch(() => {
          // Failed — keep the item visible (loading cleared in finally).
        })
        .finally(() => {
          removingWishlistRef.current.delete(wishlistId);
          setRemovingWishlistIds(new Set(removingWishlistRef.current));
        });
    }

    setGuestWishlist((prev) => prev.filter((item) => (item.product_id || item.id) !== wishlistId));
    return Promise.resolve();
  };

  const toggleWishlist = (product) => {
    if (isAuth) {
      const existing = authWishlist.find((item) => item.product_id === product.id);
      setTogglingWishlistId(product.id);
      const promise = existing
        ? removeFromWishlist(existing.id)
        : addToWishlist(product);
      return promise.finally(() => setTogglingWishlistId(null));
    } else {
      const exists = guestWishlist.some((item) => (item.product_id || item.id) === product.id);
      if (exists) {
        removeFromWishlist(product.id);
      } else {
        addToWishlist(product);
      }
      return Promise.resolve();
    }
  };

  const isInWishlist = (productId) => {
    if (isAuth) {
      return authWishlist.some((item) => item.product_id === productId);
    }
    return guestWishlist.some((item) => (item.product_id || item.id) === productId);
  };

  const value = useMemo(
    () => ({
      wishlist,
      wishlistLoaded,
      loading,
      togglingWishlistId,
      removingWishlistIds,
      isRemovingFromWishlist: (id) => removingWishlistIds.has(id),
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      isInWishlist,
      loadAuthWishlist,
      syncAfterAuth,
      wishlistCount: wishlist.length,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [wishlist, wishlistLoaded, loading, togglingWishlistId, removingWishlistIds]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
