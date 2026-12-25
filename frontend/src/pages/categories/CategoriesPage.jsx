import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, FolderTree, Layers, Pencil, Plus, RefreshCw, Trash2, XCircle } from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchInput } from '../../components/common/SearchInput';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { CategoryFormModal } from '../../components/forms/CategoryFormModal';
import { DataTable } from '../../components/tables/DataTable';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePagination } from '../../hooks/usePagination';
import { categoryService } from '../../services/categoryService';
import { productService } from '../../services/productService';
import { parseApiError } from '../../utils/errorHandler';
import { formatDate, formatNumber } from '../../utils/formatters';

export function CategoriesPage() {
  usePageMeta({ title: 'Categories', isPublic: false });
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [catList, prodList] = await Promise.all([
        categoryService.getAll(),
        productService.getAll(),
      ]);
      setCategories(catList);
      setProducts(prodList);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load categories.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const productCountMap = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      map.set(p.category, (map.get(p.category) || 0) + 1);
    });
    return map;
  }, [products]);

  const counts = useMemo(() => {
    const active = categories.filter((c) => c.is_active).length;
    return {
      total: categories.length,
      active,
      inactive: categories.length - active,
    };
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories
      .filter((cat) => {
        if (statusFilter === 'active' && !cat.is_active) return false;
        if (statusFilter === 'inactive' && cat.is_active) return false;
        if (!q) return true;
        return (
          cat.name.toLowerCase().includes(q) ||
          (cat.description || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, search, statusFilter]);

  const pagination = usePagination(filtered, 10);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryService.remove(deleteTarget.id);
      toast.success(`Category "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to delete category.');
      toast.error(parsed.message);
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Category',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.name}</p>
          <p className="font-mono text-xs text-slate-400">ID #{row.id}</p>
        </div>
      ),
    },
    {
      key: 'description',
      label: 'Description',
      render: (row) => (
        <span className="line-clamp-2 max-w-md text-slate-600">
          {row.description || <span className="italic text-slate-400">No description</span>}
        </span>
      ),
    },
    {
      key: 'products_count',
      label: 'Products',
      align: 'center',
      render: (row) => (
        <span className="inline-flex items-center rounded-md bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-800 tabular-nums">
          {productCountMap.get(row.id) || 0}
        </span>
      ),
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) => <StatusBadge status={row.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'created_at',
      label: 'Created',
      render: (row) => <span className="text-xs text-slate-500">{formatDate(row.created_at)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => {
              setEditingCategory(row);
              setFormOpen(true);
            }}
            title="Edit category"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-navy-50 hover:text-navy-700"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete category"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const linkedProductsCount = deleteTarget ? productCountMap.get(deleteTarget.id) || 0 : 0;

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Categories"
        subtitle="Manage product categories and active classification statuses"
        actions={
          <>
            <button type="button" onClick={loadData} className="btn-secondary">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingCategory(null);
                setFormOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              New Category
            </button>
          </>
        }
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Categories"
          value={formatNumber(counts.total)}
          icon={Layers}
          tone="navy"
          loading={loading}
        />
        <StatCard
          title="Active Categories"
          value={formatNumber(counts.active)}
          icon={CheckCircle2}
          tone="emerald"
          loading={loading}
        />
        <StatCard
          title="Inactive Categories"
          value={formatNumber(counts.inactive)}
          icon={XCircle}
          tone="slate"
          loading={loading}
        />
      </div>

      {/* Filter Bar */}
      <div className="saas-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val);
            pagination.resetPage();
          }}
          placeholder="Search categories by name or description..."
          className="sm:w-80"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${counts.total})` },
            { id: 'active', label: `Active (${counts.active})` },
            { id: 'inactive', label: `Inactive (${counts.inactive})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                pagination.resetPage();
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'bg-navy-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={pagination.paginatedItems}
        loading={loading}
        error={error}
        onRetry={loadData}
        pagination={pagination}
        emptyTitle="No categories found"
        emptyDescription="Create a product category to begin organizing your retail inventory."
        emptyAction={
          <button
            type="button"
            onClick={() => {
              setEditingCategory(null);
              setFormOpen(true);
            }}
            className="btn-primary"
          >
            <FolderTree className="h-4 w-4" />
            Create Category
          </button>
        }
      />

      <CategoryFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        category={editingCategory}
        onSaved={loadData}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
        title="Delete Category"
        confirmLabel="Delete Category"
        variant="danger"
        message={
          linkedProductsCount > 0
            ? `"${deleteTarget?.name}" currently has ${linkedProductsCount} linked product(s). Because products protect their category reference, deletion will fail unless products are reassigned first. Proceed anyway?`
            : `Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`
        }
      />
    </div>
  );
}
