import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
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
  CheckCheck,
} from 'lucide-react';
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

export default function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const rootRef = useRef(null);
  const panelRef = useRef(null);
  const buttonRef = useRef(null);
  const loadedRef = useRef(false);
  const fetchingRef = useRef(false);

  const loadCount = useCallback(async () => {
    try {
      const count = await notificationService.getUnreadCount();
      setUnreadCount(count);
    } catch {
      // silent — bell should not break navbar
    }
  }, []);

  const loadList = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoading(true);
    setLoadError(null);
    try {
      const result = await notificationService.getNotifications({ per_page: 10 });
      setItems(Array.isArray(result.notifications) ? result.notifications : []);
      setUnreadCount(result.unread_count ?? 0);
      loadedRef.current = true;
    } catch (err) {
      setLoadError(err?.response?.data?.message || 'Failed to load notifications.');
    } finally {
      fetchingRef.current = false;
      setLoading(false);
    }
  }, []);

  const updatePos = useCallback(() => {
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({ top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) });
  }, []);

  useEffect(() => {
    loadCount();
    const onFocus = () => loadCount();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadCount]);

  useEffect(() => {
    if (!open) return undefined;
    if (!loadedRef.current) loadList();
    updatePos();
    const onDocMouseDown = (e) => {
      const target = e.target;
      if (rootRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onViewportChange = () => updatePos();

    document.addEventListener('mousedown', onDocMouseDown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open, loadList, updatePos]);

  const toggleOpen = () => {
    if (!open) updatePos();
    setOpen((v) => !v);
  };

  const handleClick = async (n) => {
    if (!n.read) {
      try {
        await notificationService.markAsRead(n.id);
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // still navigate
      }
    }
    setOpen(false);
    const path = notificationPath(n);
    if (path) navigate(path);
  };

  const handleMarkAll = async () => {
    try {
      await notificationService.markAllAsRead();
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const panel = open ? createPortal(
    <div
      ref={panelRef}
      role="menu"
      style={{ top: pos.top, right: pos.right }}
      className="fixed z-[100] w-80 overflow-hidden rounded-xl border border-admin-border bg-admin-card-elevated shadow-xl shadow-black/10 sm:w-96"
    >
      <div className="flex items-center justify-between border-b border-admin-border-subtle bg-admin-surface-subtle px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">Notifications</p>
        <button
          type="button"
          onClick={handleMarkAll}
          className="flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700"
        >
          <CheckCheck size={13} /> Mark all read
        </button>
      </div>

      <div className="max-h-80 overflow-y-auto">
        {loading && items.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-slate-500">Loading…</p>
        )}
        {!loading && loadError && items.length === 0 && (
          <div className="px-4 py-6 text-center">
            <p className="text-sm text-slate-500">{loadError}</p>
            <button
              type="button"
              onClick={loadList}
              className="mt-2 text-xs font-medium text-sky-600 hover:text-sky-700"
            >
              Retry
            </button>
          </div>
        )}
        {!loading && !loadError && items.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-slate-500">No notifications</p>
        )}
        {items.map((n) => {
          const Icon = TYPE_ICONS[n.type] || Bell;
          return (
            <button
              key={n.id}
              type="button"
              role="menuitem"
              onClick={() => handleClick(n)}
              className={`flex w-full gap-3 border-b border-admin-border-subtle px-4 py-3 text-left transition-colors last:border-0 hover:bg-admin-surface-subtle ${
                n.read ? 'opacity-70' : 'bg-sky-50/50'
              }`}
            >
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  n.read ? 'bg-neutral-100 text-neutral-500' : 'bg-sky-100 text-sky-700'
                }`}
              >
                <Icon size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    {n.title}
                  </span>
                  {!n.read && (
                    <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                  )}
                </span>
                <span className="mt-0.5 block truncate text-sm text-slate-700">{n.message}</span>
                <span className="mt-1 block text-xs text-slate-400">{timeAgo(n.created_at)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="border-t border-admin-border-subtle px-4 py-2.5 text-center">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            navigate('/admin/notifications');
          }}
          className="text-xs font-medium text-sky-600 hover:text-sky-700"
        >
          View all notifications
        </button>
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Notifications"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggleOpen}
        className="relative rounded-lg p-2 text-slate-500 transition-colors hover:bg-admin-border/40 hover:text-slate-900"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-admin-danger px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
      {panel}
    </div>
  );
}
