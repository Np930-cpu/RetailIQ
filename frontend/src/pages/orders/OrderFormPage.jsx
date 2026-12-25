import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Info, Plus, Trash2 } from 'lucide-react';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { PageLoader, Spinner } from '../../components/common/Spinner';
import { FormField, inputBaseClass } from '../../components/forms/FormField';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { customerService } from '../../services/customerService';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { parseApiError } from '../../utils/errorHandler';
import { formatCurrency, formatNumber } from '../../utils/formatters';

export function OrderFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  usePageMeta({ title: isEditing ? 'Edit Order' : 'Create Order', isPublic: false });
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { reportStaffAccess } = useAuth();

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [existingOrder, setExistingOrder] = useState(null);

  const [customerId, setCustomerId] = useState('');
  const [items, setItems] = useState([{ product: '', quantity: 1 }]);
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadDependencies = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const promises = [customerService.getAll(), productService.getAll()];
      if (isEditing) {
        promises.push(orderService.getById(id));
      }
      const [custList, prodList, orderData] = await Promise.all(promises);
      reportStaffAccess(true);

      setCustomers(custList);
      setProducts(prodList);

      if (isEditing && orderData) {
        setExistingOrder(orderData);
        setCustomerId(String(orderData.customer));
        if (orderData.items && orderData.items.length > 0) {
          setItems(
            orderData.items.map((it) => ({
              product: String(it.product),
              quantity: Number(it.quantity),
            }))
          );
        } else {
          setItems([{ product: '', quantity: 1 }]);
        }
      } else {
        const preselectedCustomer = searchParams.get('customer');
        if (preselectedCustomer && custList.some((c) => String(c.id) === preselectedCustomer)) {
          setCustomerId(preselectedCustomer);
        } else {
          const firstActive = custList.find((c) => c.is_active);
          if (firstActive) setCustomerId(String(firstActive.id));
        }
      }
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to load order form dependencies.');
      if (parsed.isPermissionError) reportStaffAccess(false);
      setLoadError(parsed);
    } finally {
      setLoading(false);
    }
  }, [id, isEditing, searchParams, reportStaffAccess]);

  useEffect(() => {
    loadDependencies();
  }, [loadDependencies]);

  const productMap = useMemo(() => {
    const map = new Map();
    products.forEach((p) => map.set(String(p.id), p));
    return map;
  }, [products]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => String(c.id) === String(customerId)) || null,
    [customers, customerId]
  );

  const selectableCustomers = useMemo(() => {
    return customers.filter(
      (c) => c.is_active || (existingOrder && String(c.id) === String(existingOrder.customer))
    );
  }, [customers, existingOrder]);

  const selectableProducts = useMemo(() => {
    const selectedIds = new Set(items.map((i) => String(i.product)));
    return products.filter((p) => p.is_active || selectedIds.has(String(p.id)));
  }, [products, items]);

  const requestedTotalsByProduct = useMemo(() => {
    const totals = {};
    items.forEach((item) => {
      if (!item.product) return;
      const qty = Number(item.quantity) || 0;
      totals[item.product] = (totals[item.product] || 0) + qty;
    });
    return totals;
  }, [items]);

  const orderTotal = useMemo(() => {
    return items.reduce((sum, item) => {
      const prod = productMap.get(String(item.product));
      if (!prod) return sum;
      const qty = Math.max(0, Number(item.quantity) || 0);
      return sum + Number(prod.price) * qty;
    }, 0);
  }, [items, productMap]);

  const totalUnits = useMemo(
    () => items.reduce((s, r) => s + Math.max(0, Number(r.quantity) || 0), 0),
    [items]
  );

  const isLocked =
    isEditing &&
    existingOrder &&
    (existingOrder.status === 'completed' || existingOrder.status === 'cancelled');

  function handleAddRow() {
    setItems((prev) => [...prev, { product: '', quantity: 1 }]);
  }

  function handleRemoveRow(index) {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleItemChange(index, field, value) {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  }

  function validateOrder() {
    if (isLocked) {
      return 'Completed or cancelled orders cannot be modified.';
    }
    if (!customerId) {
      return 'Please select a customer for this order.';
    }
    if (items.length === 0) {
      return 'Please add at least one product to the order.';
    }

    for (let i = 0; i < items.length; i += 1) {
      const row = items[i];
      if (!row.product) {
        return `Line #${i + 1}: Please select a product.`;
      }
      const qty = Number(row.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        return `Line #${i + 1}: Quantity must be a whole number greater than zero.`;
      }
    }

    for (const [prodId, totalQty] of Object.entries(requestedTotalsByProduct)) {
      const prod = productMap.get(prodId);
      if (prod && totalQty > Number(prod.stock_quantity)) {
        return `Insufficient stock for "${prod.name}". Requested ${totalQty}, available ${prod.stock_quantity}.`;
      }
    }

    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    const validationError = validateOrder();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const payload = {
      customer: Number(customerId),
      items: items.map((row) => ({
        product: Number(row.product),
        quantity: Number(row.quantity),
      })),
    };

    setSubmitting(true);
    try {
      const saved = isEditing
        ? await orderService.update(id, payload)
        : await orderService.create(payload);
      toast.success(
        isEditing
          ? `Order #${saved.id} updated successfully.`
          : `Order #${saved.id} created with Pending status.`
      );
      navigate(`/orders/${saved.id}`, { replace: true });
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to save order.');
      setFormError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <PageLoader message={isEditing ? 'Loading order...' : 'Preparing order form...'} />;
  }

  if (loadError) {
    return (
      <div>
        <PageHeader
          title={isEditing ? `Edit Order #${id}` : 'Create Order'}
          backTo="/orders"
          backLabel="Back to Orders"
        />
        <ErrorState
          message={loadError.message}
          isPermissionError={loadError.isPermissionError}
          onRetry={loadDependencies}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title={isEditing ? `Edit Order #${id}` : 'Create Staff Order'}
        subtitle={
          isEditing
            ? 'Modify customer or line items on an eligible pending order'
            : 'Assign an existing customer and products to record a new order'
        }
        backTo={isEditing ? `/orders/${id}` : '/orders'}
        backLabel={isEditing ? `Back to Order #${id}` : 'Back to Orders'}
      />

      {isLocked ? (
        <ErrorState
          title={`Order #${id} is ${existingOrder.status}`}
          message="Completed or cancelled orders cannot be edited. Return to order details to view line items or manage status."
        />
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12" noValidate>
          <div className="space-y-6 lg:col-span-8">
            {formError ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
              >
                {formError}
              </div>
            ) : null}

            <div className="flex items-start gap-2.5 rounded-xl border border-navy-200/80 bg-navy-50/70 px-4 py-3 text-xs text-navy-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
              <span>
                Orders are created as <strong>Pending</strong>. Product stock quantities are
                validated now and automatically deducted when staff marks the order as{' '}
                <strong>Completed</strong>.
              </span>
            </div>

            {/* Customer Selection */}
            <section aria-label="Customer selection" className="saas-card p-6">
              <h2 className="mb-4 font-display text-sm font-semibold text-slate-900">
                1. Customer Selection
              </h2>
              <FormField label="Customer" htmlFor="order-customer" required>
                <select
                  id="order-customer"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="">Choose an existing customer...</option>
                  {selectableCustomers.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name} — {c.phone} ({c.email}) {!c.is_active ? '[Inactive]' : ''}
                    </option>
                  ))}
                </select>
              </FormField>
            </section>

            {/* Line Items */}
            <section aria-label="Order line items" className="saas-card p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-900">
                    2. Order Line Items
                  </h2>
                  <p className="text-xs text-slate-500">
                    Unit selling prices are automatically snapshotted from the product catalog.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-navy-50 px-3 py-1.5 text-xs font-semibold text-navy-800 transition hover:bg-navy-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Product
                </button>
              </div>

              <div className="space-y-3">
                {items.map((row, idx) => {
                  const prod = productMap.get(String(row.product));
                  const qty = Math.max(0, Number(row.quantity) || 0);
                  const lineSubtotal = prod ? Number(prod.price) * qty : 0;
                  const totalRequestedForProd = row.product
                    ? requestedTotalsByProduct[row.product] || 0
                    : 0;
                  const overStock = prod && totalRequestedForProd > Number(prod.stock_quantity);

                  return (
                    <div
                      key={idx}
                      className={`grid grid-cols-1 gap-3 rounded-xl border p-4 md:grid-cols-12 md:items-end ${
                        overStock
                          ? 'border-rose-300 bg-rose-50/40'
                          : 'border-slate-200/80 bg-slate-50/60'
                      }`}
                    >
                      <div className="md:col-span-5">
                        <FormField
                          label={`Product #${idx + 1}`}
                          htmlFor={`item-prod-${idx}`}
                          required
                        >
                          <select
                            id={`item-prod-${idx}`}
                            value={row.product}
                            onChange={(e) => handleItemChange(idx, 'product', e.target.value)}
                            className={inputBaseClass}
                          >
                            <option value="">Select a product...</option>
                            {selectableProducts.map((p) => (
                              <option key={p.id} value={String(p.id)}>
                                {p.name} ({p.sku}) — {formatCurrency(p.price)} • Stock:{' '}
                                {p.stock_quantity}
                              </option>
                            ))}
                          </select>
                        </FormField>
                      </div>

                      <div className="md:col-span-2">
                        <FormField label="Quantity" htmlFor={`item-qty-${idx}`} required>
                          <input
                            id={`item-qty-${idx}`}
                            type="number"
                            min="1"
                            step="1"
                            value={row.quantity}
                            onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                            className={inputBaseClass}
                          />
                        </FormField>
                      </div>

                      <div className="md:col-span-2">
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Unit Price
                        </p>
                        <p className="py-2 text-sm font-medium text-slate-700 tabular-nums">
                          {prod ? formatCurrency(prod.price) : '—'}
                        </p>
                      </div>

                      <div className="md:col-span-2">
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Subtotal
                        </p>
                        <p className="py-2 text-sm font-bold text-slate-900 tabular-nums">
                          {formatCurrency(lineSubtotal)}
                        </p>
                      </div>

                      <div className="flex justify-end md:col-span-1">
                        <button
                          type="button"
                          disabled={items.length === 1}
                          onClick={() => handleRemoveRow(idx)}
                          title="Remove line item"
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {overStock ? (
                        <p className="text-xs font-medium text-rose-600 md:col-span-12">
                          Total requested quantity ({totalRequestedForProd}) exceeds available stock
                          ({prod.stock_quantity}) for {prod.name}.
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Sticky Order Summary Panel */}
          <aside aria-label="Order summary" className="lg:col-span-4">
            <div className="saas-card sticky top-24 p-6 space-y-5">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Order Summary
                </h2>
                <p className="text-xs text-slate-500">
                  Review staff order details before submission
                </p>
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-slate-500">Customer</span>
                  <span className="text-right font-semibold text-slate-900">
                    {selectedCustomer ? selectedCustomer.name : 'Not selected'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Line Items</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatNumber(items.length)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Total Units</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatNumber(totalUnits)}
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Estimated Total
                  </span>
                  <span className="font-display text-2xl font-bold text-navy-900 tabular-nums">
                    {formatCurrency(orderTotal)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full py-2.5 text-sm"
                >
                  {submitting ? (
                    <Spinner size="sm" className="border-white/40 border-t-white" />
                  ) : null}
                  {isEditing ? 'Update Order' : 'Create Order'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(isEditing ? `/orders/${id}` : '/orders')}
                  disabled={submitting}
                  className="btn-secondary w-full py-2.5"
                >
                  Cancel
                </button>
              </div>
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
