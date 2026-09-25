import { createApiClient } from '../utils/createApiClient';

const api = createApiClient();

function mapNotification(n) {
  if (!n) return null;
  return {
    id: n.id,
    type: n.type || 'generic',
    title: n.title || 'Notification',
    message: n.message || '',
    read: Boolean(n.read),
    read_at: n.read_at || null,
    created_at: n.created_at,
    order_id: n.order_id ?? null,
    product_id: n.product_id ?? null,
    variant_id: n.variant_id ?? null,
    customer_id: n.customer_id ?? null,
    status: n.status ?? null,
    stock: n.stock ?? null,
    data: n.data || {},
  };
}

export const notificationService = {
  async getNotifications(params = {}) {
    const { data } = await api.get('/v1/notifications', { params });
    const payload = data?.data || {};
    return {
      notifications: (payload.notifications || []).map(mapNotification),
      unread_count: payload.unread_count ?? 0,
      pagination: payload.pagination || null,
    };
  },

  async getUnreadCount() {
    const { data } = await api.get('/v1/notifications/unread-count');
    return data?.data?.unread_count ?? 0;
  },

  async markAsRead(id) {
    const { data } = await api.patch(`/v1/notifications/${id}/read`);
    return mapNotification(data?.data);
  },

  async markAllAsRead() {
    const { data } = await api.patch('/v1/notifications/read-all');
    return data?.data?.unread_count ?? 0;
  },

  async deleteNotification(id) {
    await api.delete(`/v1/notifications/${id}`);
    return true;
  },
};

export default notificationService;
