import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  History,
  IndianRupee,
  Package,
  PackageX,
  RefreshCw,
} from 'lucide-react';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchInput } from '../../components/common/SearchInput';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { StockAdjustmentModal } from '../../components/forms/StockAdjustmentModal';
import { DataTable } from '../../components/tables/DataTable';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePagination } from '../../hooks/usePagination';
import { analyticsService } from '../../services/analyticsService';
import { categoryService } from '../../services/categoryService';
import { inventoryService } from '../../services/inventoryService';
import { productService } from '../../services/productService';
import { parseApiError } from '../../utils/errorHandler';
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
  isAnalyticsMessageOnly,
} from '../../utils/formatters';

function getStockStatus(product) {
  if (Number(product.stock_quantity) === 0) return 'out_of_stock';
  if (Number(product.stock_quantity) < Number(product.reorder_level)) return 'low_stock';
  return 'in_stock';
}

export function InventoryPage() {
  usePageMeta({ title: 'Inventory', isPublic: false });
  const { reportStaffAccess } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [movements, setMovements] = useState([]);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [outStockAlerts, setOutStockAlerts] = useState([]);
  const [inventorySummary, setInventorySummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('levels');

  // Stock levels filters
  const [stockSearch, setStockSearch] = useState('');
  const [stockStatusFilter, setStockStatusFilter] = useState('all');

  // Movement history filters
  const [movSearch, setMovSearch] = useState('');
  const [movTypeFilter, setMovTypeFilter] = useState('all');
  const [movDateFrom, setMovDateFrom] = useState('');
  const [movDateTo, setMovDateTo] = useState('');

  // Modal state
  const [modalConfig, setModalConfig] = useState({ open: false, mode: 'IN', productId: '' });

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError(null);

    const results = await Promise.allSettled([
      productService.getAll(),
      categoryService.getAll(),
      inventoryService.getMovements(),
      analyticsService.getLowStock(),
      analyticsService.getOutOfStock(),
      analyticsService.getInventoryValue(),
    ]);

    const movementsRejected = results[2].status === 'rejected';
    if (movementsRejected && results[2].reason?.response?.status === 403) {
      reportStaffAccess(false);
      setError(parseApiError(results[2].reason));
      setLoading(false);
      return;
    }

    if (results.every((r) => r.status === 'rejected')) {
      setError(parseApiError(results[0].reason, 'Failed to load inventory data.'));
      setLoading(false);
      return;
    }

    reportStaffAccess(true);
    const val = (i, fallback) => (results[i].status === 'fulfilled' ? results[i].value : fallback);
    setProducts(val(0, []));
    setCategories(val(1, []));
    setMovements(val(2, []));
    setLowStockAlerts(val(3, []));
    setOutStockAlerts(val(4, []));
    setInventorySummary(val(5, null));
    setLoading(false);
  }, [reportStaffAccess]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const productMap = useMemo(() => {
    const map = new Map();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const categoryMap = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    return products
      .filter((p) => {
        if (stockStatusFilter !== 'all' && getStockStatus(p) !== stockStatusFilter) return false;
        if (!q) return true;
        return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      })
      .sort((a, b) => a.stock_quantity - b.stock_quantity);
  }, [products, stockSearch, stockStatusFilter]);

  const filteredMovements = useMemo(() => {
    const q = movSearch.trim().toLowerCase();
    return [...movements]
      .filter((m) => {
        if (movTypeFilter !== 'all' && m.movement_type !== movTypeFilter) return false;
        if (movDateFrom) {
          const itemDate = new Date(m.created_at).toISOString().slice(0, 10);
          if (itemDate < movDateFrom) return false;
        }
        if (movDateTo) {
          const itemDate = new Date(m.created_at).toISOString().slice(0, 10);
          if (itemDate > movDateTo) return false;
        }
        if (!q) return true;
        const prod = productMap.get(m.product);
        const prodName = prod?.name?.toLowerCase() || '';
        const prodSku = prod?.sku?.toLowerCase() || '';
        return (
          prodName.includes(q) ||
          prodSku.includes(q) ||
          (m.notes || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [movements, movSearch, movTypeFilter, movDateFrom, movDateTo, productMap]);

  const stockPagination = usePagination(filteredProducts, 10);
  const movPagination = usePagination(filteredMovements, 10);

  const totalInventoryVal =
    inventorySummary && !isAnalyticsMessageOnly(inventorySummary)
      ? inventorySummary.total_inventory_value
      : products.reduce(
          (acc, p) => acc + Number(p.stock_quantity || 0) * Number(p.cost_price || 0),
          0
        );

  const stockColumns = [
    {
      key: 'name',
      label: 'Product',
      render: (row) => (
        <div>
          <Link
            to={`/products/${row.id}`}
            className="font-semibold text-slate-900 transition hover:text-navy-700"
          >
            {row.name}
          </Link>
          <p className="font-mono text-xs text-slate-500">{row.sku}</p>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => (
        <span className="rounded-md bg-navy-50 px-2.5 py-1 text-xs font-medium text-navy-800">
          {categoryMap.get(row.category)?.name || `#${row.category}`}
        </span>
      ),
    },
    {
      key: 'stock_quantity',
      label: 'Current Stock',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {formatNumber(row.stock_quantity)}
        </span>
      ),
    },
    {
      key: 'reorder_level',
      label: 'Reorder At',
      align: 'right',
      render: (row) => (
        <span className="text-slate-600 tabular-nums">{formatNumber(row.reorder_level)}</span>
      ),
    },
    {
      key: 'cost_value',
      label: 'Stock Value',
      align: 'right',
      render: (row) => (
        <span className="font-medium text-slate-800 tabular-nums">
          {formatCurrency(Number(row.stock_quantity) * Number(row.cost_price))}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Alert Status',
      render: (row) => <StatusBadge status={getStockStatus(row)} />,
    },
    {
      key: 'actions',
      label: 'Adjust Stock',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setModalConfig({ open: true, mode: 'IN', productId: row.id })}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
          >
            <ArrowDownLeft className="h-3.5 w-3.5" />
            In
          </button>
          <button
            type="button"
            disabled={Number(row.stock_quantity) === 0}
            onClick={() => setModalConfig({ open: true, mode: 'OUT', productId: row.id })}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            Out
          </button>
        </div>
      ),
    },
  ];

  const movementColumns = [
    {
      key: 'created_at',
      label: 'Date & Time',
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {formatDateTime(row.created_at)}
        </span>
      ),
    },
    {
      key: 'product',
      label: 'Product',
      render: (row) => {
        const prod = productMap.get(row.product);
        return prod ? (
          <div>
            <Link
              to={`/products/${prod.id}`}
              className="font-semibold text-slate-900 transition hover:text-navy-700"
            >
              {prod.name}
            </Link>
            <p className="font-mono text-xs text-slate-500">{prod.sku}</p>
          </div>
        ) : (
          <span className="text-slate-600">Product #{row.product}</span>
        );
      },
    },
    {
      key: 'movement_type',
      label: 'Movement Type',
      render: (row) => <StatusBadge status={row.movement_type} />,
    },
    {
      key: 'quantity',
      label: 'Quantity',
      align: 'right',
      render: (row) => (
        <span
          className={`font-semibold tabular-nums ${
            row.movement_type === 'IN' ? 'text-emerald-700' : 'text-rose-700'
          }`}
        >
          {row.movement_type === 'IN' ? '+' : '-'}
          {formatNumber(row.quantity)}
        </span>
      ),
    },
    {
      key: 'notes',
      label: 'Notes',
      render: (row) => (
        <span className="text-slate-600">
          {row.notes || <span className="italic text-slate-400">No notes</span>}
        </span>
      ),
    },
  ];

  if (error) {
    return (
      <div>
        <PageHeader
          title="Inventory & Stock"
          subtitle="Stock levels, adjustments, and movement ledger"
        />
        <ErrorState
          message={error.message}
          isPermissionError={error.isPermissionError}
          onRetry={loadInventory}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Inventory & Stock Control"
        subtitle="Monitor live stock alerts, perform audited stock-in/stock-out operations, and review movement history"
        actions={
          <>
            <button type="button" onClick={loadInventory} className="btn-secondary">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setModalConfig({ open: true, mode: 'IN', productId: '' })}
              className="btn-success"
            >
              <ArrowDownLeft className="h-4 w-4" />
              Stock In
            </button>
            <button
              type="button"
              onClick={() => setModalConfig({ open: true, mode: 'OUT', productId: '' })}
              className="btn-danger"
            >
              <ArrowUpRight className="h-4 w-4" />
              Stock Out
            </button>
          </>
        }
      />

      {/* Overview Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Tracked Products"
          value={formatNumber(products.length)}
          subtitle={`${formatNumber(movements.length)} stock movements logged`}
          icon={Package}
          tone="navy"
          loading={loading}
        />
        <StatCard
          title="Inventory Valuation"
          value={formatCurrency(totalInventoryVal)}
          subtitle="Total stock cost value"
          icon={IndianRupee}
          tone="emerald"
          loading={loading}
        />
        <StatCard
          title="Low-Stock Alerts"
          value={formatNumber(lowStockAlerts.length)}
          subtitle="Below reorder threshold"
          icon={AlertTriangle}
          tone="amber"
          loading={loading}
        />
        <StatCard
          title="Out-of-Stock Alerts"
          value={formatNumber(outStockAlerts.length)}
          subtitle="Zero available units"
          icon={PackageX}
          tone="rose"
          loading={loading}
        />
      </div>

      {/* Alert Banners */}
      {!loading && (outStockAlerts.length > 0 || lowStockAlerts.length > 0) ? (
        <section aria-label="Inventory stock alerts" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {outStockAlerts.length > 0 ? (
            <div className="rounded-xl border border-rose-200/90 bg-rose-50/70 p-4 shadow-card">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-rose-800">
                  <PackageX className="h-4 w-4" aria-hidden="true" />
                  Out of Stock ({outStockAlerts.length})
                </h2>
              </div>
              <div className="space-y-2">
                {outStockAlerts.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-rose-100 bg-white px-3.5 py-2 text-xs shadow-sm"
                  >
                    <span className="font-semibold text-slate-900">{item.name}</span>
                    <button
                      type="button"
                      onClick={() => setModalConfig({ open: true, mode: 'IN', productId: item.id })}
                      className="font-semibold text-emerald-700 hover:underline"
                    >
                      + Restock
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {lowStockAlerts.length > 0 ? (
            <div className="rounded-xl border border-amber-200/90 bg-amber-50/70 p-4 shadow-card">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-amber-800">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  Low Stock ({lowStockAlerts.length})
                </h2>
              </div>
              <div className="space-y-2">
                {lowStockAlerts.slice(0, 4).map((item) => {
                  const matched = products.find((p) => p.name === item.name);
                  return (
                    <div
                      key={item.name}
                      className="flex items-center justify-between rounded-lg border border-amber-100 bg-white px-3.5 py-2 text-xs shadow-sm"
                    >
                      <span className="font-semibold text-slate-900">
                        {item.name}{' '}
                        <span className="font-normal text-amber-700">
                          ({item.stock_quantity} / min {item.reorder_level})
                        </span>
                      </span>
                      {matched ? (
                        <button
                          type="button"
                          onClick={() =>
                            setModalConfig({ open: true, mode: 'IN', productId: matched.id })
                          }
                          className="font-semibold text-emerald-700 hover:underline"
                        >
                          + Stock In
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-card">
        <button
          type="button"
          onClick={() => setActiveTab('levels')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'levels'
              ? 'bg-navy-800 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Boxes className="h-4 w-4" />
          Current Stock Levels ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('movements')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'movements'
              ? 'bg-navy-800 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <History className="h-4 w-4" />
          Stock Movement History ({movements.length})
        </button>
      </div>

      {activeTab === 'levels' ? (
        <div className="space-y-4">
          <div className="saas-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              value={stockSearch}
              onChange={(val) => {
                setStockSearch(val);
                stockPagination.resetPage();
              }}
              placeholder="Search products by name or SKU..."
              className="sm:w-80"
            />
            <select
              aria-label="Filter stock status"
              value={stockStatusFilter}
              onChange={(e) => {
                setStockStatusFilter(e.target.value);
                stockPagination.resetPage();
              }}
              className="select-control"
            >
              <option value="all">All Stock Statuses</option>
              <option value="in_stock">Healthy Stock</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>

          <DataTable
            columns={stockColumns}
            data={stockPagination.paginatedItems}
            loading={loading}
            pagination={stockPagination}
            emptyTitle="No products match your filter"
            emptyDescription="Adjust search or stock alert filter to view inventory items."
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="saas-card grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
            <SearchInput
              value={movSearch}
              onChange={(val) => {
                setMovSearch(val);
                movPagination.resetPage();
              }}
              placeholder="Search product, SKU, or notes..."
            />
            <select
              aria-label="Filter movement type"
              value={movTypeFilter}
              onChange={(e) => {
                setMovTypeFilter(e.target.value);
                movPagination.resetPage();
              }}
              className="select-control"
            >
              <option value="all">All Movement Types</option>
              <option value="IN">Stock In (IN)</option>
              <option value="OUT">Stock Out (OUT)</option>
            </select>
            <input
              type="date"
              aria-label="From date"
              value={movDateFrom}
              onChange={(e) => {
                setMovDateFrom(e.target.value);
                movPagination.resetPage();
              }}
              className="select-control"
            />
            <input
              type="date"
              aria-label="To date"
              value={movDateTo}
              onChange={(e) => {
                setMovDateTo(e.target.value);
                movPagination.resetPage();
              }}
              className="select-control"
            />
          </div>

          <DataTable
            columns={movementColumns}
            data={movPagination.paginatedItems}
            loading={loading}
            pagination={movPagination}
            emptyTitle="No stock movements found"
            emptyDescription="Stock adjustments and order completions/cancellations create movement logs here."
          />
        </div>
      )}

      <StockAdjustmentModal
        isOpen={modalConfig.open}
        onClose={() => setModalConfig({ open: false, mode: 'IN', productId: '' })}
        mode={modalConfig.mode}
        products={products}
        defaultProductId={modalConfig.productId}
        onSuccess={loadInventory}
      />
    </div>
  );
}
