import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../store/CartContext';
import { useAuth } from '../store/AuthContext';
import { useWishlist } from '../store/WishlistContext';
import { orderService } from '../services/orderService';
import { paymentService } from '../services/paymentService';
import { addressService } from '../services/addressService';

const CHECKOUT_ORDER_KEY = 'kh_checkout_order';

// Live API: GET /v1/addresses → { status, message, data: { addresses: [{ is_default, receiver_phone, address_line, city_province, ... }] } }
function pickDefaultAddress(list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return list.find((a) => a && a.is_default) || list[0];
}

function formatShippingAddress(addr) {
  if (!addr) return '';
  return [addr.address_line, addr.city_province].filter(Boolean).join(', ');
}

function cartSignature(items) {
  return items
    .map((i) => `${i.variant_id ?? i.id}:${i.quantity}`)
    .sort()
    .join('|');
}

function loadSavedOrder(items) {
  if (!items.length) return null;
  try {
    const raw = sessionStorage.getItem(CHECKOUT_ORDER_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved?.orderId) return null;
    if (saved.signature !== cartSignature(items)) {
      sessionStorage.removeItem(CHECKOUT_ORDER_KEY);
      return null;
    }
    return { id: saved.orderId };
  } catch {
    return null;
  }
}

function saveOrder(order, items) {
  try {
    sessionStorage.setItem(
      CHECKOUT_ORDER_KEY,
      JSON.stringify({ orderId: order.id, signature: cartSignature(items) })
    );
  } catch {
    // ignore
  }
}

function clearSavedOrder() {
  try {
    sessionStorage.removeItem(CHECKOUT_ORDER_KEY);
  } catch {
    // ignore
  }
}

