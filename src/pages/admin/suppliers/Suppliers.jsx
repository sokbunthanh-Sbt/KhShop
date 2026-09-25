import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, Eye, Search } from 'lucide-react';
import AdminButton from '../../../components/admin/common/AdminButton';
import AdminActionButtons from '../../../components/admin/common/AdminActionButtons';
import ConfirmModal from '../../../components/admin/common/ConfirmModal';
import StatusBadge from '../../../components/admin/common/StatusBadge';
import Toast from '../../../components/admin/common/Toast';
import SearchInput from '../../../components/admin/common/SearchInput';
import AdminLoading from '../../../components/common/Loading';
import Pagination from '../../../components/common/Pagination';
import useToast from '../../../hooks/useToast';
import { useSuppliers } from '../../../hooks/useSuppliers';
import { supplierService } from '../../../services/admin/supplierService';
import { useAdminAuth } from '../../../hooks/useAdminAuth';

const STATUS_FILTERS = ['all', 'active', 'inactive'];

export default function Suppliers() {
  const location = useLocation();
  const navigate = useNavigate();
  const { admin } = useAdminAuth();
  const role = admin?.role;
  const {
    suppliers,
    loading,
    error,
    pagination,
    filters,
    goToPage,
    changePerPage,
    applyFilters,
    reload,
  } = useSuppliers();

  const [localSearch, setLocalSearch] = useState(filters.search);
  const [statusFilter, setStatusFilter] = useState(filters.is_active || 'all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const { toasts, show, remove } = useToast();

  useEffect(() => {
    if (location.state?.toast) {
      show(location.state.toast);
      window.history.replaceState({}, '');
    }
  }, []);

  const handleSearchCommit = useCallback(() => {
    applyFilters({
      ...filters,
      search: localSearch,
      is_active: statusFilter,
    });
  }, [localSearch, statusFilter, filters, applyFilters]);

  const handleStatusChange = useCallback((key) => {
    setStatusFilter(key);
    applyFilters({ ...filters, is_active: key, search: localSearch });
  }, [filters, localSearch, applyFilters]);

  const handlePerPageChange = useCallback((e) => {
    changePerPage(Number(e.target.value));
  }, [changePerPage]);

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await supplierService.delete(deleteTarget.id);
      setDeleteTarget(null);
      show('Deleted successfully');
      reload();
    } catch (err) {
      show(err?.response?.data?.message || 'Failed to delete supplier');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <AdminLoading />;

  if (error) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Suppliers</h1>
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
          <p className="text-sm font-semibold text-red-700">{error}</p>
          <AdminButton variant="primary" onClick={() => applyFilters(filters)} className="mt-3">Retry</AdminButton>
        </div>
      </div>
    );
  }

  const emptyMessage = () => {
    if (localSearch || statusFilter !== 'all') return 'Try adjusting your search or filters.';
    return 'Get started by adding a supplier.';
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Suppliers</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your product suppliers &middot; {pagination.total} suppliers
          </p>
        </div>
        <AdminButton to="/admin/suppliers/create" variant="success">
          <Plus size={16} /> Add Supplier
        </AdminButton>
      </div>

      {/* Search + Status Tabs */}
      <div className="flex flex-col gap-3 rounded-xl border border-admin-border bg-admin-card p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2">
          <SearchInput
            value={localSearch}
            onChange={setLocalSearch}
            onCommit={handleSearchCommit}
            placeholder="Search suppliers by name, contact, email, or phone..."
          />
          <AdminButton variant="primary" size="sm" onClick={handleSearchCommit}>
            <Search size={14} /> Search
          </AdminButton>
        </div>
        <div className="flex gap-1.5">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => handleStatusChange(s)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === s ? 'bg-[#25A9EB] text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-admin-border bg-admin-card shadow-sm">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-admin-border bg-admin-table-header">
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Supplier Name</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Contact</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Phone</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Email</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Status</th>
                <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border-subtle">
              {suppliers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <p className="text-sm font-semibold text-slate-700">No suppliers found</p>
                    <p className="mt-1 text-sm text-slate-400">{emptyMessage()}</p>
                  </td>
                </tr>
              ) : (
                suppliers.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-admin-primary-light/20">
                    <td className="px-5 py-3.5 text-sm font-semibold text-slate-900">{s.name}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-500">{s.contact_name || <span className="text-slate-300">&mdash;</span>}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-500">{s.phone || <span className="text-slate-300">&mdash;</span>}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-500">{s.email || <span className="text-slate-300">&mdash;</span>}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={s.is_active ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => navigate(`/admin/suppliers/${s.id}`)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200"
                        >
                          <Eye size={12} /> View
                        </button>
                        <AdminActionButtons
                          onEdit={() => navigate(`/admin/suppliers/${s.id}/edit`)}
                          onDelete={role !== 'staff' ? () => setDeleteTarget(s) : undefined}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="divide-y divide-admin-border-subtle md:hidden">
          {suppliers.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <p className="text-sm font-semibold text-slate-700">No suppliers found</p>
              <p className="mt-1 text-sm text-slate-400">{emptyMessage()}</p>
            </div>
          ) : (
            suppliers.map((s) => (
              <div key={s.id} className="p-4">
                <div className="flex items-center justify-between">
                  <p className="truncate text-sm font-semibold text-slate-900">{s.name}</p>
                  <StatusBadge status={s.is_active ? 'Active' : 'Inactive'} />
                </div>
                <p className="mt-1 truncate text-xs text-slate-400">{s.email || 'No email'} &middot; {s.phone || 'No phone'}</p>
                <div className="mt-3 flex items-center justify-between">
                  <p className="truncate text-xs text-slate-500">{s.address || 'No address'}</p>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => navigate(`/admin/suppliers/${s.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200"
                    >
                      <Eye size={12} /> View
                    </button>
                    <AdminActionButtons
                      onEdit={() => navigate(`/admin/suppliers/${s.id}/edit`)}
                      onDelete={role !== 'staff' ? () => setDeleteTarget(s) : undefined}
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Per Page + Pagination */}
      <div className="flex flex-col gap-3 rounded-xl border border-admin-border bg-admin-card px-5 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">
          Showing {pagination.from}&ndash;{pagination.to} of {pagination.total} suppliers
        </p>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Per Page:</span>
            <select
              value={pagination.perPage}
              onChange={handlePerPageChange}
              className="rounded border border-gray-300 bg-admin-card-elevated px-2 py-1 text-sm text-slate-700 outline-none focus:border-[#25A9EB]"
            >
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          <Pagination page={pagination.currentPage} totalPages={pagination.lastPage} onChange={goToPage} />
        </div>
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Supplier?"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        loading={deleting}
      />

      <Toast toasts={toasts} onRemove={remove} />
    </div>
  );
}
