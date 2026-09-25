import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { UserPlus, UserCheck, Receipt, Gem } from 'lucide-react';
import Card from '../../../components/admin/common/Card';
import AdminButton from '../../../components/admin/common/AdminButton';
import ExportPdfButton from '../../../components/admin/common/ExportPdfButton';
import AdminLoading from '../../../components/common/Loading';
import Pagination from '../../../components/common/Pagination';
import SearchInput from '../../../components/admin/common/SearchInput';
import { reportService } from '../../../services/admin/reportService';
import { useDebounce } from '../../../hooks/useDebounce';
import { formatPrice } from '../../../utils/formatPrice';
import { formatDate } from '../../../utils/formatDate';

const PERIODS = [
  { label: 'This Month', value: 'month' },
  { label: 'Last 30 Days', value: 'last30' },
  { label: 'This Week', value: 'week' },
  { label: 'Custom Date Range', value: 'custom' },
];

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

export default function CustomerReport() {
  const [period, setPeriod] = useState('month');
  const [customStart, setCustomStart] = useState(defaultCustomStart);
  const [customEnd, setCustomEnd] = useState(() => toDateInput(new Date()));
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const debouncedSearch = useDebounce(search, 350);

  const filterKey = useMemo(
    () =>
      JSON.stringify({
        period,
        customStart: period === 'custom' ? customStart : '',
        customEnd: period === 'custom' ? customEnd : '',
        search: debouncedSearch.trim(),
      }),
    [period, customStart, customEnd, debouncedSearch]
  );

  const buildParams = useCallback(
    (nextPage, overrideFilterKey) => {
      let filters;
      try {
        filters = JSON.parse(overrideFilterKey ?? filterKey);
      } catch {
        filters = { period };
      }

      const activePeriod = filters.period || period;
      const params = {
        period: activePeriod,
        page: nextPage,
        per_page: 10,
        ...(filters.search ? { search: filters.search } : {}),
      };

      if (activePeriod === 'custom') {
        if (!filters.customStart || !filters.customEnd) return null;
        params.start_date = filters.customStart;
        params.end_date = filters.customEnd;
      }

      return params;
    },
    [filterKey, period]
  );

  const fetchReport = useCallback(
    async (nextPage = 1, overrideFilterKey) => {
      const params = buildParams(nextPage, overrideFilterKey);
      if (!params) {
        setLoading(false);
        return;
      }

      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      try {
        const result = await reportService.getTopCustomers(params, controller.signal);
        if (!controller.signal.aborted) {
          setData(result);
          setPage(nextPage);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err?.response?.data?.message || 'Failed to load customer report.');
          setData(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [buildParams]
  );

  useEffect(() => {
    fetchReport(1, filterKey);
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  const handlePeriodChange = (value) => {
    setPeriod(value);
    setPage(1);
  };

  const handleGoToPage = (nextPage) => {
    fetchReport(nextPage, filterKey);
  };

  const handleExportPdf = useCallback(async () => {
    const params = { period };
    if (period === 'custom') {
      if (!customStart || !customEnd) return;
      params.start_date = customStart;
      params.end_date = customEnd;
    }
    if (debouncedSearch.trim()) {
      params.search = debouncedSearch.trim();
    }
    await reportService.exportCustomerReportPdf(params);
  }, [period, customStart, customEnd, debouncedSearch]);

  const summary = data?.summary || {};
  const growth = data?.growth || [];
  const paginator = data?.customers || {};
  const customers = paginator.data || [];
  const lastPage = paginator.last_page || 1;
  const total = paginator.total || 0;
  const from = paginator.from || 0;
  const to = paginator.to || 0;

  const hasActiveSearch = Boolean(debouncedSearch.trim());

  const kpis = [
    {
      label: 'New Customers',
      value: (summary.new_customers ?? 0).toLocaleString(),
      icon: UserPlus,
      note: 'Registered in selected range',
    },
    {
      label: 'Returning Customers',
      value: (summary.returning_customers ?? 0).toLocaleString(),
      icon: UserCheck,
      note: 'Ordered in range with prior history',
    },
    {
      label: 'Avg. Order Value',
      value: summary.avg_order_value != null ? formatPrice(summary.avg_order_value) : formatPrice(0),
      icon: Receipt,
      note: `${(summary.total_orders ?? 0).toLocaleString()} valid orders · excl. cancelled`,
    },
    {
      label: 'Customer LTV',
      value: summary.ltv_available ? formatPrice(summary.ltv) : '—',
      icon: Gem,
      note: summary.ltv_available
        ? 'Historical revenue per buyer'
        : summary.ltv_note || 'No reliable order history',
    },
  ];

  const showLoading = loading && !data;

  if (showLoading) return <AdminLoading />;

  if (error && !data) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-sans text-2xl font-bold text-neutral-900">Customer Report</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Customer acquisition, growth, and spending insights.
          </p>
        </div>
        <div className="rounded-lg border border-admin-border bg-admin-card p-8 text-center">
          <p className="text-sm text-red-500" role="alert">{error}</p>
          <AdminButton
            variant="primary"
            className="mt-4"
            onClick={() => fetchReport(page, filterKey)}
          >
            Retry
          </AdminButton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-2xl font-bold text-neutral-900">Customer Report</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Customer acquisition, growth, and spending insights
          {data?.range_label ? ` · ${data.range_label}` : ''}
          {data?.start_date && data?.end_date
            ? ` (${data.start_date} → ${data.end_date})`
            : ''}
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
                htmlFor="cr-start"
                className="mb-1 block text-xs font-medium text-neutral-500"
              >
                From Date
              </label>
              <input
                id="cr-start"
                type="date"
                value={customStart}
                max={customEnd}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-md border border-admin-border bg-white px-3 py-1.5 text-sm text-neutral-800 outline-none focus:border-[#25A9EB]"
              />
            </div>
            <div>
              <label
                htmlFor="cr-end"
                className="mb-1 block text-xs font-medium text-neutral-500"
              >
                To Date
              </label>
              <input
                id="cr-end"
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
            successMessage="Customer PDF downloaded"
            errorMessage="Failed to export Customer PDF."
          >
            Export PDF
          </ExportPdfButton>
        </div>
      </div>

      <SearchInput
        id="cr-search-input"
        value={search}
        onChange={setSearch}
        onCommit={() => setSearch(search)}
        placeholder="Search by name or email..."
        className="max-w-md"
      />

      {loading && data && (
        <div className="rounded-lg border border-admin-border bg-admin-card px-4 py-2 text-xs text-neutral-500">
          Updating…
        </div>
      )}

      {error && data && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-600" role="alert">
          {error}
        </div>
      )}

      {/* KPI cards */}
      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 ${loading ? 'opacity-60' : ''}`}>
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

      {/* Customer Growth Chart */}
      <Card
        title="Customer Growth"
        subtitle={`New registrations · ${data?.range_label || 'selected range'}`}
        bodyClassName="p-5"
      >
        <div className={`h-72 w-full ${loading ? 'opacity-60' : ''}`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={growth} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="#f0f0f0" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: '#9ca3af' }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 12, fill: '#9ca3af' }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                formatter={(value) => [value, 'New Customers']}
                labelFormatter={(label) => `Date: ${label}`}
                contentStyle={{ borderRadius: 8, border: '1px solid #e5e5e5', fontSize: 13 }}
              />
              <Line
                type="monotone"
                dataKey="new_customers"
                stroke="#25A9EB"
                strokeWidth={2}
                dot={{ r: 3, fill: '#25A9EB' }}
                activeDot={{ r: 5 }}
                name="New Customers"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        {growth.length === 0 && (
          <p className="mt-2 text-center text-sm text-neutral-500">
            No growth data for this period.
          </p>
        )}
      </Card>

      {/* Top Customers table */}
      <Card
        title="Top Customers"
        subtitle={
          hasActiveSearch
            ? `Matching search · page ${paginator.current_page || 1}`
            : `By spending in range · ${formatPrice(summary.total_revenue || 0)} revenue`
        }
        bodyClassName="overflow-x-auto"
      >
        <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 text-xs uppercase tracking-wider text-neutral-500">
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-5 py-3 font-semibold">Joined</th>
                <th className="px-5 py-3 text-right font-semibold">Orders</th>
                <th className="px-5 py-3 text-right font-semibold">Total Spent</th>
                <th className="px-5 py-3 text-right font-semibold">AOV</th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center">
                    <p className="text-sm font-semibold text-neutral-700">No customers found</p>
                    <p className="mt-1 text-sm text-neutral-400">
                      {hasActiveSearch
                        ? 'No customers match the current search.'
                        : 'No customers placed orders in the selected date range.'}
                    </p>
                    {hasActiveSearch && (
                      <p className="mt-1 text-xs text-neutral-400">
                        Try clearing or changing the search term.
                      </p>
                    )}
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/60"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white">
                          {(c.name || '')
                            .split(' ')
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-neutral-900">{c.name}</p>
                          <p className="truncate text-xs text-neutral-400">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-neutral-500">{formatDate(c.joined)}</td>
                    <td className="px-5 py-3 text-right font-semibold text-neutral-900">
                      {c.orders}
                    </td>
                    <td className="px-5 py-3 text-right text-neutral-700">
                      {formatPrice(c.totalSpent)}
                    </td>
                    <td className="px-5 py-3 text-right text-neutral-700">
                      {formatPrice(c.averageOrderValue || 0)}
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
          Showing {from}&ndash;{to} of {total} customers
        </p>
        <Pagination
          page={paginator.current_page || 1}
          totalPages={lastPage}
          onChange={handleGoToPage}
        />
      </div>
    </div>
  );
}
