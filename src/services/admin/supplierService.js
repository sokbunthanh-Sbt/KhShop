import { createApiClient } from '../../utils/createApiClient';

const api = createApiClient();

function extractPagination(response, key) {
  const paginator = response?.data?.[key];
  if (!paginator) {
    return {
      items: [],
      pagination: { currentPage: 1, lastPage: 1, perPage: 10, total: 0, from: 0, to: 0 },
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
  };
}

export const supplierService = {
  async getAll(params = {}, signal) {
    const { data } = await api.get('/v1/admin/supplier', { params, signal });
    return extractPagination(data, 'suppliers');
  },

  async getById(id) {
    const { data } = await api.get(`/v1/admin/supplier/${id}`);
    return data?.data?.supplier || null;
  },

  async create(supplierData) {
    const { data } = await api.post('/v1/admin/supplier', supplierData);
    return data?.data?.supplier;
  },

  async update(id, supplierData) {
    const { data } = await api.patch(`/v1/admin/supplier/${id}`, supplierData);
    return data?.data?.supplier;
  },

  async delete(id) {
    const { data } = await api.delete(`/v1/admin/supplier/${id}`);
    return data;
  },
};

export default supplierService;
