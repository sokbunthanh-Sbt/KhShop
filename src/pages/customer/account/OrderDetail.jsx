import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronRight, AlertCircle } from 'lucide-react';
import AccountLayout from './AccountLayout';
import BackButton from '../../../components/common/BackButton';
import { orderService } from '../../../services/orderService';
import OrderStatusBadge from '../../../components/customer/account/OrderStatusBadge';
import { formatPrice } from '../../../utils/formatPrice';
import { formatDate } from '../../../utils/formatDate';
import Loading from '../../../components/common/Loading';
import NotFound from '../error/NotFound';
import Toast from '../../../components/admin/common/Toast';
import useToast from '../../../hooks/useToast';
import ConfirmModal from '../../../components/common/ConfirmModal';

const PLACEHOLDER = '/images/placeholder.svg';

function getOrderItems(order) {
  if (order.items && Array.isArray(order.items)) return order.items;
  if (order.order_items && Array.isArray(order.order_items)) return order.order_items;
  return [];
}

function getItemImage(item) {
  return (
    item.variant?.image?.image_path ||
    item.variant?.product?.images?.[0]?.image_path ||
    item.image ||
    PLACEHOLDER
  );
}

function getItemName(item) {
  return item.variant?.product?.name || item.name || 'Product';
}

function getItemSlug(item) {
  return item.variant?.product?.slug || item.slug || item.id;
}

function getItemColor(item) {
  return item.variant?.color?.name || item.color || null;
}

function getItemSize(item) {
  return item.variant?.size?.name || item.size || null;
}

function getItemPrice(item) {
  return Number(item.unit_price) || Number(item.price) || 0;
}

function getItemQty(item) {
  return Number(item.qty) || Number(item.quantity) || 0;
}

