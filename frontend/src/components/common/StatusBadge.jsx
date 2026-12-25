export function StatusBadge({ status, label = null }) {
  const normalized = String(status || '').toLowerCase();

  const styles = {
    active: {
      pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
      dot: 'bg-emerald-500',
    },
    inactive: {
      pill: 'bg-slate-100 text-slate-600 ring-slate-500/20',
      dot: 'bg-slate-400',
    },
    completed: {
      pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
      dot: 'bg-emerald-500',
    },
    pending: {
      pill: 'bg-amber-50 text-amber-800 ring-amber-600/25',
      dot: 'bg-amber-500',
    },
    processing: {
      pill: 'bg-navy-50 text-navy-700 ring-navy-600/20',
      dot: 'bg-navy-600',
    },
    cancelled: {
      pill: 'bg-rose-50 text-rose-700 ring-rose-600/20',
      dot: 'bg-rose-500',
    },
    in: {
      pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
      dot: 'bg-emerald-500',
    },
    out: {
      pill: 'bg-rose-50 text-rose-700 ring-rose-600/20',
      dot: 'bg-rose-500',
    },
    in_stock: {
      pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
      dot: 'bg-emerald-500',
    },
    low_stock: {
      pill: 'bg-amber-50 text-amber-800 ring-amber-600/25',
      dot: 'bg-amber-500',
    },
    out_of_stock: {
      pill: 'bg-rose-50 text-rose-700 ring-rose-600/20',
      dot: 'bg-rose-500',
    },
  };

  const defaultLabels = {
    active: 'Active',
    inactive: 'Inactive',
    completed: 'Completed',
    pending: 'Pending',
    processing: 'Processing',
    cancelled: 'Cancelled',
    in: 'Stock In',
    out: 'Stock Out',
    in_stock: 'In Stock',
    low_stock: 'Low Stock',
    out_of_stock: 'Out of Stock',
  };

  const entry = styles[normalized] || {
    pill: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    dot: 'bg-slate-400',
  };
  const text = label || defaultLabels[normalized] || String(status || 'Unknown');

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${entry.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${entry.dot}`} />
      {text}
    </span>
  );
}
