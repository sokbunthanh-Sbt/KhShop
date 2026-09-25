import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ShoppingCart,
  CreditCard,
  PackageCheck,
  AlertTriangle,
  PackageX,
  UserPlus,
  PackagePlus,
  BarChart3,
  RefreshCcw,
  Trash2,
  CheckCheck,
} from 'lucide-react';
import AdminButton from '../../../components/admin/common/AdminButton';
import Toast from '../../../components/admin/common/Toast';
import useToast from '../../../hooks/useToast';
import AdminLoading from '../../../components/common/Loading';
import { notificationService } from '../../../services/notificationService';
import { timeAgo } from '../../../utils/formatDate';

const TYPE_ICONS = {
  new_order: ShoppingCart,
  payment: CreditCard,
  order_status: PackageCheck,
  low_stock: AlertTriangle,
  out_of_stock: PackageX,
  refund: RefreshCcw,
  new_customer: UserPlus,
  product: PackagePlus,
  report: BarChart3,
  generic: Bell,
};

const TABS = [
  { label: 'All', value: 'all' },
  { label: 'Unread', value: 'unread' },
];

function notificationPath(n) {
  if (n.order_id && ['new_order', 'payment', 'order_status', 'refund'].includes(n.type)) {
    return `/admin/orders/${n.order_id}`;
  }
  if (n.product_id && n.type === 'product') {
    return `/admin/products/${n.product_id}/edit`;
  }
  if (n.variant_id && ['low_stock', 'out_of_stock'].includes(n.type)) {
    return '/admin/inventory';
  }
  if (n.customer_id && n.type === 'new_customer') {
    return `/admin/customers/${n.customer_id}`;
  }
  if (n.type === 'report') {
    return '/admin/reports/sales';
  }
  return null;
}

export default function Notifications() {
  const navigate = useNavigate();
  const { toasts, show, remove } = useToast();
  const [tab, setTab] = useState('all');
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { per_page: 50 };
      if (tab === 'unread') params.unread = 1;
      const result = await notificationService.getNotifications(params);
      setItems(result.notifications);
      setUnreadCount(result.unread_count);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const handleClick = async (n) => {
    if (!n.read) {
      try {
        await notificationService.markAsRead(n.id);
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        show(err?.response?.data?.message || 'Failed to mark as read');
      }
    }
    const path = notificationPath(n);
    if (path) navigate(path);
  };

  const handleMarkAll = async () => {
    setBusy(true);
    try {
      await notificationService.markAllAsRead();
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      setUnreadCount(0);
      show('All notifications marked as read');
    } catch (err) {
      show(err?.response?.data?.message || 'Failed to mark all as read');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (e, n) => {
    e.stopPropagation();
    try {
      await notificationService.deleteNotification(n.id);
      setItems((prev) => prev.filter((x) => x.id !== n.id));
      if (!n.read) setUnreadCount((c) => Math.max(0, c - 1));
      show('Notification deleted');
    } catch (err) {
      show(err?.response?.data?.message || 'Failed to delete notification');
    }
  };

  if (loading) return <AdminLoading />;

  if (error) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notifications</h1>
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
          <p className="text-sm font-semibold text-red-700">{error}</p>
          <AdminButton variant="primary" onClick={load} className="mt-3">Retry</AdminButton>
        </div>
        <Toast toasts={toasts} onRemove={remove} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">
            {unreadCount} unread · {items.length} shown
          </p>
        </div>
        <AdminButton
          variant="secondary"
          onClick={handleMarkAll}
          disabled={busy || unreadCount === 0}
        >
          <span className="inline-flex items-center gap-1.5">
            <CheckCheck size={15} /> Mark all read
          </span>
        </AdminButton>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === t.value
                ? 'bg-[#25A9EB] text-white'
                : 'bg-admin-card text-neutral-500 hover:bg-neutral-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-admin-border bg-admin-card shadow-sm">
        {items.length === 0 && (
          <div className="px-5 py-12 text-center">
            <Bell size={28} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">
              {tab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            </p>
          </div>
        )}

        {items.map((n) => {
          const Icon = TYPE_ICONS[n.type] || Bell;
          return (
            <div
              key={n.id}
              role="button"
              tabIndex={0}
              onClick={() => handleClick(n)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleClick(n);
              }}
              className={`group flex cursor-pointer gap-3 border-b border-admin-border-subtle px-5 py-4 transition-colors last:border-0 hover:bg-admin-surface-subtle ${
                n.read ? '' : 'bg-sky-50/40'
              }`}
            >
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  n.read ? 'bg-neutral-100 text-neutral-500' : 'bg-sky-100 text-sky-700'
                }`}
              >
                <Icon size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    {n.title}
                  </span>
                  {!n.read && (
                    <span className="rounded-full bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                      Unread
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm text-slate-800">{n.message}</p>
                <p className="mt-1 text-xs text-slate-400">{timeAgo(n.created_at)}</p>
              </div>
              <button
                type="button"
                aria-label="Delete notification"
                onClick={(e) => handleDelete(e, n)}
                className="shrink-0 self-start rounded-md p-1.5 text-slate-400 opacity-0 transition-opacity hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 focus:opacity-100"
              >
                <Trash2 size={15} />
              </button>
            </div>
          );
        })}
      </div>

      <Toast toasts={toasts} onRemove={remove} />
    </div>
  );
}
