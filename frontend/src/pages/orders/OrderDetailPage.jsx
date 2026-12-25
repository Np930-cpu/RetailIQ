import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  FilePlus2,
  Lock,
  Pencil,
  Printer,
  ReceiptText,
  User,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { PageLoader, Spinner } from '../../components/common/Spinner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ReceiptPreviewModal } from '../../components/receipts/ReceiptPreviewModal';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { customerService } from '../../services/customerService';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { parseApiError } from '../../utils/errorHandler';
import { formatCurrency, formatDateTime, formatNumber } from '../../utils/formatters';

export function OrderDetailPage() {
  usePageMeta({ title: 'Order Details', isPublic: false });
  const { id } = useParams();
  const { reportStaffAccess } = useAuth();

  const [order, setOrder] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [confirmAction, setConfirmAction] = useState(null);
  const [processing, setProcessing] = useState(false);

  const [receipt, setReceipt] = useState(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [receiptLoading, setReceiptLoading] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [orderData, prodList] = await Promise.all([
        orderService.getById(id),
        productService.getAll(),
      ]);
      reportStaffAccess(true);
      setOrder(orderData);
      setProducts(prodList);

      if (orderData?.customer) {
        try {
          const cust = await customerService.getById(orderData.customer);
          setCustomer(cust);
        } catch {
          setCustomer(null);
        }
      }
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to load order details.');
      if (parsed.isPermissionError) reportStaffAccess(false);
      setError(parsed);
    } finally {
      setLoading(false);
    }
  }, [id, reportStaffAccess]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const productMap = useMemo(() => {
    const map = new Map();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  async function handleConfirmLifecycle() {
    if (!confirmAction || !order) return;
    setProcessing(true);
    try {
      const res =
        confirmAction === 'complete'
          ? await orderService.complete(order.id)
          : await orderService.cancel(order.id);
      toast.success(
        res?.message ||
          (confirmAction === 'complete'
            ? 'Order completed and stock deducted.'
            : 'Order cancelled.')
      );
      setConfirmAction(null);
      loadOrder();
    } catch (err) {
      toast.error(parseApiError(err, `Unable to ${confirmAction} order.`).message);
    } finally {
      setProcessing(false);
    }
  }

  async function handleGenerateReceipt() {
    if (!order) return;
    setReceiptLoading(true);
    try {
      const data = await orderService.generateReceipt(order.id);
      setReceipt(data);
      setOrder((prev) => (prev ? { ...prev, receipt_number: data.receipt_number } : prev));
      setReceiptModalOpen(true);
      toast.success(`Receipt ${data.receipt_number} ready.`);
    } catch (err) {
      toast.error(parseApiError(err, 'Unable to generate receipt.').message);
    } finally {
      setReceiptLoading(false);
    }
  }

  async function handleViewReceipt() {
    if (!order) return;
    setReceiptLoading(true);
    try {
      const data = await orderService.getReceipt(order.id);
      setReceipt(data);
      setReceiptModalOpen(true);
    } catch (err) {
      toast.error(parseApiError(err, 'Unable to load receipt.').message);
    } finally {
      setReceiptLoading(false);
    }
  }

  async function handleQuickReprint() {
    if (!order) return;
    setReceiptLoading(true);
    try {
      const data = await orderService.reprintReceipt(order.id);
      setReceipt(data);
      setReceiptModalOpen(true);
      toast.success(`Reprint #${data.reprint_count} prepared for ${data.receipt_number}`);
    } catch (err) {
      toast.error(parseApiError(err, 'Unable to reprint receipt.').message);
    } finally {
      setReceiptLoading(false);
    }
  }

  if (loading) {
    return <PageLoader message="Loading order details..." />;
  }

  if (error || !order) {
    return (
      <div>
        <PageHeader title={`Order #${id}`} backTo="/orders" backLabel="Back to Orders" />
        <ErrorState
          message={error?.message || 'Order not found.'}
          isPermissionError={error?.isPermissionError}
          onRetry={loadOrder}
        />
      </div>
    );
  }

  const isEditable = order.status === 'pending' || order.status === 'processing';
  const canComplete = order.status === 'pending' || order.status === 'processing';
  const canCancel = order.status !== 'cancelled';

  const totalCost = (order.items || []).reduce(
    (sum, item) => sum + Number(item.cost_price || 0) * Number(item.quantity || 0),
    0
  );
  const totalRevenue = Number(order.total || 0);
  const totalProfit = totalRevenue - totalCost;

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title={`Order #${order.id}`}
        subtitle={`Placed on ${formatDateTime(order.order_date || order.created_at)}`}
        backTo="/orders"
        backLabel="Back to Orders"
        actions={
          <>
            <StatusBadge status={order.status} />
            {order.status === 'completed' && !order.receipt_number ? (
              <button
                type="button"
                onClick={handleGenerateReceipt}
                disabled={receiptLoading}
                className="btn-primary"
              >
                {receiptLoading ? (
                  <Spinner size="sm" className="border-white/40 border-t-white" />
                ) : (
                  <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Generate Receipt
              </button>
            ) : null}

            {order.receipt_number ? (
              <>
                <button
                  type="button"
                  onClick={handleViewReceipt}
                  disabled={receiptLoading}
                  className="btn-primary"
                >
                  {receiptLoading ? (
                    <Spinner size="sm" className="border-white/40 border-t-white" />
                  ) : (
                    <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  View Receipt
                </button>
                {order.status === 'completed' ? (
                  <button
                    type="button"
                    onClick={handleQuickReprint}
                    disabled={receiptLoading}
                    className="btn-secondary"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    Reprint
                  </button>
                ) : null}
              </>
            ) : null}

            {isEditable ? (
              <Link to={`/orders/${order.id}/edit`} className="btn-secondary">
                <Pencil className="h-3.5 w-3.5" />
                Edit Order
              </Link>
            ) : null}

            {canComplete ? (
              <button
                type="button"
                onClick={() => setConfirmAction('complete')}
                className="btn-success"
              >
                <CheckCircle2 className="h-4 w-4" />
                Complete Order
              </button>
            ) : null}

            {canCancel ? (
              <button
                type="button"
                onClick={() => setConfirmAction('cancel')}
                className="btn-danger"
              >
                <XCircle className="h-4 w-4" />
                Cancel Order
              </button>
            ) : null}
          </>
        }
      />

      {order.status === 'completed' || order.status === 'cancelled' ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-100/90 px-4 py-3 text-xs text-slate-700">
          <Lock className="h-4 w-4 shrink-0 text-slate-500" />
          <span>
            {order.status === 'completed'
              ? 'This order is Completed. Line items are locked and inventory has been deducted. Cancelling will restore deducted inventory.'
              : 'This order is Cancelled and locked against further edits or completion.'}
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Order Items */}
        <section aria-label="Order line items" className="saas-card overflow-hidden lg:col-span-2">
          <div className="border-b border-slate-200/80 px-6 py-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Order Line Items
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
              <thead className="bg-slate-50/90">
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3">Product</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Unit Price</th>
                  <th className="px-4 py-3 text-right">Unit Cost</th>
                  <th className="px-6 py-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(order.items || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500">
                      No line items recorded for this order.
                    </td>
                  </tr>
                ) : (
                  (order.items || []).map((item) => {
                    const prod = productMap.get(item.product);
                    const lineTotal = Number(item.price) * Number(item.quantity);
                    return (
                      <tr key={item.id} className="hover:bg-navy-50/35">
                        <td className="px-6 py-3.5">
                          {prod ? (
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
                            <span className="font-medium text-slate-800">
                              Product #{item.product}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                          {formatNumber(item.quantity)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-slate-700 tabular-nums">
                          {formatCurrency(item.price)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-slate-500 tabular-nums">
                          {formatCurrency(item.cost_price)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(lineTotal)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-200/80 bg-slate-50/70 px-6 py-4">
            <div className="flex flex-col gap-1.5 sm:items-end">
              <div className="flex w-full justify-between text-xs text-slate-500 sm:w-64">
                <span>Total Cost Basis</span>
                <span className="tabular-nums">{formatCurrency(totalCost)}</span>
              </div>
              <div className="flex w-full justify-between text-xs text-emerald-700 sm:w-64">
                <span>Estimated Gross Profit</span>
                <span className="font-semibold tabular-nums">{formatCurrency(totalProfit)}</span>
              </div>
              <div className="mt-1 flex w-full justify-between border-t border-slate-200 pt-2 font-display text-base font-bold text-navy-900 sm:w-64">
                <span>Order Total</span>
                <span className="tabular-nums">{formatCurrency(totalRevenue)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Customer & Metadata */}
        <div className="space-y-6">
          <section aria-label="Customer information" className="saas-card p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-semibold text-slate-900">
              <User className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Customer Information
            </h2>
            {customer ? (
              <div className="space-y-2 text-sm">
                <Link
                  to={`/customers/${customer.id}`}
                  className="text-base font-semibold text-navy-700 hover:underline"
                >
                  {customer.name}
                </Link>
                <p className="text-slate-600">{customer.email}</p>
                <p className="font-mono text-xs text-slate-500">{customer.phone}</p>
                <p className="pt-1 text-xs text-slate-500">{customer.address}</p>
              </div>
            ) : (
              <p className="text-sm text-slate-600">Customer #{order.customer}</p>
            )}
          </section>

          <section aria-label="Order timeline" className="saas-card p-6">
            <h2 className="mb-4 font-display text-sm font-semibold text-slate-900">
              Order Timeline
            </h2>
            <dl className="space-y-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Order Date</dt>
                <dd className="font-medium text-slate-800">{formatDateTime(order.order_date)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Created At</dt>
                <dd className="font-medium text-slate-800">{formatDateTime(order.created_at)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Last Updated</dt>
                <dd className="font-medium text-slate-800">{formatDateTime(order.updated_at)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Receipt</dt>
                <dd className="font-mono font-semibold text-navy-700">
                  {order.receipt_number || <span className="font-sans font-normal text-slate-400">Not generated</span>}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmLifecycle}
        isLoading={processing}
        variant={confirmAction === 'complete' ? 'primary' : 'danger'}
        title={
          confirmAction === 'complete'
            ? `Complete Order #${order.id}`
            : `Cancel Order #${order.id}`
        }
        confirmLabel={
          confirmAction === 'complete' ? 'Complete Order' : 'Confirm Cancellation'
        }
        message={
          confirmAction === 'complete'
            ? `Completing Order #${order.id} will deduct ordered quantities from product inventory and log OUT stock movements. Continue?`
            : order.status === 'completed'
            ? `Order #${order.id} is currently completed. Cancelling it will restore all deducted quantities back to product stock and log IN stock movements. Continue?`
            : `Cancel Order #${order.id}? Cancelled orders cannot be completed or modified.`
        }
      />

      <ReceiptPreviewModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={receipt}
        onReceiptUpdated={(updated) => setReceipt(updated)}
      />
    </div>
  );
}