export default function useCheckout() {
  const { cart, cartTotal, cartLoaded, loading, fetchAuthCart, clearCart } = useCart();
  const { isInitialized, user } = useAuth();
  const { loadAuthWishlist } = useWishlist();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    receiverPhone: '',
    shippingAddress: '',
    orderType: 'delivery',
    note: '',
    paymentMethod: 'bakong',
  });
  const [addressPrefilled, setAddressPrefilled] = useState(false);
  const addressPrefillStartedRef = useRef(false);

  // Prefill once after auth is ready. Depend on user.id (not the user object)
  // so an in-flight response is not cancelled when the user object identity churns.
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!isInitialized || !userId || addressPrefilled || addressPrefillStartedRef.current) return;
    addressPrefillStartedRef.current = true;
    let cancelled = false;
    addressService.getAll()
      .then((res) => {
        if (cancelled) return;
        const addresses = res?.data?.addresses || res?.addresses || [];
        const defaultAddr = pickDefaultAddress(addresses);
        if (defaultAddr) {
          const nextPhone = String(defaultAddr.receiver_phone || '').trim();
          const nextAddress = formatShippingAddress(defaultAddr);
          setValues((v) => ({
            ...v,
            // Fill only empty fields so a user edit before response is kept.
            receiverPhone: v.receiverPhone || nextPhone,
            shippingAddress: v.shippingAddress || nextAddress,
          }));
        }
        setAddressPrefilled(true);
      })
      .catch(() => {
        if (cancelled) return;
        // Mark attempted so we do not loop; user can still type manually.
        setAddressPrefilled(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isInitialized, userId, addressPrefilled]);

  // After auth hydrate on refresh, ensure cart has loaded (CartContext owns the fetch).
  useEffect(() => {
    if (isInitialized && user && !cartLoaded && !loading) {
      fetchAuthCart();
    }
  }, [isInitialized, user, cartLoaded, loading, fetchAuthCart]);

  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  // Ref guard so double-click cannot fire two createOrder/createPayment calls
  // before React flushes the `placing` state update.
  const placingRef = useRef(false);
  const [apiError, setApiError] = useState(null);

  // Payment modal state
  const [paymentData, setPaymentData] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);

  const setField = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => {
      const next = { ...e, [name]: undefined };
      // Pickup does not use shipping fields — drop stale delivery errors.
      if (name === 'orderType' && value === 'pickup') {
        next.shippingAddress = undefined;
        next.receiverPhone = undefined;
      }
      return next;
    });
    setApiError(null);
  };

  const isDelivery = values.orderType === 'delivery';

  const validate = () => {
    const errs = {};
    // Delivery requires address + phone; pickup does not.
    if (isDelivery) {
      if (!values.receiverPhone.trim()) errs.receiverPhone = 'Phone number is required.';
      if (!values.shippingAddress.trim()) errs.shippingAddress = 'Shipping address is required.';
    }
    return errs;
  };

  const placeOrder = async () => {
    if (placingRef.current) return;

    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    placingRef.current = true;
    setPlacing(true);
    setApiError(null);

    try {
      const payload = {
        // Pickup: no shipping snapshot (empty string for NOT NULL columns).
        shipping_address: isDelivery ? values.shippingAddress.trim() : '',
        receiver_phone: values.receiverPhone.trim(),
        order_type: values.orderType,
        note: values.note.trim() || undefined,
        // Backend keeps cart items until bakong payment is verified.
        payment_method: values.paymentMethod,
      };

      // Step 1: Reuse unpaid order (same session or matching cart signature
      // after refresh). Creating again would duplicate stock deductions.
      let order = createdOrder;

      if (!order) {
        order = loadSavedOrder(cart);
        if (order) {
          setCreatedOrder(order);
        }
      }

      if (!order) {
        const orderRes = await orderService.createOrder(payload);
        order = orderRes?.data;

        if (!order) {
          throw new Error('Failed to create order.');
        }

        setCreatedOrder(order);
        saveOrder(order, cart);
      }

      // Step 2: Bakong — show KHQR. Do NOT clear cart / fetchAuthCart here.
      // Cart + Order Summary stay until backend confirms payment.
      if (values.paymentMethod === 'bakong') {
        try {
          const paymentRes = await paymentService.createBakongPayment(order.id);
          const payment = paymentRes?.data;

          if (payment?.qr) {
            setPaymentData(payment);
            setShowPaymentModal(true);
          } else {
            navigate(`/order-success/${order.id}`, {
              replace: true,
              state: { paymentError: paymentRes?.message || 'Unable to initialize QR payment. Please pay from your order page.' },
            });
          }
        } catch (paymentErr) {
          const msg = paymentErr?.response?.data?.message || 'Unable to initialize QR payment. Please pay from your order page.';
          navigate(`/order-success/${order.id}`, {
            replace: true,
            state: { paymentError: msg },
          });
        }
        loadAuthWishlist();
      } else {
        // COD — backend already cleared cart on order create.
        clearSavedOrder();
        fetchAuthCart();
        loadAuthWishlist();
        navigate(`/order-success/${order.id}`, { replace: true });
      }
    } catch (err) {
      const message =
        err?.response?.data?.message || 'Failed to place order. Please try again.';
      setApiError(message);
    } finally {
      placingRef.current = false;
      setPlacing(false);
    }
  };

  // Only after backend verification returns completed/paid.
  // Stable identity so PaymentModal success navigation runs once.
  const paidNavRef = useRef(false);
  const handlePaymentPaid = useCallback(() => {
    if (paidNavRef.current) return;
    paidNavRef.current = true;
    setShowPaymentModal(false);
    // Verified success — clear cart now (backend already cleared server cart).
    clearCart();
    clearSavedOrder();
    const orderId = createdOrder?.id ?? paymentData?.order_id;
    if (orderId) {
      navigate(`/order-success/${orderId}`, { replace: true });
    }
  }, [clearCart, navigate, createdOrder, paymentData]);

  // X / Close must only dismiss the modal — never clear cart or succeed.
  const handlePaymentClose = useCallback(() => {
    setShowPaymentModal(false);
  }, []);

  return {
    cart,
    cartTotal,
    cartLoaded,
    loading,
    values,
    errors,
    placing,
    apiError,
    setField,
    placeOrder,
    paymentData,
    showPaymentModal,
    createdOrder,
    handlePaymentPaid,
    handlePaymentClose,
    addressPrefilled,
  };
}