function getItemSubtotal(item) {
  return getItemPrice(item) * getItemQty(item);
}

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { toasts, show: showToast, remove } = useToast();

  const fetchOrder = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await orderService.getOrder(id);
      setOrder(res?.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleConfirmCancel = async () => {
    if (cancelling) return; // guard: never send a duplicate PATCH
    setCancelling(true);
    setCancelError(null);
    try {
      await orderService.cancelOrder(id);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to cancel order.';
      setCancelError(msg);
      showToast(msg);
      setCancelling(false);
      return; // keep the modal open so the customer can retry
    }
    setCancelling(false);
    setConfirmOpen(false);
    await fetchOrder();
    showToast('Order cancelled successfully.');
  };

  if (loading) {
    return (
      <AccountLayout>
        <Loading />
      </AccountLayout>
    );
  }

  if (error && !order) {
    return (
      <AccountLayout>
        <div className="mt-8 text-center">
          <AlertCircle size={48} className="mx-auto text-neutral-300" />
          <h2 className="mt-4 font-sans text-xl font-bold text-neutral-900">
            Failed to load order
          </h2>
          <p className="mt-2 text-sm text-neutral-500">{error}</p>
          <Link
            to="/account/orders"
            className="mt-6 inline-block text-xs font-bold uppercase tracking-widest text-neutral-900 hover:text-neutral-500"
          >
            ← Back to Orders
          </Link>
        </div>
      </AccountLayout>
    );
  }

  if (!order) return <NotFound />;

  const items = getOrderItems(order);
  const orderPayments = Array.isArray(order.payments) ? order.payments : [];
  // KHQR orders carry a Bakong payment record; COD orders have none.
  const isKhqrOrder = orderPayments.some((p) => p.method === 'bakong');
  const isPaid = normalizeStatus(order.payment_status) === 'paid';
  const isCancelled = normalizeStatus(order.status) === 'cancelled';
  const khqrPaymentExpired =
    isKhqrOrder &&
    isCancelled &&
    !isPaid &&
    orderPayments.some((p) => p.method === 'bakong' && p.status !== 'completed');
  // Business rule: KHQR orders are never manually cancellable — the backend
  // auto-cancels them (and restores stock) when the payment window expires.
  const canCancel =
    normalizeStatus(order.status) === 'pending' && !isKhqrOrder && !isPaid;

  return (
    <AccountLayout>
      <BackButton />
      <nav className="mb-6 flex items-center gap-2 text-sm text-neutral-500" aria-label="Breadcrumb">
        <Link to="/account/orders" className="hover:text-black">Orders</Link>
        <ChevronRight size={12} />
        <span className="text-neutral-900">#{order.id}</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-sans text-3xl font-bold text-neutral-900">#{order.id}</h2>
          <p className="mt-1.5 text-base text-neutral-500">
            Placed on {formatDate(order.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <OrderStatusBadge status={order.status} className="text-sm px-3 py-1" />
          {order.payment_status && (
            <span className="text-sm text-neutral-500">
              Payment: {order.payment_status}
            </span>
          )}
        </div>
      </div>

      {cancelError && (
        <div className="mt-4 flex items-start gap-3 border border-red-200 bg-red-50 px-6 py-5">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-500" />
          <p className="text-sm text-red-700">{cancelError}</p>
        </div>
      )}

      {/* KHQR pending — waiting for payment, no manual cancellation */}
      {isKhqrOrder && normalizeStatus(order.status) === 'pending' && !isPaid && (
        <div className="mt-4 border border-amber-200 bg-amber-50 px-6 py-5">
          <p className="text-sm font-semibold text-amber-800">
            Payment Pending — Waiting for KHQR payment
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber-700">
            This KHQR payment order cannot be cancelled manually. If payment is
            not completed before the payment timer expires, the order is
            cancelled automatically and the stock is released.
          </p>
        </div>
      )}

      {/* KHQR auto-cancelled because the payment window expired */}
      {khqrPaymentExpired && (
        <div className="mt-4 border border-neutral-200 bg-neutral-50 px-6 py-5">
          <p className="text-sm font-semibold text-neutral-800">
            Payment expired
          </p>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600">
            This order was cancelled automatically because the KHQR payment was
            not completed before the payment timer expired. No payment was
            received.
          </p>
        </div>
      )}

      {/* Order Info */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <div className="border border-neutral-200 bg-white p-6">
          <h3 className="mb-3 font-sans text-xs font-bold uppercase tracking-widest text-neutral-500">
            Order Type
          </h3>
          <p className="text-base text-neutral-700 capitalize">{order.order_type || '—'}</p>
        </div>
        <div className="border border-neutral-200 bg-white p-6">
          <h3 className="mb-3 font-sans text-xs font-bold uppercase tracking-widest text-neutral-500">
            Payment Status
          </h3>
          <p className="text-base text-neutral-700 capitalize">{order.payment_status || '—'}</p>
        </div>
      </div>

      {/* Shipping */}
      <div className="mt-6 border border-neutral-200 bg-white p-6">
        <h3 className="mb-4 font-sans text-xs font-bold uppercase tracking-widest text-neutral-500">
          Shipping
        </h3>
        <div className="space-y-2 text-base text-neutral-700">
          {order.receiver_phone && (
            <p><span className="font-semibold">Phone:</span> {order.receiver_phone}</p>
          )}
          {order.shipping_address && (
            <p><span className="font-semibold">Address:</span> {order.shipping_address}</p>
          )}
          {order.note && (
            <p><span className="font-semibold">Note:</span> {order.note}</p>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="mt-6 border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-8 py-5">
          <h3 className="font-sans text-sm font-bold uppercase tracking-widest text-neutral-500">
            Items ({items.length})
          </h3>
        </div>
        <div className="divide-y divide-neutral-100">
          {items.map((item, idx) => {
            const slug = getItemSlug(item);
            const productLink = slug ? `/${slug}` : '#';

            return (
              <div key={item.id || idx} className="flex gap-5 px-8 py-5">
                <Link to={productLink} className="block h-24 w-20 shrink-0 overflow-hidden bg-white">
                  <img
                    src={getItemImage(item)}
                    alt={getItemName(item)}
                    className="h-full w-full object-contain"
                  />
                </Link>
                <div className="flex flex-1 items-center justify-between gap-4">
                  <div>
                    <Link to={productLink} className="font-sans text-base font-bold text-neutral-900 hover:underline">
                      {getItemName(item)}
                    </Link>
                    <p className="mt-1 text-sm text-neutral-500">
                      {getItemSize(item) && `Size: ${getItemSize(item)}`}
                      {getItemColor(item) && ` · ${getItemColor(item)}`}
                      {' × '}
                      {getItemQty(item)}
                    </p>
                  </div>
                  <p className="text-base font-bold text-neutral-900">
                    {formatPrice(getItemSubtotal(item))}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary */}
      <div className="mt-6 border border-neutral-200 bg-white p-6">
        <h3 className="mb-4 font-sans text-xs font-bold uppercase tracking-widest text-neutral-500">
          Summary
        </h3>
        <div className="space-y-3 text-base">
          {order.total_amount != null && (
            <div className="flex justify-between">
              <span className="text-neutral-600">Total</span>
              <span className="font-semibold text-neutral-900">{formatPrice(order.total_amount)}</span>
            </div>
          )}
          {order.discount_amount != null && Number(order.discount_amount) > 0 && (
            <div className="flex justify-between">
              <span className="text-neutral-600">Discount</span>
              <span className="font-semibold text-accent">-{formatPrice(order.discount_amount)}</span>
            </div>
          )}
          {order.tax_amount != null && (
            <div className="flex justify-between">
              <span className="text-neutral-600">Tax</span>
              <span className="font-semibold text-neutral-900">{formatPrice(order.tax_amount)}</span>
            </div>
          )}
          {order.net_amount != null && (
            <div className="flex justify-between border-t border-neutral-200 pt-3 text-lg font-bold text-neutral-900">
              <span>Net Amount</span>
              <span>{formatPrice(order.net_amount)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Cancel — opens the confirmation modal; the API call happens only on confirm */}
      {canCancel && (
        <div className="mt-6">
          <button
            onClick={() => setConfirmOpen(true)}
            disabled={cancelling}
            className="inline-flex items-center gap-2 border border-red-300 px-6 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:pointer-events-none disabled:opacity-50"
          >
            Cancel Order
          </button>

          <ConfirmModal
            open={confirmOpen}
            onClose={() => { if (!cancelling) setConfirmOpen(false); }}
            onConfirm={handleConfirmCancel}
            title="Cancel this order?"
            message="Are you sure you want to cancel this order? This action cannot be undone."
            cancelLabel="Keep Order"
            confirmLabel="Yes, Cancel Order"
            loadingLabel="Cancelling..."
            loading={cancelling}
            destructive
          />
        </div>
      )}

      <div className="mt-8">
        <Link
          to="/account/orders"
          className="text-xs font-bold uppercase tracking-widest text-neutral-900 hover:text-accent"
        >
          ← Back to Orders
        </Link>
      </div>

      <Toast toasts={toasts} onRemove={remove} />
    </AccountLayout>
  );
}

function normalizeStatus(status) {
  return (status || '').toLowerCase();
}
