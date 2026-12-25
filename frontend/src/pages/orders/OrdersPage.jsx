import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Eye,
  FilePlus2,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  ShoppingCart,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ReceiptPreviewModal } from '../../components/receipts/ReceiptPreviewModal';
import { DataTable } from '../../components/tables/DataTable';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePagination } from '../../hooks/usePagination';
import { customerService } from '../../services/customerService';
import { orderService } from '../../services/orderService';
import { parseApiError } from '../../utils/errorHandler';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export function OrdersPage() {
  usePageMeta({ title: 'Orders', isPublic: false });
  const { reportStaffAccess } = useAuth();
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [actionTarget, setActionTarget] = useState(null);
  const [processing, setProcessing] = useState(false);

  const [activeReceipt, setActiveReceipt] = useState(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [receiptBusyId, setReceiptBusyId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [orderList, customerList] = await Promise.all([
        orderService.getAll(),
        customerService.getAll(),
      ]);
      setOrders(orderList);
      setCustomers(customerList);
      reportStaffAccess(true);
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to load orders.');
      if (parsed.isPermissionError) reportStaffAccess(false);
      setError(parsed);
    } finally {
      setLoading(false);
    }
  }, [reportStaffAccess]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const customerMap = useMemo(() => {
    const map = new Map();
    customers.forEach((c) => map.set(c.id, c));
    return map;
  }, [customers]);

  const statusCounts = useMemo(() => {
    const counts = { all: orders.length, pending: 0, processing: 0, completed: 0, cancelled: 0 };
    orders.forEach((o) => {
      if (counts[o.status] !== undefined) counts[o.status] += 1;
    });
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...orders]
      .filter((order) => {
        if (statusFilter !== 'all' && order.status !== statusFilter) return false;
        if (!q) return true;
        const cust = customerMap.get(order.customer);
        const custName = cust?.name?.toLowerCase() || '';
        const custEmail = cust?.email?.toLowerCase() || '';
        return (
          String(order.id).includes(q) ||
          `#${order.id}`.includes(q) ||
          custName.includes(q) ||
          custEmail.includes(q)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.order_date || b.created_at) - new Date(a.order_date || a.created_at)
      );
  }, [orders, search, statusFilter, customerMap]);

  const pagination = usePagination(filteredOrders, 10);

  async function handleConfirmAction() {
    if (!actionTarget) return;
    const { type, order } = actionTarget;
    setProcessing(true);
    try {
      const res =
        type === 'complete'
          ? await orderService.complete(order.id)
          : await orderService.cancel(order.id);
      toast.success(
        res?.message ||
          (type === 'complete'
            ? `Order #${order.id} completed and stock deducted.`
            : `Order #${order.id} cancelled.`)
      );
      setActionTarget(null);
      loadOrders();
    } catch (err) {
      toast.error(parseApiError(err, `Failed to ${type} order.`).message);
    } finally {
      setProcessing(false);
    }
  }

  async function handleOrderReceiptAction(order) {
    setReceiptBusyId(order.id);
    try {
      const data = order.receipt_number
        ? await orderService.getReceipt(order.id)
        : await orderService.generateReceipt(order.id);
      setActiveReceipt(data);
      setReceiptModalOpen(true);
      if (!order.receipt_number) {
        toast.success(`Receipt ${data.receipt_number} generated.`);
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id ? { ...o, receipt_number: data.receipt_number } : o
          )
        );
      }
    } catch (err) {
      toast.error(parseApiError(err, 'Unable to load receipt.').message);
    } finally {
      setReceiptBusyId(null);
    }
  }

  const columns = [
    {
      key: 'id',
      label: 'Order ID',
      render: (row) => (
        <div>
          <Link
            to={`/orders/${row.id}`}
            className="font-mono text-xs font-semibold text-navy-700 hover:underline"
          >
            #{row.id}
          </Link>
          {row.receipt_number ? (
            <p className="mt-0.5 font-mono text-[10px] text-slate-500">{row.receipt_number}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (row) => {
        const cust = customerMap.get(row.customer);
        const custName = cust ? cust.name : `Customer #${row.customer}`;
        return cust ? (
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-50 text-[11px] font-bold uppercase text-navy-800">
              {custName.slice(0, 2)}
            </span>
            <div>
              <Link
                to={`/customers/${cust.id}`}
                className="font-medium text-slate-900 transition hover:text-navy-700"
              >
                {cust.name}
              </Link>
              <p className="text-xs text-slate-500">{cust.email}</p>
            </div>
          </div>
        ) : (
          <span>{custName}</span>
        );
      },
    },
    {
      key: 'order_date',
      label: 'Order Date',
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {formatDateTime(row.order_date || row.created_at)}
        </span>
      ),
    },
    {
      key: 'items',
      label: 'Items',
      align: 'center',
      render: (row) => {
        const totalUnits = (row.items || []).reduce((sum, i) => sum + Number(i.quantity || 0), 0);
        return (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
            {row.items?.length || 0} line(s) • {totalUnits} qty
          </span>
        );
      },
    },
    {
      key: 'total',
      label: 'Total',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {formatCurrency(row.total)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => {
        const isEditable = row.status === 'pending' || row.status === 'processing';
        const canComplete = row.status === 'pending' || row.status === 'processing';
        const canCancel = row.status !== 'cancelled';

        return (
          <div className="flex items-center justify-end gap-1">
            <Link
              to={`/orders/${row.id}`}
              title="View order details"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Eye className="h-4 w-4" />
            </Link>

            {isEditable ? (
              <Link
                to={`/orders/${row.id}/edit`}
                title="Edit order"
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-navy-50 hover:text-navy-700"
              >
                <Pencil className="h-4 w-4" />
              </Link>
            ) : null}

            {canComplete ? (
              <button
                type="button"
                onClick={() => setActionTarget({ type: 'complete', order: row })}
                title="Complete order"
                className="rounded-lg p-1.5 text-emerald-600 transition hover:bg-emerald-50"
              >
                <CheckCircle2 className="h-4 w-4" />
              </button>
            ) : null}

            {row.status === 'completed' || row.receipt_number ? (
              <button
                type="button"
                disabled={receiptBusyId === row.id}
                onClick={() => handleOrderReceiptAction(row)}
                title={row.receipt_number ? 'View / Reprint Receipt' : 'Generate Receipt'}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-navy-700 transition hover:bg-navy-50 disabled:opacity-50"
              >
                {row.receipt_number ? (
                  <>
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden xl:inline">Receipt</span>
                  </>
                ) : (
                  <>
                    <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden xl:inline">Generate Receipt</span>
                  </>
                )}
              </button>
            ) : null}

            {canCancel ? (
              <button
                type="button"
                onClick={() => setActionTarget({ type: 'cancel', order: row })}
                title="Cancel order"
                className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50"
              >
                <XCircle className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Orders"
        subtitle="Staff-operated customer orders, fulfillment, and stock lifecycle"
        actions={
          <>
            <button type="button" onClick={loadOrders} className="btn-secondary">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <Link to="/orders/new" className="btn-primary">
              <Plus className="h-4 w-4" />
              Create Order
            </Link>
          </>
        }
      />

      {!error ? (
        <div className="saas-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `All (${statusCounts.all})` },
              { id: 'pending', label: `Pending (${statusCounts.pending})` },
              { id: 'processing', label: `Processing (${statusCounts.processing})` },
              { id: 'completed', label: `Completed (${statusCounts.completed})` },
              { id: 'cancelled', label: `Cancelled (${statusCounts.cancelled})` },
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

          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              pagination.resetPage();
            }}
            placeholder="Search by order #ID or customer..."
            className="lg:w-80"
          />
        </div>
      ) : null}

      <DataTable
        columns={columns}
        data={pagination.paginatedItems}
        loading={loading}
        error={error}
        onRetry={loadOrders}
        pagination={pagination}
        emptyTitle="No orders found"
        emptyDescription="Create an order by selecting a customer and assigning products."
        emptyAction={
          <Link to="/orders/new" className="btn-primary">
            <ShoppingCart className="h-4 w-4" />
            Create Order
          </Link>
        }
      />

      <ConfirmDialog
        isOpen={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        onConfirm={handleConfirmAction}
        isLoading={processing}
        variant={actionTarget?.type === 'complete' ? 'primary' : 'danger'}
        title={
          actionTarget?.type === 'complete'
            ? `Complete Order #${actionTarget?.order?.id}`
            : `Cancel Order #${actionTarget?.order?.id}`
        }
        confirmLabel={
          actionTarget?.type === 'complete' ? 'Complete Order' : 'Confirm Cancellation'
        }
        message={
          actionTarget?.type === 'complete'
            ? `Completing Order #${actionTarget?.order?.id} will automatically deduct product stock quantities and record OUT stock movements. Once completed, the order cannot be edited. Continue?`
            : actionTarget?.order?.status === 'completed'
            ? `Order #${actionTarget?.order?.id} is already completed. Cancelling it will restore all deducted product stock quantities and log IN stock movements. Continue?`
            : `Are you sure you want to cancel Order #${actionTarget?.order?.id}? Cancelled orders cannot be completed or modified later.`
        }
      />

      <ReceiptPreviewModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={activeReceipt}
        onReceiptUpdated={(updated) => setActiveReceipt(updated)}
      />
    </div>
  );
}
