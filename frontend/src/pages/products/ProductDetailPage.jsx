import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { PageLoader } from '../../components/common/Spinner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProductFormModal } from '../../components/forms/ProductFormModal';
import { StockAdjustmentModal } from '../../components/forms/StockAdjustmentModal';
import { usePageMeta } from '../../hooks/usePageMeta';
import { categoryService } from '../../services/categoryService';
import { inventoryService } from '../../services/inventoryService';
import { productService } from '../../services/productService';
import { parseApiError } from '../../utils/errorHandler';
import { formatCurrency, formatDateTime, formatNumber } from '../../utils/formatters';

export function ProductDetailPage() {
  usePageMeta({ title: 'Product Details', isPublic: false });
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [movements, setMovements] = useState([]);
  const [movementsRestricted, setMovementsRestricted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [stockModalType, setStockModalType] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    setMovementsRestricted(false);

    try {
      const [prod, cats] = await Promise.all([
        productService.getById(id),
        categoryService.getAll(),
      ]);
      setProduct(prod);
      setCategories(cats);

      try {
        const allMovements = await inventoryService.getMovements();
        const productMovements = allMovements
          .filter((m) => Number(m.product) === Number(id))
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setMovements(productMovements);
      } catch (movErr) {
        if (movErr?.response?.status === 403) {
          setMovementsRestricted(true);
        }
      }
    } catch (err) {
      setError(parseApiError(err, 'Failed to load product details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await productService.remove(product.id);
      toast.success(`Product "${product.name}" deleted.`);
      navigate('/products', { replace: true });
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to delete product.').message);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <PageLoader message="Loading product details..." />;
  }

  if (error || !product) {
    return (
      <div>
        <PageHeader title="Product Details" backTo="/products" backLabel="Back to Products" />
        <ErrorState
          message={error?.message || 'Product not found.'}
          isPermissionError={error?.isPermissionError}
          onRetry={loadProduct}
        />
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.category);
  const price = Number(product.price || 0);
  const cost = Number(product.cost_price || 0);
  const margin = price - cost;
  const marginPct = price > 0 ? ((margin / price) * 100).toFixed(1) : '0.0';
  const stockStatus =
    Number(product.stock_quantity) === 0
      ? 'out_of_stock'
      : Number(product.stock_quantity) < Number(product.reorder_level)
      ? 'low_stock'
      : 'in_stock';

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title={product.name}
        subtitle={`SKU: ${product.sku} • Category: ${category ? category.name : `#${product.category}`}`}
        backTo="/products"
        backLabel="Back to Products"
        actions={
          <>
            <button
              type="button"
              onClick={() => setStockModalType('IN')}
              className="btn-success"
            >
              <ArrowDownLeft className="h-3.5 w-3.5" />
              Stock In
            </button>
            <button
              type="button"
              disabled={Number(product.stock_quantity) === 0}
              onClick={() => setStockModalType('OUT')}
              className="btn-secondary"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              Stock Out
            </button>
            <button type="button" onClick={() => setEditOpen(true)} className="btn-secondary">
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button type="button" onClick={() => setDeleteOpen(true)} className="btn-danger">
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </>
        }
      />

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="saas-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Selling Price
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(price)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Cost: {formatCurrency(cost)}</p>
        </div>

        <div className="saas-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Unit Margin
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {formatCurrency(margin)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{marginPct}% margin per unit</p>
        </div>

        <div className="saas-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Stock Level
          </p>
          <div className="mt-2 flex items-center gap-3">
            <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {formatNumber(product.stock_quantity)}
            </span>
            <StatusBadge status={stockStatus} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Reorder threshold: {formatNumber(product.reorder_level)}
          </p>
        </div>

        <div className="saas-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Inventory Cost Value
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-navy-900 tabular-nums">
            {formatCurrency(Number(product.stock_quantity) * cost)}
          </p>
          <div className="mt-1">
            <StatusBadge status={product.is_active ? 'active' : 'inactive'} />
          </div>
        </div>
      </div>

      {/* Product Info */}
      <section aria-label="Product information" className="saas-card p-6">
        <h2 className="font-display text-sm font-semibold text-slate-900">Product Information</h2>
        <dl className="mt-4 grid grid-cols-1 gap-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-slate-500">SKU</dt>
            <dd className="mt-1 font-mono font-semibold text-slate-900">{product.sku}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Category</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {category ? category.name : `Category #${product.category}`}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Created At</dt>
            <dd className="mt-1 text-slate-700">{formatDateTime(product.created_at)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Last Updated</dt>
            <dd className="mt-1 text-slate-700">{formatDateTime(product.updated_at)}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-slate-500">Description</dt>
            <dd className="mt-1 text-slate-700">
              {product.description || (
                <span className="italic text-slate-400">No description provided</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* Stock Movement History */}
      <section aria-label="Product stock movement history" className="saas-card p-6">
        <h2 className="mb-4 font-display text-sm font-semibold text-slate-900">
          Recent Stock Movements
        </h2>
        {movementsRestricted ? (
          <ErrorState
            isPermissionError
            title="Staff Access Required"
            message="Stock movement history is restricted to Django staff/admin users."
          />
        ) : movements.length === 0 ? (
          <EmptyState
            title="No stock movements recorded"
            description="Stock-in, stock-out, and completed order deductions for this product will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
              <thead className="bg-slate-50/90">
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Movement</th>
                  <th className="px-4 py-2.5 text-right">Quantity</th>
                  <th className="px-4 py-2.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((mov) => (
                  <tr key={mov.id} className="hover:bg-navy-50/35">
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(mov.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={mov.movement_type} />
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-semibold tabular-nums ${
                        mov.movement_type === 'IN' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {mov.movement_type === 'IN' ? '+' : '-'}
                      {formatNumber(mov.quantity)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {mov.notes || <span className="italic text-slate-400">No notes</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ProductFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        product={product}
        categories={categories}
        onSaved={loadProduct}
      />

      <StockAdjustmentModal
        isOpen={Boolean(stockModalType)}
        onClose={() => setStockModalType(null)}
        mode={stockModalType || 'IN'}
        products={[product]}
        defaultProductId={product.id}
        onSuccess={loadProduct}
      />

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        isLoading={deleting}
        title="Delete Product"
        confirmLabel="Delete Product"
        variant="danger"
        message={`Delete "${product.name}" (${product.sku})? Products linked to orders or stock movements cannot be deleted and must be deactivated instead.`}
      />
    </div>
  );
}
