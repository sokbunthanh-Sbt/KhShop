import { createApiClient } from '../../utils/createApiClient';

const api = createApiClient();

const PDF_TIMEOUT_MS = 60000;

function filenameFromDisposition(disposition, fallback) {
  if (!disposition) return fallback;
  const starMatch = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  if (starMatch?.[1]) {
    try {
      return decodeURIComponent(starMatch[1]);
    } catch {
      /* fall through */
    }
  }
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  return match?.[1] || fallback;
}

function savePdfBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

async function downloadPdf(url, params, fallbackName) {
  const response = await api.get(url, {
    params,
    responseType: 'blob',
    timeout: PDF_TIMEOUT_MS,
    headers: { Accept: 'application/pdf' },
  });
  const filename = filenameFromDisposition(
    response.headers?.['content-disposition'],
    fallbackName
  );
  savePdfBlob(response.data, filename);
  return filename;
}

export const reportService = {
  async getSalesData(period = '7days') {
    const { data } = await api.get(`/v1/admin/sale-report/data/${period}`);
    return data?.data || { revenue: 0, orders: 0, avgOrder: 0, customers: 0 };
  },

  async getSalesChart(period = '7D') {
    const { data } = await api.get(`/v1/admin/sale-report/chart/${period}`);
    return data?.data || [];
  },

  async getTopProducts() {
    const { data } = await api.get('/v1/admin/sale-report/top-products');
    return data?.data || [];
  },

  /**
   * Product Report: date-ranged summary + paginated best/worst/out-of-stock rows.
   * @param {{ period?: string, start_date?: string, end_date?: string, tab?: string, page?: number, per_page?: number }} params
   * @param {AbortSignal} [signal]
   */
  async getProductReport(params = {}, signal) {
    const query = {
      period: params.period || 'month',
      tab: params.tab || 'best',
      page: params.page || 1,
      per_page: params.per_page || 10,
      ...(params.start_date ? { start_date: params.start_date } : {}),
      ...(params.end_date ? { end_date: params.end_date } : {}),
    };
    const { data } = await api.get('/v1/admin/sale-report/product-report', { params: query, signal });
    return data?.data || null;
  },

  /**
   * Customer Report: date-ranged KPIs, growth series, paginated top customers.
   * @param {{
   *   period?: string,
   *   start_date?: string,
   *   end_date?: string,
   *   search?: string,
   *   min_orders?: number,
   *   max_orders?: number,
   *   min_spent?: number,
   *   max_spent?: number,
   *   page?: number,
   *   per_page?: number,
   * }} params
   * @param {AbortSignal} [signal]
   */
  async getTopCustomers(params = {}, signal) {
    const query = {
      period: params.period || 'month',
      page: params.page || 1,
      per_page: params.per_page || 10,
      ...(params.start_date ? { start_date: params.start_date } : {}),
      ...(params.end_date ? { end_date: params.end_date } : {}),
      ...(params.search ? { search: params.search } : {}),
      ...(params.min_orders != null && params.min_orders !== ''
        ? { min_orders: params.min_orders }
        : {}),
      ...(params.max_orders != null && params.max_orders !== ''
        ? { max_orders: params.max_orders }
        : {}),
      ...(params.min_spent != null && params.min_spent !== ''
        ? { min_spent: params.min_spent }
        : {}),
      ...(params.max_spent != null && params.max_spent !== ''
        ? { max_spent: params.max_spent }
        : {}),
    };
    const { data } = await api.get('/v1/admin/sale-report/top-customers', {
      params: query,
      signal,
    });
    return data?.data || null;
  },

  /**
   * Authoritative P&L is calculated in Laravel (same order rules as Sales Report).
   * @param {{ period?: string, start_date?: string, end_date?: string, compare?: boolean }} params
   */
  async getProfitLoss(params = {}) {
    const query = {
      period: params.period || 'month',
      ...(params.start_date ? { start_date: params.start_date } : {}),
      ...(params.end_date ? { end_date: params.end_date } : {}),
      ...(params.compare ? { compare: 1 } : {}),
    };
    const { data } = await api.get('/v1/admin/sale-report/profit-loss', { params: query });
    return data?.data || null;
  },

  /** Export Sales Report PDF with the same period/chart filters as the dashboard. */
  exportSalesPdf(params = {}) {
    const query = {
      period: params.period || '30days',
      ...(params.chart ? { chart: params.chart } : {}),
    };
    return downloadPdf(
      '/v1/admin/sale-report/export/sales',
      query,
      'khshop-sales.pdf'
    );
  },

  /** Export Profit & Loss PDF with the same period/range/compare filters. */
  exportProfitLossPdf(params = {}) {
    const query = {
      period: params.period || 'month',
      ...(params.start_date ? { start_date: params.start_date } : {}),
      ...(params.end_date ? { end_date: params.end_date } : {}),
      ...(params.compare ? { compare: 1 } : {}),
    };
    return downloadPdf(
      '/v1/admin/sale-report/export/profit-loss',
      query,
      'khshop-profit-loss.pdf'
    );
  },

  /** Export Product Report PDF (full filtered dataset for current tab/period). */
  exportProductReportPdf(params = {}) {
    const query = {
      period: params.period || 'month',
      tab: params.tab || 'best',
      ...(params.start_date ? { start_date: params.start_date } : {}),
      ...(params.end_date ? { end_date: params.end_date } : {}),
    };
    return downloadPdf(
      '/v1/admin/sale-report/export/product-report',
      query,
      'khshop-product-report.pdf'
    );
  },

  /** Export Customer Report PDF (full filtered dataset for current period/search). */
  exportCustomerReportPdf(params = {}) {
    const query = {
      period: params.period || 'month',
      ...(params.start_date ? { start_date: params.start_date } : {}),
      ...(params.end_date ? { end_date: params.end_date } : {}),
      ...(params.search ? { search: params.search } : {}),
    };
    return downloadPdf(
      '/v1/admin/sale-report/export/top-customers',
      query,
      'khshop-customer-report.pdf'
    );
  },

  async getDashboardStats() {
    const salesData = await this.getSalesData('today');
    return {
      ...salesData,
      totalCustomers: 0,
      activeCustomers: 0,
      activeOrders: 0,
      conversionRate: 0,
    };
  },

  async getOrdersSummary() {
    return { total: 0 };
  },
};

export default reportService;
