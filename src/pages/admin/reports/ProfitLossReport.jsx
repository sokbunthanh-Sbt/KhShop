import { useState, useEffect, useCallback, createElement } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Receipt,
  Wallet,
} from 'lucide-react';
import Card from '../../../components/admin/common/Card';
import ExportPdfButton from '../../../components/admin/common/ExportPdfButton';
import AdminLoading from '../../../components/common/Loading';
import { reportService } from '../../../services/admin/reportService';
import { formatPrice } from '../../../utils/formatPrice';

const periods = [
  { label: 'Today', value: 'today' },
  { label: 'Yesterday', value: 'yesterday' },
  { label: 'This Week', value: 'week' },
  { label: 'This Month', value: 'month' },
  { label: 'This Year', value: 'year' },
  { label: 'Custom Date', value: 'custom' },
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

const pctChange = (current, previous) => {
  if (previous === 0 || previous == null) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
};

function formatChange(value) {
  if (value == null || Number.isNaN(value)) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

function changeClass(value) {
  if (value == null || value === 0) return 'text-neutral-500';
  return value > 0 ? 'text-emerald-600' : 'text-red-500';
}

function SummaryCard({ label, value, icon, note, comparison }) {
  return (
    <div className="rounded-lg border border-admin-border bg-admin-card p-5 shadow-sm">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-100">
        {icon && createElement(icon, { size: 18, className: 'text-neutral-700' })}
      </div>
      <p className="mt-3 font-sans text-2xl font-bold text-neutral-900">{value}</p>
      <p className="mt-1 text-sm text-neutral-500">{label}</p>
      {note && <p className="mt-1 text-xs text-neutral-400">{note}</p>}
      {comparison && (
        <div className="mt-2 space-y-0.5 text-xs">
          <p className="text-neutral-500">Previous: {comparison.previousLabel}</p>
          <p className={`font-medium ${changeClass(comparison.change)}`}>
            Change: {formatChange(comparison.change)}
          </p>
        </div>
      )}
    </div>
  );
}

function StatementRow({ label, value, bold = false, muted = false }) {
  return (
    <div
      className={`flex items-center justify-between border-b border-admin-border-subtle px-5 py-3 last:border-0 ${
        bold ? 'bg-neutral-50/70' : ''
      }`}
    >
      <span
        className={`text-sm ${
          bold ? 'font-semibold text-neutral-900' : muted ? 'text-neutral-400' : 'text-neutral-600'
        }`}
      >
        {label}
      </span>
      <span
        className={`text-sm tabular-nums ${
          bold ? 'font-bold text-neutral-900' : muted ? 'text-neutral-400' : 'text-neutral-800'
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function StatementSection({ title, children }) {
  return (
    <div className="border-b border-admin-border-subtle last:border-0">
      <div className="border-b border-admin-border-subtle bg-admin-card px-5 py-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{title}</p>
      </div>
      {children}
    </div>
  );
}

export default function ProfitLossReport() {
  const [period, setPeriod] = useState('month');
  const [customStart, setCustomStart] = useState(defaultCustomStart);
  const [customEnd, setCustomEnd] = useState(() => toDateInput(new Date()));
  const [compare, setCompare] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const buildParams = useCallback(() => {
    const params = { period, compare };
    if (period === 'custom') {
      params.start_date = customStart;
      params.end_date = customEnd;
    }
    return params;
  }, [period, customStart, customEnd, compare]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = buildParams();
      const result = await reportService.getProfitLoss(params);
      setData(result);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load Profit & Loss report.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  const handleExportPdf = useCallback(async () => {
    await reportService.exportProfitLossPdf(buildParams());
  }, [buildParams]);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      if (!mounted) return;
      await fetchReport();
    };
    run();
    return () => { mounted = false; };
  }, [fetchReport]);

  if (loading && !data) return <AdminLoading />;

  if (error && !data) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-sans text-2xl font-bold text-neutral-900">Profit &amp; Loss Report</h1>
          <p className="mt-1 text-sm text-neutral-500">Revenue, COGS and net profit for the selected period.</p>
        </div>
        <div className="rounded-lg border border-admin-border bg-admin-card p-8 text-center">
          <p className="text-sm text-red-500" role="alert">{error}</p>
          <button
            type="button"
            onClick={fetchReport}
            className="mt-4 rounded-md bg-[#25A9EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1e93cf]"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const summary = data?.summary || {};
  const statement = data?.statement || {};
  const trend = data?.trend || [];
  const expenseBreakdown = data?.expense_breakdown || { available: false, categories: [] };
  const comparison = data?.comparison || null;
  const cogsLabel = summary.cogs_available ? undefined : 'Unavailable';
  const expensesLabel = summary.expenses_available ? undefined : 'No expense data';

  const buildComparison = (current, previous) => {
    if (!comparison || previous == null) return undefined;
    return {
      previousLabel: formatPrice(previous),
      change: pctChange(current, previous),
    };
  };

  const prev = comparison?.summary;

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatPrice(summary.revenue ?? 0),
      icon: DollarSign,
      comparison: buildComparison(summary.revenue ?? 0, prev?.revenue),
    },
    {
      label: 'COGS',
      value: summary.cogs_available ? formatPrice(summary.cogs ?? 0) : formatPrice(0),
      icon: ShoppingCart,
      note: cogsLabel,
      comparison: summary.cogs_available
        ? buildComparison(summary.cogs ?? 0, prev?.cogs_available ? prev.cogs : null)
        : undefined,
    },
    {
      label: 'Gross Profit',
      value: formatPrice(summary.gross_profit ?? 0),
      icon: TrendingUp,
      note:
        (summary.revenue ?? 0) > 0 ? `Margin ${summary.gross_margin ?? 0}%` : undefined,
      comparison: buildComparison(summary.gross_profit ?? 0, prev?.gross_profit),
    },
    {
      label: 'Operating Expenses',
      value: summary.expenses_available ? formatPrice(summary.operating_expenses ?? 0) : formatPrice(0),
      icon: Receipt,
      note: expensesLabel,
      comparison: summary.expenses_available
        ? buildComparison(summary.operating_expenses ?? 0, prev?.operating_expenses)
        : undefined,
    },
    {
      label: 'Net Profit / Loss',
      value: formatPrice(summary.net_profit ?? 0),
      icon: Wallet,
      comparison: buildComparison(summary.net_profit ?? 0, prev?.net_profit),
    },
  ];

  const money = (v) => formatPrice(v ?? 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-2xl font-bold text-neutral-900">Profit &amp; Loss Report</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Revenue, COGS and net profit
          {data?.range_label ? ` · ${data.range_label}` : ''}
          {data?.start_date && data?.end_date
            ? ` (${data.start_date} → ${data.end_date})`
            : ''}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {periods.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPeriod(p.value)}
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

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-600">
          <input
            type="checkbox"
            checked={compare}
            onChange={(e) => setCompare(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-neutral-300 accent-[#25A9EB]"
          />
          Compare
        </label>

        <ExportPdfButton
          onExport={handleExportPdf}
          disabled={period === 'custom' && (!customStart || !customEnd)}
          successMessage="Profit & Loss PDF downloaded"
          errorMessage="Failed to export Profit & Loss PDF."
          className="ml-auto"
        >
          Export PDF
        </ExportPdfButton>
      </div>

      {period === 'custom' && (
        <div className="flex flex-wrap items-end gap-4 rounded-lg border border-admin-border bg-admin-card p-4">
          <div>
            <label htmlFor="pl-start" className="mb-1 block text-xs font-medium text-neutral-500">
              Start Date
            </label>
            <input
              id="pl-start"
              type="date"
              value={customStart}
              max={customEnd}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-md border border-admin-border bg-white px-3 py-1.5 text-sm text-neutral-800 outline-none focus:border-[#25A9EB]"
            />
          </div>
          <div>
            <label htmlFor="pl-end" className="mb-1 block text-xs font-medium text-neutral-500">
              End Date
            </label>
            <input
              id="pl-end"
              type="date"
              value={customEnd}
              min={customStart}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-md border border-admin-border bg-white px-3 py-1.5 text-sm text-neutral-800 outline-none focus:border-[#25A9EB]"
            />
          </div>
          <button
            type="button"
            onClick={fetchReport}
            className="rounded-md bg-[#25A9EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1e93cf]"
          >
            Apply
          </button>
          {!customStart || !customEnd ? (
            <p className="text-xs text-red-500">Both dates are required.</p>
          ) : null}
        </div>
      )}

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

      {comparison && prev && (
        <p className="text-xs text-neutral-500">
          Comparing with previous period: {comparison.range_label} ({comparison.start_date} → {comparison.end_date})
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((k) => (
          <SummaryCard key={k.label} {...k} />
        ))}
      </div>

      {!summary.cogs_available && (
        <p className="text-xs text-amber-600">
          Product cost data is not available for all sold items — COGS and Gross Profit may be incomplete.
        </p>
      )}
      {!summary.expenses_available && (
        <p className="text-xs text-neutral-500">
          Operating expenses require an expense data source (none exists in this project yet).
        </p>
      )}

      <Card
        title="Financial Trend"
        subtitle="Revenue · COGS · Expenses · Net Profit"
        bodyClassName="p-5"
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trend} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="#f0f0f0" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: '#9ca3af' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`)}
                tick={{ fontSize: 12, fill: '#9ca3af' }}
                axisLine={false}
                tickLine={false}
                width={60}
              />
              <Tooltip
                formatter={(value, name) => [
                  `$${Number(value).toLocaleString()}`,
                  name === 'revenue'
                    ? 'Revenue'
                    : name === 'cogs'
                      ? 'COGS'
                      : name === 'expenses'
                        ? 'Expenses'
                        : 'Net Profit',
                ]}
                contentStyle={{ borderRadius: 8, border: '1px solid #e5e5e5', fontSize: 13 }}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} iconType="circle" iconSize={8} />
              <Bar dataKey="revenue" fill="#171717" radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar dataKey="cogs" fill="#a1a1aa" radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar dataKey="expenses" fill="#d4d4d8" radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar dataKey="net_profit" fill="#25A9EB" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {trend.length === 0 && (
          <p className="mt-2 text-center text-sm text-neutral-500">No sales in this period.</p>
        )}
      </Card>

      <Card
        title="Expense Breakdown"
        subtitle={expenseBreakdown.available ? 'By category' : undefined}
        bodyClassName="p-0"
      >
        {expenseBreakdown.available && (expenseBreakdown.categories || []).length > 0 ? (
          <div className="divide-y divide-admin-border-subtle">
            {expenseBreakdown.categories.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between px-5 py-3 text-sm">
                <span className="text-neutral-700">{cat.name}</span>
                <div className="flex items-center gap-4">
                  <span className="text-neutral-500">{cat.percentage ?? 0}%</span>
                  <span className="font-medium tabular-nums text-neutral-900">
                    {formatPrice(cat.amount ?? 0)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-5 py-8 text-center">
            <p className="text-sm text-neutral-500">
              {expenseBreakdown.message || 'No expense data available'}
            </p>
          </div>
        )}
      </Card>

      <Card title="Detailed P&L Statement" subtitle={data?.range_label} bodyClassName="p-0">
        <StatementSection title="Revenue">
          <StatementRow label="Gross Revenue" value={money(statement.revenue?.gross_revenue)} />
          <StatementRow label="Discounts / Coupons" value={money(statement.revenue?.discounts)} />
          <StatementRow label="Returns / Refunds" value={money(statement.revenue?.returns)} />
          <StatementRow label="Net Revenue" value={money(statement.revenue?.net_revenue)} bold />
        </StatementSection>

        <StatementSection title="Cost of Goods Sold">
          <StatementRow
            label="Product Cost / COGS"
            value={
              statement.cogs?.available
                ? money(statement.cogs.amount)
                : `${formatPrice(0)} (cost data unavailable)`
            }
            muted={!statement.cogs?.available}
          />
        </StatementSection>

        <StatementSection title="Gross Profit">
          <StatementRow label="Gross Profit" value={money(statement.gross_profit?.amount)} bold />
          <StatementRow
            label="Gross Margin %"
            value={`${statement.gross_profit?.margin ?? 0}%`}
          />
        </StatementSection>

        <StatementSection title="Operating Expenses">
          {statement.operating_expenses?.available &&
          (statement.operating_expenses.categories || []).length > 0 ? (
            statement.operating_expenses.categories.map((cat) => (
              <StatementRow key={cat.name} label={cat.name} value={money(cat.amount)} />
            ))
          ) : (
            <StatementRow
              label="Operating Expenses"
              value={`${formatPrice(0)} (no expense data available)`}
              muted
            />
          )}
          <StatementRow
            label="Total Operating Expenses"
            value={money(statement.operating_expenses?.amount)}
            bold
          />
        </StatementSection>

        <StatementSection title="Net Profit / Loss">
          <StatementRow
            label="Net Profit / Loss"
            value={money(statement.net_profit?.amount)}
            bold
          />
        </StatementSection>
      </Card>
    </div>
  );
}
