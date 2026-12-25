import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  IndianRupee,
  PackageX,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartCard, ChartTooltip } from '../../components/common/ChartCard';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { DashboardSkeleton } from '../../components/common/Skeleton';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { analyticsService } from '../../services/analyticsService';
import { parseApiError } from '../../utils/errorHandler';
import {
  formatCompactCurrency,
  formatCurrency,
  formatMonthLabel,
  formatNumber,
  isAnalyticsMessageOnly,
} from '../../utils/formatters';

const PIE_COLORS = ['#0F294D', '#1D4985', '#0284C7', '#059669', '#D97706', '#64748B'];

export function AnalyticsPage() {
  usePageMeta({ title: 'Analytics & Reports', isPublic: false });

  const { reportStaffAccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeReportTab, setActiveReportTab] = useState('sales');

  const [report, setReport] = useState({
    revenue: null,
    profit: null,
    topSold: [],
    monthlySales: [],
    categorySales: [],
    lowStock: [],
    outOfStock: [],
    salesAnalysis: null,
    averageOrder: null,
    completedSales: null,
    inventoryValue: null,
  });

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);

    const results = await Promise.allSettled([
      analyticsService.getRevenue(),
      analyticsService.getProfit(),
      analyticsService.getTopSold(),
      analyticsService.getMonthlySales(),
      analyticsService.getCategorySales(),
      analyticsService.getLowStock(),
      analyticsService.getOutOfStock(),
      analyticsService.getSalesAnalysis(),
      analyticsService.getAverageOrderValue(),
      analyticsService.getCompletedSales(),
      analyticsService.getInventoryValue(),
    ]);

    const firstRejected = results.find((r) => r.status === 'rejected');
    const allRejected = results.every((r) => r.status === 'rejected');
    const has403 = results.some(
      (r) => r.status === 'rejected' && r.reason?.response?.status === 403
    );

    if (has403) {
      reportStaffAccess(false);
    } else if (!allRejected) {
      reportStaffAccess(true);
    }

    if (allRejected && firstRejected) {
      setError(parseApiError(firstRejected.reason, 'Failed to fetch analytics reports.'));
      setLoading(false);
      return;
    }

    const val = (i, fallback) => (results[i].status === 'fulfilled' ? results[i].value : fallback);

    setReport({
      revenue: val(0, { revenue: null }),
      profit: val(1, { profit: null }),
      topSold: val(2, []),
      monthlySales: val(3, []),
      categorySales: val(4, []),
      lowStock: val(5, []),
      outOfStock: val(6, []),
      salesAnalysis: val(7, null),
      averageOrder: val(8, null),
      completedSales: val(9, null),
      inventoryValue: val(10, null),
    });
    setLoading(false);
  }, [reportStaffAccess]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const monthlyData = useMemo(
    () =>
      report.monthlySales.map((m) => ({
        month: formatMonthLabel(m.month),
        sales: Number(m.monthly_sales || 0),
      })),
    [report.monthlySales]
  );

  const categoryData = useMemo(
    () =>
      report.categorySales.map((c) => ({
        name: c.product__category__name || 'Uncategorized',
        sales: Number(c.category_sales || 0),
      })),
    [report.categorySales]
  );

  const topSoldData = useMemo(
    () =>
      report.topSold.map((t) => ({
        name: t.product__name,
        units: Number(t.total_sold || 0),
      })),
    [report.topSold]
  );

  const salesAnalysisValid =
    report.salesAnalysis && !isAnalyticsMessageOnly(report.salesAnalysis);
  const avgOrderValid =
    report.averageOrder && !isAnalyticsMessageOnly(report.averageOrder);
  const completedStatsValid =
    report.completedSales && !isAnalyticsMessageOnly(report.completedSales);
  const inventoryValid =
    report.inventoryValue && !isAnalyticsMessageOnly(report.inventoryValue);

  const totalRevenue = Number(
    salesAnalysisValid ? report.salesAnalysis.total_revenue : report.revenue?.revenue || 0
  );
  const totalProfit = Number(
    salesAnalysisValid ? report.salesAnalysis.total_profit : report.profit?.profit || 0
  );
  const totalCost = Number(salesAnalysisValid ? report.salesAnalysis.total_cost : 0);
  const marginPct = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0.0';

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="animate-page-enter">
        <PageHeader
          title="Analytics & Reports"
          subtitle="Revenue, profit, sales trends, and stock valuations"
        />
        <ErrorState
          message={error.message}
          isPermissionError={error.isPermissionError}
          onRetry={loadAnalytics}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Analytics & Financial Reports"
        subtitle="Comprehensive revenue attribution, product profitability, and inventory valuation metrics"
        actions={
          <button type="button" onClick={loadAnalytics} className="btn-secondary">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh Reports
          </button>
        }
      />

      {/* Financial & Operational KPIs */}
      <section aria-label="Financial summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            featured
            title="Total Revenue"
            value={formatCurrency(totalRevenue)}
            subtitle={`Total Cost Basis: ${formatCurrency(totalCost)}`}
            icon={IndianRupee}
            tone="navy"
          />
          <StatCard
            featured
            title="Total Profit"
            value={formatCurrency(totalProfit)}
            badge={`${marginPct}% margin`}
            subtitle="Gross profit across completed orders"
            icon={TrendingUp}
            tone="emerald"
          />
          <StatCard
            featured
            title="Average Order Value"
            value={
              avgOrderValid ? formatCurrency(report.averageOrder.average_order_value) : '₹0.00'
            }
            subtitle={
              avgOrderValid
                ? `${formatNumber(report.averageOrder.total_orders)} completed orders`
                : report.averageOrder?.message || 'No completed orders'
            }
            icon={ShoppingBag}
            tone="blue"
          />
          <StatCard
            featured
            title="Inventory Valuation"
            value={
              inventoryValid
                ? formatCurrency(report.inventoryValue.total_inventory_value)
                : '₹0.00'
            }
            subtitle={
              inventoryValid
                ? `${formatNumber(report.inventoryValue.total_products)} products (${formatNumber(
                    report.inventoryValue.low_stock
                  )} low stock)`
                : report.inventoryValue?.message || 'No products found'
            }
            icon={Boxes}
            tone="navy"
          />
        </div>
      </section>

      {/* Line-Item Sales Distribution */}
      <section aria-label="Line-item sales statistics" className="saas-card p-6">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Completed Line-Item Sales Statistics
            </h2>
            <p className="text-xs text-slate-500">
              Statistical distribution across completed order line items (average, max, min, standard deviation)
            </p>
          </div>
        </div>
        {!completedStatsValid ? (
          <EmptyState
            icon={BarChart3}
            title="No completed sales statistics"
            description={
              report.completedSales?.message ||
              'Complete at least one order to compute distribution metrics.'
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <p className="text-xs font-medium text-slate-500">Average Line Sale</p>
              <p className="mt-1.5 font-display text-lg font-bold text-slate-900 tabular-nums">
                {formatCurrency(report.completedSales.average_sales)}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-4">
              <p className="text-xs font-medium text-emerald-700">Maximum Line Sale</p>
              <p className="mt-1.5 font-display text-lg font-bold text-emerald-800 tabular-nums">
                {formatCurrency(report.completedSales.maximum_sales)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <p className="text-xs font-medium text-slate-500">Minimum Line Sale</p>
              <p className="mt-1.5 font-display text-lg font-bold text-slate-900 tabular-nums">
                {formatCurrency(report.completedSales.minimum_sales)}
              </p>
            </div>
            <div className="rounded-xl border border-navy-200/70 bg-navy-50/50 p-4">
              <p className="text-xs font-medium text-navy-700">Std Deviation</p>
              <p className="mt-1.5 font-display text-lg font-bold text-navy-900 tabular-nums">
                {formatCurrency(report.completedSales.sales_std)}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Monthly Sales Revenue"
          subtitle="Aggregated completed sales by month"
          metricBadge={`${monthlyData.length} month(s)`}
        >
          {monthlyData.length === 0 ? (
            <EmptyState
              title="No monthly sales"
              description="Monthly trend will populate once orders are completed."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={monthlyData}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="analyticsNavyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F294D" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0F294D" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatCompactCurrency}
                  />
                  <Tooltip
                    content={
                      <ChartTooltip
                        valueFormatter={(v) => formatCurrency(v)}
                        labelMap={{ sales: 'Monthly Sales' }}
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#0F294D"
                    strokeWidth={2.4}
                    fill="url(#analyticsNavyFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Category-Wise Sales"
          subtitle="Revenue share across product categories"
          metricBadge={`${categoryData.length} categories`}
        >
          {categoryData.length === 0 ? (
            <EmptyState
              title="No category sales"
              description="Category revenue breakdown will appear after completed sales."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="sales"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={92}
                    paddingAngle={3}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Top-Selling Products (Units)"
          subtitle="Total units sold per product"
          metricBadge={`${topSoldData.length} products`}
        >
          {topSoldData.length === 0 ? (
            <EmptyState
              title="No top-selling products"
              description="Units sold rankings appear when orders are completed."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topSoldData}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    tick={{ fontSize: 11, fill: '#334155' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#EFF4FA' }}
                    content={
                      <ChartTooltip
                        valueFormatter={(v) => `${formatNumber(v)} units`}
                        labelMap={{ units: 'Units Sold' }}
                      />
                    }
                  />
                  <Bar dataKey="units" fill="#1D4985" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Product Revenue & Profit"
          subtitle="Per-product financial performance"
          metricBadge={
            salesAnalysisValid
              ? `${(report.salesAnalysis.product_sales || []).length} items`
              : '0 items'
          }
        >
          {!salesAnalysisValid || (report.salesAnalysis.product_sales || []).length === 0 ? (
            <EmptyState
              title="No product sales analysis"
              description={report.salesAnalysis?.message || 'No completed orders found.'}
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={report.salesAnalysis.product_sales.map((item) => ({
                    name: item.product__name,
                    revenue: Number(item.revenue || 0),
                    profit: Number(item.profit || 0),
                  }))}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatCompactCurrency}
                  />
                  <Tooltip
                    cursor={{ fill: '#EFF4FA' }}
                    content={
                      <ChartTooltip
                        valueFormatter={(val) => formatCurrency(val)}
                        labelMap={{ revenue: 'Revenue', profit: 'Profit' }}
                      />
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="revenue" fill="#0F294D" radius={[5, 5, 0, 0]} name="Revenue" />
                  <Bar dataKey="profit" fill="#059669" radius={[5, 5, 0, 0]} name="Profit" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Detailed Report Tabs */}
      <section aria-label="Detailed business reports" className="saas-card overflow-hidden">
        <h2 className="sr-only">Detailed Report Tables</h2>
        <div
          role="tablist"
          aria-label="Analytics report views"
          className="flex flex-wrap items-center gap-1.5 border-b border-slate-200/80 bg-slate-50/70 px-5 py-3"
        >
          {[
            { id: 'sales', label: 'Product Sales & Profit' },
            { id: 'valuation', label: 'Inventory Valuation' },
            {
              id: 'alerts',
              label: `Stock Alerts (${report.lowStock.length + report.outOfStock.length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeReportTab === tab.id}
              onClick={() => setActiveReportTab(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeReportTab === tab.id
                  ? 'bg-navy-800 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5 sm:p-6">
          {activeReportTab === 'sales' ? (
            !salesAnalysisValid || (report.salesAnalysis.product_sales || []).length === 0 ? (
              <EmptyState
                title="No sales breakdown available"
                description={report.salesAnalysis?.message || 'No completed orders recorded yet.'}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
                  <thead className="bg-slate-50/90">
                    <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3 text-right">Revenue</th>
                      <th className="px-4 py-3 text-right">Profit</th>
                      <th className="px-4 py-3 text-right">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.salesAnalysis.product_sales.map((item) => {
                      const rev = Number(item.revenue || 0);
                      const prof = Number(item.profit || 0);
                      const pct = rev > 0 ? ((prof / rev) * 100).toFixed(1) : '0.0';
                      return (
                        <tr key={item.product__name} className="hover:bg-navy-50/35">
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {item.product__name}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-800 tabular-nums">
                            {formatCurrency(rev)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-emerald-700 tabular-nums">
                            {formatCurrency(prof)}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-600 tabular-nums">
                            {pct}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="border-t-2 border-slate-200 bg-slate-50/80 font-semibold">
                    <tr>
                      <td className="px-4 py-3 text-xs uppercase tracking-wider text-slate-600">
                        Total
                      </td>
                      <td className="px-4 py-3 text-right text-slate-900 tabular-nums">
                        {formatCurrency(totalRevenue)}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-700 tabular-nums">
                        {formatCurrency(totalProfit)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                        {marginPct}%
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )
          ) : null}

          {activeReportTab === 'valuation' ? (
            !inventoryValid || (report.inventoryValue.product_inventory || []).length === 0 ? (
              <EmptyState
                title="No inventory valuation available"
                description={report.inventoryValue?.message || 'Add products to calculate valuation.'}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
                  <thead className="bg-slate-50/90">
                    <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3 text-right">Stock Qty</th>
                      <th className="px-4 py-3 text-right">Cost Price</th>
                      <th className="px-4 py-3 text-right">Inventory Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.inventoryValue.product_inventory.map((item) => (
                      <tr key={item.name} className="hover:bg-navy-50/35">
                        <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                        <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                          {formatNumber(item.stock_quantity)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                          {formatCurrency(item.cost_price)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(item.inventory_value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-slate-200 bg-slate-50/80 font-semibold">
                    <tr>
                      <td
                        className="px-4 py-3 text-xs uppercase tracking-wider text-slate-600"
                        colSpan={3}
                      >
                        Total Inventory Cost Valuation
                      </td>
                      <td className="px-4 py-3 text-right text-navy-900 tabular-nums">
                        {formatCurrency(report.inventoryValue.total_inventory_value)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )
          ) : null}

          {activeReportTab === 'alerts' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800">
                  <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  Low-Stock Products ({report.lowStock.length})
                </h3>
                {report.lowStock.length === 0 ? (
                  <EmptyState
                    icon={CheckCircle2}
                    title="No low-stock items"
                    description="All products meet or exceed reorder thresholds."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                      <thead className="bg-slate-50">
                        <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <th className="px-4 py-2.5">Product</th>
                          <th className="px-4 py-2.5 text-right">Stock</th>
                          <th className="px-4 py-2.5 text-right">Reorder At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {report.lowStock.map((item) => (
                          <tr key={item.name} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-medium text-slate-900">{item.name}</td>
                            <td className="px-4 py-2.5 text-right font-semibold text-amber-700 tabular-nums">
                              {item.stock_quantity}
                            </td>
                            <td className="px-4 py-2.5 text-right text-slate-600 tabular-nums">
                              {item.reorder_level}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-800">
                  <PackageX className="h-4 w-4 text-rose-600" aria-hidden="true" />
                  Out-of-Stock Products ({report.outOfStock.length})
                </h3>
                {report.outOfStock.length === 0 ? (
                  <EmptyState
                    icon={CheckCircle2}
                    title="No out-of-stock items"
                    description="Every catalog item currently has stock available."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                      <thead className="bg-slate-50">
                        <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <th className="px-4 py-2.5">ID</th>
                          <th className="px-4 py-2.5">Product</th>
                          <th className="px-4 py-2.5 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {report.outOfStock.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                              #{item.id}
                            </td>
                            <td className="px-4 py-2.5 font-medium text-slate-900">{item.name}</td>
                            <td className="px-4 py-2.5 text-right">
                              <StatusBadge status="out_of_stock" />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
