import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Mail, MapPin, Pencil, Phone, Plus, ShoppingCart } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { PageLoader } from '../../components/common/Spinner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { CustomerFormModal } from '../../components/forms/CustomerFormModal';
import { usePageMeta } from '../../hooks/usePageMeta';
import { customerService } from '../../services/customerService';
import { orderService } from '../../services/orderService';
import { parseApiError } from '../../utils/errorHandler';
import { formatCurrency, formatDateTime, formatNumber } from '../../utils/formatters';

export function CustomerDetailPage() {
  usePageMeta({ title: 'Customer Profile', isPublic: false });
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  const loadCustomer = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cust, allOrders] = await Promise.all([
        customerService.getById(id),
        orderService.getAll(),
      ]);
      setCustomer(cust);
      setOrders(
        allOrders
          .filter((o) => Number(o.customer) === Number(id))
          .sort(
            (a, b) =>
              new Date(b.order_date || b.created_at) - new Date(a.order_date || a.created_at)
          )
      );
    } catch (err) {
      setError(parseApiError(err, 'Failed to load customer details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCustomer();
  }, [loadCustomer]);

  const stats = useMemo(() => {
    const completed = orders.filter((o) => o.status === 'completed');
    const totalSpent = completed.reduce((sum, o) => sum + Number(o.total || 0), 0);
    return {
      totalOrders: orders.length,
      completedOrders: completed.length,
      totalSpent,
    };
  }, [orders]);

  if (loading) {
    return <PageLoader message="Loading customer profile..." />;
  }

  if (error || !customer) {
    return (
      <div>
        <PageHeader title="Customer Details" backTo="/customers" backLabel="Back to Customers" />
        <ErrorState
          message={error?.message || 'Customer not found.'}
          isPermissionError={error?.isPermissionError}
          onRetry={loadCustomer}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title={customer.name}
        subtitle={`Customer ID #${customer.id}`}
        backTo="/customers"
        backLabel="Back to Customers"
        actions={
          <>
            <button type="button" onClick={() => setEditOpen(true)} className="btn-secondary">
              <Pencil className="h-3.5 w-3.5" />
              Edit Customer
            </button>
            <Link to={`/orders/new?customer=${customer.id}`} className="btn-primary">
              <Plus className="h-3.5 w-3.5" />
              Create Order
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="saas-card p-6">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-navy-800 text-sm font-bold uppercase text-white">
                {(customer.name || 'C').slice(0, 2)}
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Profile &amp; Contact
                </h2>
                <p className="font-mono text-xs text-slate-400">#{customer.id}</p>
              </div>
            </div>
            <StatusBadge status={customer.is_active ? 'active' : 'inactive'} />
          </div>

          <dl className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <dt className="text-xs text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900">{customer.email}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <dt className="text-xs text-slate-500">Phone</dt>
                <dd className="font-mono font-medium text-slate-900">{customer.phone}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <dt className="text-xs text-slate-500">Address</dt>
                <dd className="text-slate-700">{customer.address}</dd>
              </div>
            </div>
          </dl>

          <div className="mt-6 space-y-1 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <p>Created: {formatDateTime(customer.created_at)}</p>
            <p>Updated: {formatDateTime(customer.updated_at)}</p>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="saas-card p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Orders
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {formatNumber(stats.totalOrders)}
              </p>
            </div>
            <div className="saas-card p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Completed Orders
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {formatNumber(stats.completedOrders)}
              </p>
            </div>
            <div className="saas-card p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Completed Spend
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-navy-900 tabular-nums">
                {formatCurrency(stats.totalSpent)}
              </p>
            </div>
          </div>

          <section aria-label="Customer order history" className="saas-card p-6">
            <h2 className="mb-4 font-display text-sm font-semibold text-slate-900">
              Order History
            </h2>
            {orders.length === 0 ? (
              <EmptyState
                icon={ShoppingCart}
                title="No orders for this customer"
                description="Create an order on behalf of this customer to view their order history."
                action={
                  <Link to={`/orders/new?customer=${customer.id}`} className="btn-primary">
                    Create Order
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
                  <thead className="bg-slate-50/90">
                    <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-2.5">Order</th>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Items</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-navy-50/35">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-navy-700">
                          <Link to={`/orders/${order.id}`} className="hover:underline">
                            #{order.id}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatDateTime(order.order_date || order.created_at)}
                        </td>
                        <td className="px-4 py-3 text-slate-700 tabular-nums">
                          {order.items?.length || 0} item(s)
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(order.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>

      <CustomerFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        customer={customer}
        onSaved={loadCustomer}
      />
    </div>
  );
}
