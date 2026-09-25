import { useState, useEffect, useCallback, useRef } from 'react';
import { Package, DollarSign, BarChart3 } from 'lucide-react';
import Card from '../../../components/admin/common/Card';
import AdminButton from '../../../components/admin/common/AdminButton';
import ExportPdfButton from '../../../components/admin/common/ExportPdfButton';
import AdminLoading from '../../../components/common/Loading';
import Pagination from '../../../components/common/Pagination';
import { reportService } from '../../../services/admin/reportService';
import { formatPrice } from '../../../utils/formatPrice';

const PERIODS = [
  { label: 'Today', value: 'today' },
  { label: 'This Week', value: 'week' },
  { label: 'This Month', value: 'month' },
  { label: 'Custom Date Range', value: 'custom' },
];

const TABS = [
  { key: 'best', label: 'Best Sellers' },
  { key: 'worst', label: 'Worst Sellers' },
  { key: 'out_of_stock', label: 'Out of Stock' },
];

const EMPTY_MESSAGES = {
  best: 'No product sales in the selected date range.',
  worst: 'No products available for this period.',
  out_of_stock: 'No products are currently out of stock.',
};

const toDateInput = (date) => {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const defaultCustomStart = () => {
  const d = new Date();
  d.setDate(d.getDate() - 29);
  return toDateInput(d);
};

export default function ProductReport() {
  const [period, setPeriod] = useState('month');
  const [customStart, setCustomStart] = useState(defaultCustomStart);
  const [customEnd, setCustomEnd] = useState(() => toDateInput(new Date()));
  const [tab, setTab] = useState('best');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const fetchReport = useCallback(
    async (nextPage = 1, nextTab = tab, nextPeriod = period) => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      try {
        const params = {
          period: nextPeriod,
          tab: nextTab,
          page: nextPage,
          per_page: 10,
        };
        if (nextPeriod === 'custom') {
          if (!customStart || !customEnd) {
            setLoading(false);
            return;
          }
          params.start_date = customStart;
          params.end_date = customEnd;
        }

        const result = await reportService.getProductReport(params, controller.signal);
        if (!controller.signal.aborted) {
          setData(result);
          setPage(nextPage);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err?.response?.data?.message || 'Failed to load product report.');
          setData(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [tab, period, customStart, customEnd]
  );

  useEffect(() => {
    fetchReport(1, tab, period);
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, tab, customStart, customEnd]);

  const handlePeriodChange = (value) => {
    setPeriod(value);
    setPage(1);
  };

  const handleTabChange = (key) => {
    setTab(key);
    setPage(1);
  };

  const handleGoToPage = (nextPage) => {
    fetchReport(nextPage, tab, period);
  };

  const handleExportPdf = useCallback(async () => {
    const params = { period, tab };
    if (period === 'custom') {
      if (!customStart || !customEnd) return;
      params.start_date = customStart;
      params.end_date = customEnd;
    }
    await reportService.exportProductReportPdf(params);
  }, [period, tab, customStart, customEnd]);

  const summary = data?.summary || {};
  const paginator = data?.products || {};
  const products = paginator.data || [];
  const lastPage = paginator.last_page || 1;
  const total = paginator.total || 0;
  const from = paginator.from || 0;
  const to = paginator.to || 0;

  const kpis = [
    {
      label: 'Total Products Sold',
      value: Number(summary.total_units_sold || 0).toLocaleString(),
      icon: Package,
      note: 'Units in selected range',
    },
    {
      label: 'Total Revenue',
      value: formatPrice(summary.total_revenue || 0),
      icon: DollarSign,
      note: 'Product sales (excl. cancelled)',
    },
    {
      label: 'Top Performing Category',
      value: summary.top_category?.name || '—',
      icon: BarChart3,
      note: summary.top_category
        ? `${formatPrice(summary.top_category.revenue)} · ${summary.top_category.units} units`
        : 'No sales in range',
    },
  ];

  const showLoading = loading && !data;

  if (showLoading) return <AdminLoading />;

  if (error && !data) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-sans text-2xl font-bold text-neutral-900">Product Report</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Sales performance, best/worst sellers, and stock status.
          </p>
        </div>
        <div className="rounded-lg border border-admin-border bg-admin-card p-8 text-center">
          <p className="text-sm text-red-500" role="alert">{error}</p>
          <AdminButton
            variant="primary"
            className="mt-4"
            onClick={() => fetchReport(page, tab, period)}
          >
            Retry
          </AdminButton>
        </div>
      </div>
    );
  }

  const isOutOfStock = tab === 'out_of_stock';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-2xl font-bold text-neutral-900">Product Report</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Sales performance, best/worst sellers, and stock status
          {data?.range_label ? ` · ${data.range_label}` : ''}
        </p>
      </div>

      {/* Date range filter */}
      <div className="flex flex-col gap-3 rounded-lg border border-admin-border bg-admin-card p-4 shadow-sm sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => handlePeriodChange(p.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                period === p.value
                  ? 'bg-[#25A9EB] text-white'
                  : 'bg-admin-card text-neutral-500 hover:bg-neutral-100'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="pr-start"
                className="mb-1 block text-xs font-medium text-neutral-500"
              >
                From Date
              </label>
              <input
                id="pr-start"
                type="date"
                value={customStart}
                max={customEnd}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-md border border-admin-border bg-white px-3 py-1.5 text-sm text-neutral-800 outline-none focus:border-[#25A9EB]"
              />
            </div>
            <div>
              <label
                htmlFor="pr-end"
                className="mb-1 block text-xs font-medium text-neutral-500"
              >
                To Date
              </label>
              <input
                id="pr-end"
                type="date"
                value={customEnd}
                min={customStart}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-md border border-admin-border bg-white px-3 py-1.5 text-sm text-neutral-800 outline-none focus:border-[#25A9EB]"
              />
            </div>
            {(!customStart || !customEnd) && (
              <p className="text-xs text-red-500">Both dates are required.</p>
            )}
          </div>
        )}

        <div className="sm:ml-auto">
          <ExportPdfButton
            onExport={handleExportPdf}
            disabled={period === 'custom' && (!customStart || !customEnd)}
            successMessage="Product PDF downloaded"
            errorMessage="Failed to export Product PDF."
          >
            Export PDF
          </ExportPdfButton>
        </div>
      </div>

      {/* KPI summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-lg border border-admin-border bg-admin-card p-5 shadow-sm"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-100">
              <k.icon size={18} className="text-neutral-700" />
            </div>
            <p className="mt-3 font-sans text-2xl font-bold text-neutral-900">{k.value}</p>
            <p className="mt-1 text-sm text-neutral-500">{k.label}</p>
            <p className="mt-1 text-xs text-neutral-400">{k.note}</p>
          </div>
        ))}
      </div>

      {/* Best / Worst / Out of Stock tabs */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => handleTabChange(t.key)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === t.key
                ? 'bg-[#25A9EB] text-white'
                : 'bg-admin-card text-neutral-500 hover:bg-neutral-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card
        title={TABS.find((t) => t.key === tab)?.label}
        subtitle={
          isOutOfStock
            ? 'Current stock = 0'
            : tab === 'best'
              ? 'Highest units sold in selected range'
              : 'Lowest units sold (including zero sales)'
        }
        bodyClassName="overflow-x-auto"
      >
        <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 text-xs uppercase tracking-wider text-neutral-500">
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 text-right font-semibold">Units Sold</th>
                <th className="px-5 py-3 text-right font-semibold">Revenue</th>
                <th className="px-5 py-3 text-right font-semibold">Stock</th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center">
                    <p className="text-sm font-semibold text-neutral-700">No products found</p>
                    <p className="mt-1 text-sm text-neutral-400">{EMPTY_MESSAGES[tab]}</p>
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/60"
                  >
                    <td className="px-5 py-3">
                      <p className="truncate font-medium text-neutral-900">{p.name}</p>
                    </td>
                    <td className="px-5 py-3 text-neutral-500">{p.category}</td>
                    <td className="px-5 py-3 text-right font-semibold text-neutral-900">
                      {isOutOfStock ? '—' : p.units_sold}
                    </td>
                    <td className="px-5 py-3 text-right text-neutral-700">
                      {isOutOfStock ? '—' : formatPrice(p.revenue)}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-semibold ${
                        p.stock === 0 ? 'text-red-600' : 'text-neutral-900'
                      }`}
                    >
                      {p.stock}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Pagination */}
      <div className="flex flex-col gap-3 rounded-xl border border-admin-border bg-admin-card px-5 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">
          Showing {from}&ndash;{to} of {total} products
        </p>
        <Pagination page={paginator.current_page || 1} totalPages={lastPage} onChange={handleGoToPage} />
      </div>
    </div>
  );
}
