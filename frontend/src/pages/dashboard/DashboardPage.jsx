import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart2,
  Boxes,
  CheckCircle2,
  Clock,
  IndianRupee,
  PackageX,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Users,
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
import { customerService } from '../../services/customerService';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { parseApiError } from '../../utils/errorHandler';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatMonthLabel,
  formatNumber,
  isAnalyticsMessageOnly,
} from '../../utils/formatters';

const CHART_COLORS = ['#0F294D', '#1D4985', '#0284C7', '#059669', '#D97706', '#64748B'];

export function DashboardPage() {
  usePageMeta({ title: 'Dashboard', isPublic: false });

  const { reportStaffAccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [data, setData] = useState({
    revenue: null,
    profit: null,
    topSold: [],
    monthlySales: [],
    categorySales: [],
    lowStock: [],
    outOfStock: [],
    salesAnalysis: null,
    averageOrder: null,
    inventoryValue: null,
    products: [],
    customers: [],
    orders: [],
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setFatalError(null);
    setPermissionDenied(false);

    const calls = [
      analyticsService.getRevenue(),
      analyticsService.getProfit(),
      analyticsService.getTopSold(),
      analyticsService.getMonthlySales(),
      analyticsService.getCategorySales(),
      analyticsService.getLowStock(),
      analyticsService.getOutOfStock(),
      analyticsService.getSalesAnalysis(),
      analyticsService.getAverageOrderValue(),
      analyticsService.getInventoryValue(),
      productService.getAll(),
      customerService.getAll(),
      orderService.getAll(),
    ];

    const results = await Promise.allSettled(calls);

    const firstRejected = results.find((r) => r.status === 'rejected');
    const allRejected = results.every((r) => r.status === 'rejected');
    const any403 = results.some(
      (r) => r.status === 'rejected' && r.reason?.response?.status === 403
    );

    if (any403) {
      reportStaffAccess(false);
      setPermissionDenied(true);
    } else if (!allRejected) {
      reportStaffAccess(true);
    }

    if (allRejected && firstRejected) {
      setFatalError(parseApiError(firstRejected.reason, 'Failed to load dashboard metrics.'));
      setLoading(false);
      return;
    }

    const networkRejected = results.find((r) => r.status === 'rejected' && !r.reason?.response);
    if (networkRejected && results.filter((r) => r.status === 'fulfilled').length === 0) {
      setFatalError(parseApiError(networkRejected.reason));
      setLoading(false);
      return;
    }

    const val = (idx, fallback) =>
      results[idx].status === 'fulfilled' ? results[idx].value : fallback;

    setData({
      revenue: val(0, { revenue: null }),
      profit: val(1, { profit: null }),
      topSold: val(2, []),
      monthlySales: val(3, []),
      categorySales: val(4, []),
      lowStock: val(5, []),
      outOfStock: val(6, []),
      salesAnalysis: val(7, null),
      averageOrder: val(8, null),
      inventoryValue: val(9, null),
      products: val(10, []),
      customers: val(11, []),
      orders: val(12, []),
    });
    setLoading(false);
  }, [reportStaffAccess]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const customerMap = useMemo(() => {
    const map = new Map();
    data.customers.forEach((c) => map.set(c.id, c));
    return map;
  }, [data.customers]);

  const monthlyChartData = useMemo(
    () =>
      data.monthlySales.map((row) => ({
        month: formatMonthLabel(row.month),
        sales: Number(row.monthly_sales || 0),
      })),
    [data.monthlySales]
  );

  const categoryChartData = useMemo(
    () =>
      data.categorySales.map((row) => ({
        name: row.product__category__name || 'Uncategorized',
        sales: Number(row.category_sales || 0),
      })),
    [data.categorySales]
  );

  const productSalesChartData = useMemo(() => {
    if (!data.salesAnalysis || isAnalyticsMessageOnly(data.salesAnalysis)) return [];
    return (data.salesAnalysis.product_sales || []).slice(0, 6).map((item) => ({
      name: item.product__name,
      revenue: Number(item.revenue || 0),
      profit: Number(item.profit || 0),
    }));
  }, [data.salesAnalysis]);

  const recentOrders = useMemo(() => {
    return [...data.orders]
      .sort(
        (a, b) =>
          new Date(b.created_at || b.order_date) - new Date(a.created_at || a.order_date)
      )
      .slice(0, 6);
  }, [data.orders]);

  const maxTopSold = useMemo(() => {
    if (data.topSold.length === 0) return 1;
    return Math.max(1, ...data.topSold.slice(0, 6).map((i) => Number(i.total_sold || 0)));
  }, [data.topSold]);

  const revenueValue = Number(data.revenue?.revenue || 0);
  const profitValue = Number(data.profit?.profit || 0);
  const profitMargin = revenueValue > 0 ? ((profitValue / revenueValue) * 100).toFixed(1) : '0.0';

  const totalProductsCount =
    data.inventoryValue && !isAnalyticsMessageOnly(data.inventoryValue)
      ? data.inventoryValue.total_products
      : data.products.length;

  const totalInventoryVal =
    data.inventoryValue && !isAnalyticsMessageOnly(data.inventoryValue)
      ? data.inventoryValue.total_inventory_value
      : 0;

  const completedOrdersCount =
    data.averageOrder && !isAnalyticsMessageOnly(data.averageOrder)
      ? data.averageOrder.total_orders
      : 0;

  const avgOrderValue =
    data.averageOrder && !isAnalyticsMessageOnly(data.averageOrder)
      ? data.averageOrder.average_order_value
      : 0;

  const pendingOrdersCount = useMemo(
    () => data.orders.filter((o) => o.status === 'pending' || o.status === 'processing').length,
    [data.orders]
  );

  const healthyProductsCount = Math.max(0, totalProductsCount - data.lowStock.length);
  const stockHealthPct =
    totalProductsCount > 0 ? Math.round((healthyProductsCount / totalProductsCount) * 100) : 100;

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (fatalError) {
    return (
      <div className="animate-page-enter">
        <PageHeader title="Dashboard" subtitle="Store performance and live operational overview" />
        <ErrorState
          message={fatalError.message}
          isPermissionError={fatalError.isPermissionError}
          onRetry={loadDashboard}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Executive Overview"
        subtitle="Real-time revenue, staff order throughput, inventory alerts, and sales performance"
        actions={
          <>
            <button type="button" onClick={loadDashboard} className="btn-secondary">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
            <Link to="/orders/new" className="btn-primary">
              Create Order
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {permissionDenied ? (
        <ErrorState
          isPermissionError
          title="Staff / Admin Access Required for Business Analytics"
          message="Your account can view the Product & Category catalog, but Orders, Customers, Inventory, and Analytics APIs require Django staff (IsAdminUser) privileges."
        />
      ) : null}

      {/* Financial & Sales KPIs */}
      <section aria-label="Financial key performance indicators">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            featured
            title="Total Revenue"
            value={formatCurrency(revenueValue)}
            subtitle={`Across ${formatNumber(completedOrdersCount)} completed orders`}
            icon={IndianRupee}
            tone="navy"
          />
          <StatCard
            featured
            title="Net Profit"
            value={formatCurrency(profitValue)}
            badge={`${profitMargin}% margin`}
            subtitle="Calculated from completed order cost basis"
            icon={TrendingUp}
            tone="emerald"
          />
          <StatCard
            featured
            title="Completed Orders"
            value={formatNumber(completedOrdersCount)}
            subtitle={`Average Order Value: ${formatCurrency(avgOrderValue)}`}
            icon={CheckCircle2}
            tone="blue"
          />
          <StatCard
            featured
            title="Inventory Value"
            value={formatCurrency(totalInventoryVal)}
            subtitle={`${formatNumber(totalProductsCount)} tracked catalog products`}
            icon={Boxes}
            tone="navy"
          />
        </div>
      </section>

      {/* Operational Health Strip */}
      <section aria-label="Operational metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Average Order Value"
            value={formatCurrency(avgOrderValue)}
            subtitle={`${formatNumber(data.orders.length)} total orders recorded`}
            icon={ShoppingCart}
            tone="slate"
          />
          <StatCard
            title="Customer Directory"
            value={formatNumber(data.customers.length)}
            subtitle={`${formatNumber(data.customers.filter((c) => c.is_active).length)} active accounts`}
            icon={Users}
            tone="blue"
          />
          <StatCard
            title="Low-Stock Alerts"
            value={formatNumber(data.lowStock.length)}
            subtitle="Below product reorder threshold"
            icon={AlertTriangle}
            tone="amber"
          />
          <StatCard
            title="Out-of-Stock Items"
            value={formatNumber(data.outOfStock.length)}
            subtitle="Requires immediate stock-in"
            icon={PackageX}
            tone="rose"
          />
        </div>
      </section>

      {/* Real-Data Business Insights Strip */}
      {!permissionDenied ? (
        <section
          aria-label="Operational insights"
          className="grid grid-cols-1 gap-4 rounded-xl border border-navy-200/80 bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900 p-5 text-white shadow-card md:grid-cols-3"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sky-300">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-200">
                Gross Profit Margin
              </p>
              <p className="mt-0.5 font-display text-lg font-bold tabular-nums">
                {profitMargin}%{' '}
                <span className="text-xs font-normal text-navy-200">
                  ({formatCurrency(profitValue)} net)
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 border-t border-white/10 pt-3 md:border-l md:border-t-0 md:pl-5 md:pt-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-300">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-200">
                Pending Fulfillment
              </p>
              <p className="mt-0.5 font-display text-lg font-bold tabular-nums">
                {formatNumber(pendingOrdersCount)}{' '}
                <Link
                  to="/orders"
                  className="text-xs font-medium text-sky-300 underline-offset-2 hover:underline"
                >
                  open order(s) &rarr;
                </Link>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 border-t border-white/10 pt-3 md:border-l md:border-t-0 md:pl-5 md:pt-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-emerald-300">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-200">
                Catalog Stock Health
              </p>
              <p className="mt-0.5 font-display text-lg font-bold tabular-nums">
                {stockHealthPct}%{' '}
                <span className="text-xs font-normal text-navy-200">
                  ({formatNumber(healthyProductsCount)}/{formatNumber(totalProductsCount)} healthy)
                </span>
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Primary Charts Row */}
      {!permissionDenied ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <ChartCard
            title="Monthly Sales Trend"
            subtitle="Completed order revenue grouped by month"
            metricBadge={`${monthlyChartData.length} month(s)`}
            className="lg:col-span-2"
            action={
              <Link
                to="/analytics"
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900"
              >
                Full Report
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          >
            {monthlyChartData.length === 0 ? (
              <EmptyState
                icon={BarChart2}
                title="No monthly sales data"
                description="Completed orders will populate the monthly revenue timeline."
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={monthlyChartData}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="dashNavySales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#153868" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#153868" stopOpacity={0.01} />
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
                          valueFormatter={(val) => formatCurrency(val)}
                          labelMap={{ sales: 'Revenue' }}
                        />
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      name="Monthly Revenue"
                      stroke="#0F294D"
                      strokeWidth={2.5}
                      fill="url(#dashNavySales)"
                      activeDot={{ r: 5, fill: '#0F294D', stroke: '#fff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </ChartCard>

          <ChartCard
            title="Category Sales Breakdown"
            subtitle="Completed revenue share across categories"
            metricBadge={`${categoryChartData.length} categories`}
          >
            {categoryChartData.length === 0 ? (
              <EmptyState
                icon={Boxes}
                title="No category sales yet"
                description="Complete orders to populate category distribution."
              />
            ) : (
              <div className="flex flex-col">
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        dataKey="sales"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={54}
                        outerRadius={84}
                        paddingAngle={3}
                      >
                        {categoryChartData.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        content={
                          <ChartTooltip valueFormatter={(val) => formatCurrency(val)} />
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                  {categoryChartData.map((cat, idx) => (
                    <div key={cat.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 truncate">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                        />
                        <span className="truncate font-medium text-slate-700">{cat.name}</span>
                      </div>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(cat.sales)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </ChartCard>
        </div>
      ) : null}

      {/* Product Profitability + Top Selling */}
      {!permissionDenied ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard
            title="Product Revenue vs Profit"
            subtitle="Completed sales profitability across top catalog items"
            metricBadge={`${productSalesChartData.length} items`}
          >
            {productSalesChartData.length === 0 ? (
              <EmptyState
                title="No sales analysis available"
                description="Completed orders are required to compute product revenue and profit."
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={productSalesChartData}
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

          <ChartCard
            title="Top-Selling Products"
            subtitle="Ranked by total units sold in completed orders"
            metricBadge={`Top ${Math.min(6, data.topSold.length)}`}
            action={
              <Link
                to="/products"
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900"
              >
                Catalog
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          >
            {data.topSold.length === 0 ? (
              <EmptyState
                title="No product sales recorded"
                description="Completed orders will rank top-selling products here."
              />
            ) : (
              <div className="space-y-4">
                {data.topSold.slice(0, 6).map((item, idx) => {
                  const units = Number(item.total_sold || 0);
                  const pct = Math.round((units / maxTopSold) * 100);
                  return (
                    <div key={item.product__name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-navy-50 text-xs font-bold text-navy-800">
                            {idx + 1}
                          </span>
                          <span className="truncate font-medium text-slate-800">
                            {item.product__name}
                          </span>
                        </div>
                        <span className="ml-3 shrink-0 text-xs font-semibold text-slate-700 tabular-nums">
                          {formatNumber(units)} units
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-navy-800 to-navy-500 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ChartCard>
        </div>
      ) : null}

      {/* Recent Orders & Stock Alerts */}
      {!permissionDenied ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <ChartCard
            title="Recent Orders"
            subtitle="Latest customer orders managed by staff"
            metricBadge={`${recentOrders.length} shown`}
            className="lg:col-span-2"
            action={
              <Link
                to="/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900"
              >
                All Orders
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          >
            {recentOrders.length === 0 ? (
              <EmptyState
                title="No orders yet"
                description="Create your first staff order to start tracking retail sales."
                action={
                  <Link to="/orders/new" className="btn-primary">
                    Create Order
                  </Link>
                }
              />
            ) : (
              <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
                <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
                  <thead>
                    <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-2.5 pr-4">Order</th>
                      <th className="py-2.5 pr-4">Customer</th>
                      <th className="py-2.5 pr-4">Date</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentOrders.map((order) => {
                      const customer = customerMap.get(order.customer);
                      const customerName = customer ? customer.name : `Customer #${order.customer}`;
                      return (
                        <tr key={order.id} className="transition-colors hover:bg-navy-50/35">
                          <td className="py-3 pr-4 font-mono text-xs font-semibold text-navy-700">
                            <Link to={`/orders/${order.id}`} className="hover:underline">
                              #{order.id}
                            </Link>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold uppercase text-slate-700">
                                {customerName.slice(0, 2)}
                              </span>
                              <span className="truncate font-medium text-slate-800">
                                {customerName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-4 whitespace-nowrap text-xs text-slate-500">
                            {formatDateTime(order.order_date || order.created_at)}
                          </td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={order.status} />
                          </td>
                          <td className="py-3 text-right font-semibold text-slate-900 tabular-nums">
                            {formatCurrency(order.total)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </ChartCard>

          <ChartCard
            title="Inventory Alerts"
            subtitle="Low-stock and out-of-stock products"
            metricBadge={`${data.lowStock.length + data.outOfStock.filter((o) => !data.lowStock.some((l) => l.name === o.name)).length} alerts`}
            action={
              <Link
                to="/inventory"
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900"
              >
                Manage
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          >
            {data.lowStock.length === 0 && data.outOfStock.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="Stock levels healthy"
                description="No products are currently below their reorder threshold."
              />
            ) : (
              <div className="space-y-2.5">
                {data.outOfStock.map((item) => (
                  <div
                    key={`out-${item.id}`}
                    className="flex items-center justify-between rounded-xl border border-rose-200/80 bg-rose-50/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs font-medium text-rose-700">Out of stock (0 units)</p>
                    </div>
                    <StatusBadge status="out_of_stock" />
                  </div>
                ))}

                {data.lowStock
                  .filter((item) => Number(item.stock_quantity) > 0)
                  .map((item) => (
                    <div
                      key={`low-${item.name}`}
                      className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                        <p className="text-xs text-amber-800">
                          {item.stock_quantity} left (reorder at {item.reorder_level})
                        </p>
                      </div>
                      <StatusBadge status="low_stock" />
                    </div>
                  ))}
              </div>
            )}
          </ChartCard>
        </div>
      ) : null}
    </div>
  );
}
