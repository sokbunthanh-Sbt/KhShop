import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import SearchInput from '../../../components/admin/common/SearchInput';
import StatusBadge from '../../../components/admin/common/StatusBadge';
import AdminButton from '../../../components/admin/common/AdminButton';
import AdminLoading from '../../../components/common/Loading';
import Pagination from '../../../components/common/Pagination';
import { useLowStock } from '../../../hooks/useInventory';

export default function LowStock() {
  const {
    items,
    loading,
    error,
    pagination,
    goToPage,
    applyFilters,
  } = useLowStock();

  const [localSearch, setLocalSearch] = useState('');

  const handleSearchCommit = useCallback(() => {
    applyFilters({ search: localSearch });
  }, [localSearch, applyFilters]);

  if (loading) return <AdminLoading />;

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-sans text-2xl font-bold text-neutral-900">Low Stock Alert</h1>
          <p className="mt-1 text-sm text-neutral-500">Products running low or out of stock</p>
        </div>
        <div className="flex flex-col items-center py-16">
          <p className="text-sm text-red-600">{error}</p>
          <AdminButton variant="secondary" className="mt-4" onClick={() => applyFilters({ search: localSearch })}>
            Retry
          </AdminButton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-sans text-2xl font-bold text-neutral-900">Low Stock Alert</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Products running low or out of stock &middot; {pagination.total} variants
          </p>
        </div>
        <AdminButton to="/admin/products/create" variant="success">
          + Add Product
        </AdminButton>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-admin-border bg-admin-card p-3 shadow-sm sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2">
          <SearchInput
            value={localSearch}
            onChange={setLocalSearch}
            onCommit={handleSearchCommit}
            placeholder="Search low stock by product name or SKU..."
          />
          <AdminButton variant="primary" size="sm" onClick={handleSearchCommit}>
            <Search size={14} /> Search
          </AdminButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 text-xs text-neutral-500">
            <span className="flex h-2 w-2 rounded-full bg-amber-500" /> Low Stock
            <span className="flex h-2 w-2 rounded-full bg-red-600" /> Out of Stock
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-admin-border bg-admin-card shadow-sm">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-admin-border bg-admin-table-header">
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Product</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">SKU</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Color</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Size</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Stock</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Status</th>
                <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border-subtle">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <p className="font-medium text-neutral-700">No low stock items</p>
                    <p className="text-sm text-neutral-400">All products are sufficiently stocked.</p>
                  </td>
                </tr>
              ) : (
                items.map((i) => (
                  <tr key={`${i.id}-${i.sku}`} className="transition-colors hover:bg-admin-primary-light/20">
                    <td className="px-5 py-3.5 text-sm font-medium text-slate-900">{i.product}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-500 font-mono">{i.sku}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-600">{i.color}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-600">{i.size}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-sm font-semibold ${i.stock === 0 ? 'text-red-600' : 'text-amber-600'}`}>
                        {i.stock}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={i.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end">
                        <AdminButton variant="secondary" size="sm" to="/admin/inventory">
                          Manage
                        </AdminButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="divide-y divide-admin-border-subtle md:hidden">
          {items.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <p className="font-medium text-neutral-700">No low stock items</p>
              <p className="text-sm text-neutral-400">All products are sufficiently stocked.</p>
            </div>
          ) : (
            items.map((i) => (
              <div key={`${i.id}-${i.sku}`} className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">{i.product}</p>
                  <StatusBadge status={i.status} />
                </div>
                <p className="text-xs text-slate-400">{i.sku} &middot; {i.color} &middot; {i.size}</p>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-slate-600">{i.stock} in stock</span>
                  <Link to="/admin/inventory" className="text-sm font-semibold text-slate-700 hover:text-slate-900">
                    Manage
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-admin-border bg-admin-card px-5 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">
          Showing {pagination.from}&ndash;{pagination.to} of {pagination.total} variants
        </p>
        <Pagination page={pagination.currentPage} totalPages={pagination.lastPage} onChange={goToPage} />
      </div>
    </div>
  );
}
