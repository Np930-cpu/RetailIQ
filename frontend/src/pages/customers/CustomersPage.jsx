import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchInput } from '../../components/common/SearchInput';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { CustomerFormModal } from '../../components/forms/CustomerFormModal';
import { DataTable } from '../../components/tables/DataTable';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePagination } from '../../hooks/usePagination';
import { customerService } from '../../services/customerService';
import { parseApiError } from '../../utils/errorHandler';
import { formatDate, formatNumber } from '../../utils/formatters';

export function CustomersPage() {
  usePageMeta({ title: 'Customers', isPublic: false });
  const { reportStaffAccess } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await customerService.getAll();
      setCustomers(list);
      reportStaffAccess(true);
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to load customers.');
      if (parsed.isPermissionError) reportStaffAccess(false);
      setError(parsed);
    } finally {
      setLoading(false);
    }
  }, [reportStaffAccess]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const counts = useMemo(() => {
    const active = customers.filter((c) => c.is_active).length;
    return {
      total: customers.length,
      active,
      inactive: customers.length - active,
    };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (statusFilter === 'active' && !c.is_active) return false;
        if (statusFilter === 'inactive' && c.is_active) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.id - a.id);
  }, [customers, search, statusFilter]);

  const pagination = usePagination(filtered, 10);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await customerService.remove(deleteTarget.id);
      toast.success(`Customer "${deleteTarget.name}" removed.`);
      setDeleteTarget(null);
      loadCustomers();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to delete customer.').message);
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Customer',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-50 text-xs font-bold uppercase text-navy-800 ring-1 ring-navy-200/70">
            {(row.name || 'C').slice(0, 2)}
          </div>
          <div>
            <Link
              to={`/customers/${row.id}`}
              className="font-semibold text-slate-900 transition hover:text-navy-700"
            >
              {row.name}
            </Link>
            <p className="font-mono text-xs text-slate-400">ID #{row.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      label: 'Contact',
      render: (row) => (
        <div>
          <p className="text-sm text-slate-800">{row.email}</p>
          <p className="font-mono text-xs text-slate-500">{row.phone}</p>
        </div>
      ),
    },
    {
      key: 'address',
      label: 'Address',
      render: (row) => <span className="line-clamp-2 max-w-xs text-slate-600">{row.address}</span>,
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) => <StatusBadge status={row.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'created_at',
      label: 'Added On',
      render: (row) => <span className="text-xs text-slate-500">{formatDate(row.created_at)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            to={`/customers/${row.id}`}
            title="View customer details"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingCustomer(row);
              setModalOpen(true);
            }}
            title="Edit customer"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-navy-50 hover:text-navy-700"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete customer"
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
        title="Customer Directory"
        subtitle="Staff-managed retail customer records and account statuses"
        actions={
          <>
            <button type="button" onClick={loadCustomers} className="btn-secondary">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingCustomer(null);
                setModalOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add Customer
            </button>
          </>
        }
      />

      {!error ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              title="Total Customers"
              value={formatNumber(counts.total)}
              icon={Users}
              tone="navy"
              loading={loading}
            />
            <StatCard
              title="Active Customers"
              value={formatNumber(counts.active)}
              icon={CheckCircle2}
              tone="emerald"
              loading={loading}
            />
            <StatCard
              title="Inactive Customers"
              value={formatNumber(counts.inactive)}
              icon={XCircle}
              tone="slate"
              loading={loading}
            />
          </div>

          <div className="saas-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              value={search}
              onChange={(val) => {
                setSearch(val);
                pagination.resetPage();
              }}
              placeholder="Search by name, email, phone, or address..."
              className="sm:w-96"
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
        </>
      ) : null}

      <DataTable
        columns={columns}
        data={pagination.paginatedItems}
        loading={loading}
        error={error}
        onRetry={loadCustomers}
        pagination={pagination}
        emptyTitle="No customers found"
        emptyDescription="Add a customer record to start assigning staff orders."
        emptyAction={
          <button
            type="button"
            onClick={() => {
              setEditingCustomer(null);
              setModalOpen(true);
            }}
            className="btn-primary"
          >
            <UserPlus className="h-4 w-4" />
            Add Customer
          </button>
        }
      />

      <CustomerFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        customer={editingCustomer}
        onSaved={loadCustomers}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
        title="Delete Customer"
        confirmLabel="Delete Customer"
        variant="danger"
        message={`Delete customer "${deleteTarget?.name}" (${deleteTarget?.email})? Customers with existing orders are protected and should be set to Inactive instead.`}
      />
    </div>
  );
}
