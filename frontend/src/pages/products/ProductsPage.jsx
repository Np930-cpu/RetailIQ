import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Package,
  PackageX,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchInput } from '../../components/common/SearchInput';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProductFormModal } from '../../components/forms/ProductFormModal';
import { DataTable } from '../../components/tables/DataTable';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePagination } from '../../hooks/usePagination';
import { categoryService } from '../../services/categoryService';
import { productService } from '../../services/productService';
import { parseApiError } from '../../utils/errorHandler';
import { formatCurrency, formatNumber } from '../../utils/formatters';

function getStockStatus(product) {
  if (Number(product.stock_quantity) === 0) return 'out_of_stock';
  if (Number(product.stock_quantity) < Number(product.reorder_level)) return 'low_stock';
  return 'in_stock';
}

export function ProductsPage() {
  usePageMeta({ title: 'Products', isPublic: false });
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [activeFilter, setActiveFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodList, catList] = await Promise.all([
        productService.getAll(),
        categoryService.getAll(),
      ]);
      setProducts(prodList);
      setCategories(catList);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load products.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categoryMap = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const stockCounts = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    let active = 0;

    products.forEach((p) => {
      if (p.is_active) active += 1;
      const st = getStockStatus(p);
      if (st === 'in_stock') inStock += 1;
      else if (st === 'low_stock') lowStock += 1;
      else outOfStock += 1;
    });

    return {
      total: products.length,
      active,
      inStock,
      lowStock,
      outOfStock,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (categoryFilter !== 'all' && String(p.category) !== categoryFilter) return false;
        if (activeFilter === 'active' && !p.is_active) return false;
        if (activeFilter === 'inactive' && p.is_active) return false;
        if (stockFilter !== 'all' && getStockStatus(p) !== stockFilter) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.id - a.id);
  }, [products, search, categoryFilter, stockFilter, activeFilter]);

  const pagination = usePagination(filteredProducts, 10);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productService.remove(deleteTarget.id);
      toast.success(`Product "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to delete product.');
      toast.error(parsed.message);
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (row) => (
        <div className="min-w-[180px]">
          <Link
            to={`/products/${row.id}`}
            className="font-semibold text-slate-900 transition hover:text-navy-700"
          >
            {row.name}
          </Link>
          <p className="mt-0.5 font-mono text-xs text-slate-500">{row.sku}</p>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => {
        const cat = categoryMap.get(row.category);
        return (
          <span className="inline-flex items-center rounded-md bg-navy-50 px-2.5 py-1 text-xs font-medium text-navy-800">
            {cat ? cat.name : `Category #${row.category}`}
          </span>
        );
      },
    },
    {
      key: 'price',
      label: 'Price / Cost',
      align: 'right',
      render: (row) => (
        <div className="tabular-nums">
          <p className="font-semibold text-slate-900">{formatCurrency(row.price)}</p>
          <p className="text-xs text-slate-500">Cost: {formatCurrency(row.cost_price)}</p>
        </div>
      ),
    },
    {
      key: 'stock',
      label: 'Stock / Reorder',
      align: 'right',
      render: (row) => (
        <div className="tabular-nums">
          <p className="font-semibold text-slate-900">{formatNumber(row.stock_quantity)}</p>
          <p className="text-xs text-slate-500">Min: {formatNumber(row.reorder_level)}</p>
        </div>
      ),
    },
    {
      key: 'stock_status',
      label: 'Stock Status',
      render: (row) => <StatusBadge status={getStockStatus(row)} />,
    },
    {
      key: 'is_active',
      label: 'Catalog',
      render: (row) => <StatusBadge status={row.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            to={`/products/${row.id}`}
            title="View details"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(row);
              setModalOpen(true);
            }}
            title="Edit product"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-navy-50 hover:text-navy-700"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete product"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Product Catalog"
        subtitle="Manage SKUs, pricing, reorder thresholds, and catalog availability"
        actions={
          <>
            <button type="button" onClick={loadData} className="btn-secondary">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setModalOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          </>
        }
      />

      {/* Catalog Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Total Products"
          value={formatNumber(stockCounts.total)}
          subtitle={`${formatNumber(stockCounts.active)} active SKUs`}
          icon={Package}
          tone="navy"
          loading={loading}
        />
        <StatCard
          title="Healthy Stock"
          value={formatNumber(stockCounts.inStock)}
          subtitle="At or above reorder level"
          icon={CheckCircle2}
          tone="emerald"
          loading={loading}
        />
        <StatCard
          title="Low Stock"
          value={formatNumber(stockCounts.lowStock)}
          subtitle="Below reorder threshold"
          icon={AlertTriangle}
          tone="amber"
          loading={loading}
        />
        <StatCard
          title="Out of Stock"
          value={formatNumber(stockCounts.outOfStock)}
          subtitle="Zero units available"
          icon={PackageX}
          tone="rose"
          loading={loading}
        />
      </div>

      {/* Quick Filter Chips & Controls */}
      <div className="saas-card space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${stockCounts.total})` },
            { id: 'in_stock', label: `In Stock (${stockCounts.inStock})` },
            { id: 'low_stock', label: `Low Stock (${stockCounts.lowStock})` },
            { id: 'out_of_stock', label: `Out of Stock (${stockCounts.outOfStock})` },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => {
                setStockFilter(pill.id);
                pagination.resetPage();
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                stockFilter === pill.id
                  ? 'bg-navy-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              pagination.resetPage();
            }}
            placeholder="Search name, SKU, or description..."
          />

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              pagination.resetPage();
            }}
            className="select-control"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by active status"
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value);
              pagination.resetPage();
            }}
            className="select-control"
          >
            <option value="all">All Catalog Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={pagination.paginatedItems}
        loading={loading}
        error={error}
        onRetry={loadData}
        pagination={pagination}
        emptyTitle="No products found"
        emptyDescription="Add products to your catalog or adjust your search filters."
        emptyAction={
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setModalOpen(true);
            }}
            className="btn-primary"
          >
            <Package className="h-4 w-4" />
            Add First Product
          </button>
        }
      />

      <ProductFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        product={editingProduct}
        categories={categories}
        onSaved={loadData}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
        title="Delete Product"
        confirmLabel="Delete Product"
        variant="danger"
        message={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.sku})? Note: products referenced by existing orders or stock movements are protected and should be set to Inactive instead.`}
      />
    </div>
  );
}
