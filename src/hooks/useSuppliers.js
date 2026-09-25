import { useState, useEffect, useCallback, useRef } from 'react';
import { supplierService } from '../services/admin/supplierService';

const DEFAULT_PAGINATION = { currentPage: 1, lastPage: 1, perPage: 10, total: 0, from: 0, to: 0 };

export function useSuppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState(DEFAULT_PAGINATION);
  const [filters, setFilters] = useState({ search: '', is_active: 'all' });
  const abortRef = useRef(null);

  const load = useCallback(async (page = 1, perPage = 10, filterOverrides = null) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const activeFilters = filterOverrides !== null ? filterOverrides : filters;
      const params = { page, per_page: perPage };
      if (activeFilters.search) params.search = activeFilters.search;
      if (activeFilters.is_active && activeFilters.is_active !== 'all') {
        params.is_active = activeFilters.is_active === 'active' ? '1' : '0';
      }

      const result = await supplierService.getAll(params, controller.signal);
      if (!controller.signal.aborted) {
        setSuppliers(result.items);
        setPagination(result.pagination);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err?.response?.data?.message || 'Failed to load suppliers.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [filters]);

  useEffect(() => {
    load(1, DEFAULT_PAGINATION.perPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goToPage = useCallback((page) => {
    load(page, pagination.perPage);
  }, [load, pagination.perPage]);

  const changePerPage = useCallback((perPage) => {
    load(1, perPage);
  }, [load]);

  const applyFilters = useCallback((newFilters) => {
    setFilters(newFilters);
    load(1, pagination.perPage, newFilters);
  }, [load, pagination.perPage]);

  return {
    suppliers,
    loading,
    error,
    pagination,
    filters,
    reload: () => load(pagination.currentPage, pagination.perPage),
    goToPage,
    changePerPage,
    applyFilters,
  };
}
