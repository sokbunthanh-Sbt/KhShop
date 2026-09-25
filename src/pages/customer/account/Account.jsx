import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Clock,
  CheckCircle2,
  Heart,
  ShoppingBag,
  MapPin,
  ArrowRight,
  AlertCircle,
  RotateCw,
} from 'lucide-react';
import AccountLayout from './AccountLayout';
import OrderStatusBadge from '../../../components/customer/account/OrderStatusBadge';
import { orderService } from '../../../services/orderService';
import { addressService } from '../../../services/addressService';
import { formatPrice } from '../../../utils/formatPrice';
import { formatDate } from '../../../utils/formatDate';
import { useWishlist } from '../../../store/WishlistContext';
import { useCart } from '../../../store/CartContext';

const ACTIVE_STATUSES = new Set(['pending', 'processing', 'shipped']);
const COMPLETED_STATUSES = new Set(['completed', 'delivered']);

function normalizeStatus(status) {
  return (status || '').toLowerCase();
}

function getOrderItems(order) {
  if (Array.isArray(order.items)) return order.items;
  if (Array.isArray(order.order_items)) return order.order_items;
  return [];
}

function CardSkeleton() {
  return (
    <div className="flex items-center gap-4 border border-neutral-200 bg-white p-6">
      <span className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-neutral-200" />
      <div className="space-y-2">
        <div className="h-8 w-12 animate-pulse rounded bg-neutral-200" />
        <div className="h-3 w-24 animate-pulse rounded bg-neutral-200" />
      </div>
    </div>
  );
}

function RecentOrdersSkeleton() {
  return (
    <div className="divide-y divide-neutral-100">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-6 py-4">
          <div className="space-y-2">
            <div className="h-4 w-24 animate-pulse rounded bg-neutral-200" />
            <div className="h-3 w-28 animate-pulse rounded bg-neutral-200" />
          </div>
          <div className="h-6 w-20 animate-pulse rounded-full bg-neutral-200" />
          <div className="h-4 w-16 animate-pulse rounded bg-neutral-200" />
        </div>
      ))}
    </div>
  );
}

export default function Account() {
  const { wishlistCount } = useWishlist();
  const { cartCount } = useCart();
  const [orders, setOrders] = useState([]);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [addressCount, setAddressCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAddresses = useCallback(async () => {
    setAddressCount(null);
    try {
      const res = await addressService.getAll();
      setAddressCount(res?.data?.addresses?.length || 0);
    } catch {
      setAddressCount(0);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await orderService.getOrders({ per_page: 100 });
      const paginator = res?.data;
      setOrders(paginator?.data || []);
      setOrdersTotal(
        typeof paginator?.total === 'number'
          ? paginator.total
          : paginator?.data?.length || 0
      );
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load account data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    loadAddresses();
  }, [load, loadAddresses]);

  const pending = orders.filter((o) =>
    ACTIVE_STATUSES.has(normalizeStatus(o.status))
  ).length;
  const completed = orders.filter((o) =>
    COMPLETED_STATUSES.has(normalizeStatus(o.status))
  ).length;

  const cards = [
    { label: 'Total Orders', value: ordersTotal, icon: Package },
    { label: 'Pending Orders', value: pending, icon: Clock },
    { label: 'Completed Orders', value: completed, icon: CheckCircle2 },
    { label: 'Wishlist Items', value: wishlistCount, icon: Heart },
    { label: 'Cart Items', value: cartCount, icon: ShoppingBag },
    {
      label: 'Saved Addresses',
      value: addressCount === null ? '—' : addressCount,
      icon: MapPin,
    },
  ];

  const recentOrders = orders.slice(0, 3);

  return (
    <AccountLayout>
      <div className="grid gap-4 sm:grid-cols-2">
        {loading
          ? cards.map((c) => <CardSkeleton key={c.label} />)
          : cards.map((c) => (
              <div
                key={c.label}
                className="flex items-center gap-4 border border-neutral-200 bg-white p-6"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-neutral-100">
                  <c.icon size={22} className="text-neutral-700" />
                </span>
                <div>
                  <p className="font-sans text-3xl font-extrabold text-neutral-900">
                    {c.value}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">
                    {c.label}
                  </p>
                </div>
              </div>
            ))}
      </div>

      {error && (
        <div className="mt-8 flex items-start gap-3 border border-red-200 bg-red-50 px-6 py-5">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-500" />
          <div className="flex-1">
            <p className="text-base font-medium text-red-700">
              Failed to load account data
            </p>
            <p className="mt-1 text-sm text-red-600">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              load();
              loadAddresses();
            }}
            className="inline-flex shrink-0 items-center gap-1.5 border border-red-300 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-red-700 transition-colors hover:bg-red-100"
          >
            <RotateCw size={13} />
            Retry
          </button>
        </div>
      )}

      {/* Recent orders */}
      <div className="mt-10 border border-neutral-200 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">
            Recent Orders
          </p>
          <Link
            to="/account/orders"
            className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-neutral-900 hover:underline"
          >
            View All <ArrowRight size={14} />
          </Link>
        </div>

        {loading && <RecentOrdersSkeleton />}

        {!loading && !error && recentOrders.length === 0 && (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-neutral-500">No orders yet.</p>
            <Link
              to="/products"
              className="mt-3 inline-block text-xs font-bold uppercase tracking-widest text-neutral-900 hover:underline"
            >
              Start Shopping
            </Link>
          </div>
        )}

        {!loading && recentOrders.length > 0 && (
          <div className="divide-y divide-neutral-100">
            {recentOrders.map((order) => {
              const items = getOrderItems(order);
              return (
                <Link
                  key={order.id}
                  to={`/account/orders/${order.id}`}
                  className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-neutral-50"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-neutral-900">
                      #{order.id}
                    </p>
                    <p className="text-sm text-neutral-500">
                      {formatDate(order.created_at)} · {items.length}{' '}
                      {items.length === 1 ? 'item' : 'items'}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} className="shrink-0" />
                  <span className="shrink-0 font-bold text-neutral-900">
                    {formatPrice(order.total_amount)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AccountLayout>
  );
}
