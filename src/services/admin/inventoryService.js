import { createApiClient } from '../../utils/createApiClient';

const api = createApiClient();

const DEFAULT_SUMMARY = {
  total_variants: 0,
  total_units: 0,
  total_inventory_value: 0,
  total_selling_value: 0,
};

function extractPagination(response, key) {
  const paginator = response?.data?.[key];
  if (!paginator) {
    return {
      items: [],
      pagination: {
        currentPage: 1,
        lastPage: 1,
        perPage: 10,
        total: 0,
        from: 0,
        to: 0,
      },
      summary: response?.data?.summary || DEFAULT_SUMMARY,
    };
  }
  return {
    items: paginator.data || [],
    pagination: {
      currentPage: paginator.current_page || 1,
      lastPage: paginator.last_page || 1,
      perPage: Number(paginator.per_page) || 10,
      total: paginator.total || 0,
      from: paginator.from || 0,
      to: paginator.to || 0,
    },
    summary: response?.data?.summary || DEFAULT_SUMMARY,
  };
}

export const inventoryService = {
  async getAll(params = {}, signal) {
    const { data } = await api.get('/v1/admin/inventory', { params, signal });
    return extractPagination(data, 'inventory');
  },

  async getLowStock(params = {}, signal) {
    const { data } = await api.get('/v1/admin/inventory/low-stock', { params, signal });
    return extractPagination(data, 'inventory');
  },

  async updateStock(id, stock) {
    const { data } = await api.patch(`/v1/admin/inventory/${id}/stock`, { stock });
    return data?.data?.variant || null;
  },
};

export default inventoryService;
