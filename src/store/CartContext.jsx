import { createContext, useContext, useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { storage } from '../utils/storage';
import { formatPrice } from '../utils/formatPrice';
import { cartService } from '../services/cartService';
import { useAuth } from './AuthContext';
import { onContentReady, signalCartSettled } from '../utils/startupGate';

const CartContext = createContext(null);

function mapBackendCartItem(item) {
  const v = item.variant || {};
  return {
    id: v.product?.id ?? item.id,
    name: v.product?.name ?? 'Product',
    slug: v.product?.slug ?? '',
    image: v.image?.image_path || v.product?.images?.[0]?.image_path || '/images/placeholder.svg',
    price: Number(v.product?.price || 0) + Number(v.price_modifier || 0),
    size: v.size?.name || null,
    color: v.color?.name || null,
    colorImage: v.image?.image_path || null,
    quantity: item.qty,
    variant_id: v.id,
    product_id: v.product?.id,
    color_id: v.color?.id,
    size_id: v.size?.id || null,
    cart_item_id: item.id,
    stock: v.stock ?? null,
  };
}

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const isAuth = Boolean(user);
  const prevAuthRef = useRef(isAuth);
  const hasSyncedRef = useRef(false);

  const [guestCart, setGuestCart] = useState(() => storage.get('cart', []));
  const [authCart, setAuthCart] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(() => isAuth);
  const [cartLoaded, setCartLoaded] = useState(() => !isAuth);
  const [cartError, setCartError] = useState(null);
  const [addingToCart, setAddingToCart] = useState(false);
  const [removingCartKeys, setRemovingCartKeys] = useState(() => new Set());
  const fetchInFlightRef = useRef(null);
  const removingCartRef = useRef(new Set());
  const initialLoadScheduledRef = useRef(false);

  const cart = isAuth ? authCart : guestCart;

  const cartItemKey = (itemId, size, color) => `${itemId}|${size ?? ''}|${color ?? ''}`;

  const isRemovingFromCart = (itemId, size, color) =>
    removingCartKeys.has(cartItemKey(itemId, size, color));

  // Persist guest cart to localStorage
  useEffect(() => {
    if (!isAuth) {
      storage.set('cart', guestCart);
    }
  }, [guestCart, isAuth]);

  /**
   * Complete a pending guest-cart clear. The `cart_merged` flag is persisted
   * after the merge API commits but BEFORE the final GET, so:
   * - TEST 7 (merge ok, GET fails): guest cart survives; any later successful
   *   GET finishes the clear.
   * - Browser refresh cannot re-merge (quantities would double).
   * Only mergeable entries (valid variant_id, qty > 0) are removed — anything
   * else stays in guest storage so it is never silently lost.
   */
  const clearMergedGuestCart = useCallback(() => {
    if (!storage.get('cart_merged', false)) return;
    const remaining = (storage.get('cart', []) || []).filter(
      (i) => !i.variant_id || !(i.quantity > 0)
    );
    if (remaining.length > 0) {
      storage.set('cart', remaining);
      setGuestCart(remaining);
    } else {
      storage.remove('cart');
      setGuestCart([]);
    }
    storage.remove('cart_merged');
  }, []);

  // Stable identity so consumer effects (MiniCart, etc.) do not re-fire every render.
  // Returns Promise<boolean>: true = GET succeeded (authCart is the server truth).
  const fetchAuthCart = useCallback(() => {
    // No token → auth was already torn down (an earlier 401 removed it).
    // Skip the headerless request but keep the startup priority chain moving.
    if (!storage.get('token')) {
      signalCartSettled();
      return Promise.resolve(false);
    }
    // Concurrent callers share the same in-flight promise (and its result).
    if (fetchInFlightRef.current) return fetchInFlightRef.current;

    // Only a GET that STARTED after the merge committed may clear the guest
    // cart — a pre-merge in-flight response could predate the merge.
    const mergePendingAtStart = storage.get('cart_merged', false);

    const p = (async () => {
      setLoading(true);
      setCartError(null);
      try {
        const res = await cartService.getCart();
        const items = res?.data?.cart_items || [];
        setAuthCart(items.map(mapBackendCartItem));
        setCartLoaded(true);
        if (mergePendingAtStart) clearMergedGuestCart();
        return true;
      } catch (err) {
        setCartLoaded(true);
        setCartError(err?.message || 'Failed to load cart');
        return false;
      } finally {
        setLoading(false);
        if (fetchInFlightRef.current === p) fetchInFlightRef.current = null;
        signalCartSettled();
      }
    })();

    fetchInFlightRef.current = p;
    return p;
  }, [clearMergedGuestCart]);

  const syncInFlightRef = useRef(null);

  /**
   * Synchronize guest localStorage cart with the authenticated backend cart.
   * Flow: merge guest cart → GET /v1/cart (authoritative) → clear guest cart
   * only after BOTH the merge committed and the GET succeeded.
   * Safe to call multiple times — concurrent callers share one in-flight
   * promise; hasSyncedRef (session) + `cart_merged` flag (storage, survives
   * refresh) guarantee a legitimate merge runs at most once.
   * Returns a promise so callers (e.g. Login) can await completion.
   */
  const syncAfterAuth = () => {
    if (syncInFlightRef.current) return syncInFlightRef.current;
    // No token → auth was already torn down (an earlier 401 removed it).
    // Never send headerless requests; signal so the startup chain does not stall.
    if (!storage.get('token')) {
      signalCartSettled();
      return Promise.resolve();
    }
    const p = (async () => {
      const guestItems = storage.get('cart', []) || [];
      const mergeItems = guestItems
        .filter((i) => i.variant_id && i.quantity > 0)
        .map((i) => ({ variant_id: i.variant_id, qty: i.quantity }));

      // Merge already committed earlier (this session, or a previous one whose
      // final GET never succeeded) → never merge again: quantities would double.
      const alreadyCommitted =
        hasSyncedRef.current || storage.get('cart_merged', false);

      let mergedNow = false;

      if (!alreadyCommitted) {
        if (mergeItems.length > 0) {
          try {
            await cartService.merge(mergeItems);
            hasSyncedRef.current = true;
            // Persist BEFORE the GET so a refresh/logout cannot re-merge.
            // The clear happens in fetchAuthCart() only after a successful GET.
            storage.set('cart_merged', true);
            mergedNow = true;
          } catch (err) {
            // Merge failed — guest cart kept untouched; hasSyncedRef stays
            // false so a later sync retries. Still load the server cart below.
            if (import.meta.env.DEV) {
              console.error('[Cart] Guest cart merge failed:', err);
            }
          }
        } else {
          // Nothing mergeable (empty cart / only invalid entries).
          hasSyncedRef.current = true;
        }
      }

      // If a GET that started BEFORE the merge committed is still in flight,
      // its response predates the merge — wait for it, then fetch fresh so
      // authCart reflects the merged server state (not a stale snapshot).
      if (mergedNow && fetchInFlightRef.current) {
        await fetchInFlightRef.current;
      }

      // GET /v1/cart is always the final source of truth — never the merge
      // response. On success fetchAuthCart() also finishes any pending clear.
      await fetchAuthCart();
    })().finally(() => {
      if (syncInFlightRef.current === p) syncInFlightRef.current = null;
    });
    syncInFlightRef.current = p;
    return p;
  };

  // On login: merge guest cart into backend; On logout: clear auth cart
  useEffect(() => {
    const wasAuth = prevAuthRef.current;
    prevAuthRef.current = isAuth;

    if (isAuth && !wasAuth) {
      // Auth hydrated after mount (page refresh) — force a reload of auth cart.
      setCartLoaded(false);
      setLoading(true);
      initialLoadScheduledRef.current = false;
    } else if (!isAuth && wasAuth) {
      hasSyncedRef.current = false;
      fetchInFlightRef.current = null;
      initialLoadScheduledRef.current = false;
      removingCartRef.current = new Set();
      setRemovingCartKeys(new Set());
      setAuthCart([]);
      setCartLoaded(true);
      setLoading(false);
      setCartError(null);
      // Merge committed but the final GET never succeeded: the server already
      // holds those items, so drop the merged guest entries now — keeping them
      // would re-merge and double quantities on the next login. Invalid entries
      // are preserved by clearMergedGuestCart().
      clearMergedGuestCart();
    }
  }, [isAuth, clearMergedGuestCart]);

  // Defer the initial auth cart fetch until main content has rendered.
  // Explicit loads (Cart page, MiniCart open, checkout, add/remove) stay immediate.
  useEffect(() => {
    if (!isAuth || cartLoaded || initialLoadScheduledRef.current) return undefined;
    initialLoadScheduledRef.current = true;

    let cancelled = false;
    const stopContent = onContentReady(() => {
      if (cancelled) return;
      const start = () => {
        if (cancelled) return;
        // Skip only when this session's guest-cart merge is already settled
        // (Login already synced). cartLoaded alone must NOT skip: a refresh
        // landing on /cart fetches first, which would otherwise strand an
        // unmerged guest cart. The pending `cart_merged` clear case still runs
        // syncAfterAuth — it skips the merge and only fetches + clears.
        if (hasSyncedRef.current) {
          signalCartSettled();
          return;
        }
        // Merge guest cart (if any), then fetch the authoritative auth cart.
        // This covers every auth transition: Login page, email verification,
        // and page refresh — not just explicit Login-page callers.
        syncAfterAuth();
      };
      if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(start, { timeout: 2000 });
      } else {
        setTimeout(start, 32);
      }
    });

    return () => {
      cancelled = true;
      stopContent();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuth, cartLoaded, fetchAuthCart]);

  const loadAuthCart = async () => {
    setLoading(true);
    try {
      const res = await cartService.getCart();
      const items = res?.data?.cart_items || [];
      setAuthCart(items.map(mapBackendCartItem));
      setCartLoaded(true);
    } catch {
      // ignore
    } finally {
      setLoading(false);
      signalCartSettled();
    }
  };

  const addToCart = (product, { variant_id, size, color, colorImage, quantity = 1 }) => {
    if (isAuth) {
      setAddingToCart(true);
      const payload = {
        product_id: product.id,
        color_id: product.colors?.find((c) => c.name === color)?.id,
        size_id: product.sizes?.find((s) => s.name === size)?.id || null,
        qty: quantity,
      };
      return cartService
        .addItem(payload)
        .then(() => fetchAuthCart())
        .finally(() => setAddingToCart(false));
    } else {
      const stock = product.stock;
      if (stock === 0) return Promise.resolve();

      setGuestCart((prev) => {
        const key = variant_id || `${product.id}-${size}-${color}`;
        const index = prev.findIndex((i) => i.key === key);
        if (index !== -1) {
          const next = [...prev];
          const newQty = next[index].quantity + quantity;
          next[index] = { ...next[index], quantity: stock != null ? Math.min(newQty, stock) : newQty };
          return next;
        }
        return [
          ...prev,
          {
            key,
            id: product.id,
            name: product.name,
            slug: product.slug,
            image: product.images?.[0] || '/images/placeholder.svg',
            price: product.price,
            size,
            color,
            colorImage,
            quantity: stock != null ? Math.min(quantity, stock) : quantity,
            variant_id,
            stock: stock ?? null,
          },
        ];
      });
      openCart();
      return Promise.resolve();
    }
  };

  const removeFromCart = (itemId, size, color) => {
    const key = cartItemKey(itemId, size, color);

    if (isAuth) {
      // Block duplicate DELETE while this row is already in flight.
      if (removingCartRef.current.has(key)) {
        return Promise.resolve();
      }
      const item = authCart.find(
        (i) => i.id === itemId && i.size === size && i.color === color
      );
      if (!item?.cart_item_id) {
        return Promise.resolve();
      }

      removingCartRef.current.add(key);
      setRemovingCartKeys(new Set(removingCartRef.current));

      return cartService
        .removeItem(item.cart_item_id)
        .then(() => fetchAuthCart())
        .catch(() => {
          // Failed — keep the item visible (same silent handling as before).
        })
        .finally(() => {
          removingCartRef.current.delete(key);
          setRemovingCartKeys(new Set(removingCartRef.current));
        });
    }

    setGuestCart((prev) =>
      prev.filter((i) => !(i.id === itemId && i.size === size && i.color === color))
    );
    return Promise.resolve();
  };

  const updateQuantity = (itemId, size, color, quantity) => {
    if (quantity <= 0) {
      removeFromCart(itemId, size, color);
      return;
    }
    if (isAuth) {
      const item = authCart.find(
        (i) => i.id === itemId && i.size === size && i.color === color
      );
      if (item?.cart_item_id) {
        setAuthCart((prev) =>
          prev.map((i) =>
            i.id === itemId && i.size === size && i.color === color
              ? { ...i, quantity }
              : i
          )
        );
        cartService
          .updateItem(item.cart_item_id, quantity)
          .then(() => fetchAuthCart())
          .catch(() => {});
      }
    } else {
      setGuestCart((prev) =>
        prev.map((i) =>
          i.id === itemId && i.size === size && i.color === color
            ? { ...i, quantity }
            : i
        )
      );
    }
  };

  const clearCart = () => {
    if (isAuth) {
      cartService.clear().catch(() => {});
      setAuthCart([]);
    } else {
      setGuestCart([]);
    }
  };

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartTotalFormatted = formatPrice(cartTotal);

  const value = useMemo(
    () => ({
      cart,
      isOpen,
      loading,
      cartLoaded,
      cartError,
      addingToCart,
      removingCartKeys,
      isRemovingFromCart,
      openCart,
      closeCart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      cartTotal,
      cartTotalFormatted,
      cartCount,
      fetchAuthCart,
      loadAuthCart,
      syncAfterAuth,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cart, isOpen, loading, cartLoaded, cartError, addingToCart, removingCartKeys, cartTotal, cartCount, fetchAuthCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => useContext(CartContext);
