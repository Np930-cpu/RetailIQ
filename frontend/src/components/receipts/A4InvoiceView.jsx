import { formatCurrency, formatDateTime, formatNumber } from '../../utils/formatters';

export function A4InvoiceView({ receipt }) {
  if (!receipt) return null;

  const store = receipt.store || {};
  const customer = receipt.customer || {};
  const items = receipt.items || [];

  return (
    <article
      aria-label={`A4 Invoice ${receipt.receipt_number}`}
      className="receipt-a4-sheet mx-auto w-full max-w-[210mm] rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-card sm:p-10"
    >
      {/* Top Navy Brand Accent */}
      <div className="mb-6 h-1.5 w-full rounded-full bg-navy-800" />

      {/* Header Row */}
      <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2.5">
            <img
              src="/retailq-logo.svg"
              alt={`${store.name || 'RetailQ'} logo`}
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg"
            />
            <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900">
              {store.name || 'RetailQ'}
            </h2>
          </div>

          <div className="mt-2.5 space-y-0.5 text-xs text-slate-600">
            {store.address ? <p>{store.address}</p> : null}
            {store.phone ? <p>Phone: {store.phone}</p> : null}
            {store.email ? <p>Email: {store.email}</p> : null}
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="font-display text-sm font-bold uppercase tracking-widest text-navy-800">
            Invoice / Receipt
          </p>
          <p className="mt-1 font-mono text-base font-bold text-slate-900">
            {receipt.receipt_number}
          </p>
          <div className="mt-2 space-y-0.5 text-xs text-slate-600">
            <p>
              Order #: <span className="font-mono font-semibold text-slate-900">#{receipt.order_id}</span>
            </p>
            <p>Order Date: {formatDateTime(receipt.order_date)}</p>
            <p>Issued: {formatDateTime(receipt.issued_at)}</p>
            {receipt.reprint_count > 0 ? (
              <p className="pt-1 font-semibold text-amber-700">
                Reprint #{receipt.reprint_count}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Customer & Staff Metadata */}
      <div className="grid grid-cols-1 gap-6 py-6 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Billed To
          </p>
          <p className="mt-1.5 text-sm font-bold text-slate-900">{customer.name || '—'}</p>
          <div className="mt-1 space-y-0.5 text-xs text-slate-600">
            {customer.phone ? <p className="font-mono">Phone: {customer.phone}</p> : null}
            {customer.email ? <p>Email: {customer.email}</p> : null}
            {customer.address ? <p>{customer.address}</p> : null}
          </div>
        </div>

        <div className="sm:text-right">
          {receipt.staff_member ? (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Issued By Staff
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                {receipt.staff_member.full_name}
              </p>
              {receipt.staff_member.full_name !== receipt.staff_member.username ? (
                <p className="text-xs text-slate-500">@{receipt.staff_member.username}</p>
              ) : null}
            </div>
          ) : null}

          <div className={receipt.staff_member ? 'mt-3' : ''}>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Order Status
            </p>
            <p className="mt-1 text-xs font-semibold uppercase text-emerald-700">
              {receipt.order_status}
            </p>
          </div>
        </div>
      </div>

      {/* Line Items Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 border border-slate-200 text-left text-sm">
          <thead className="bg-slate-50">
            <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              <th className="px-3.5 py-2.5">#</th>
              <th className="px-3.5 py-2.5">Product</th>
              <th className="px-3.5 py-2.5 text-right">Qty</th>
              <th className="px-3.5 py-2.5 text-right">Unit Price</th>
              <th className="px-3.5 py-2.5 text-right">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item, idx) => (
              <tr key={item.id || idx}>
                <td className="px-3.5 py-3 text-xs text-slate-500 tabular-nums">{idx + 1}</td>
                <td className="px-3.5 py-3">
                  <p className="font-semibold text-slate-900">{item.product_name}</p>
                  {item.product_sku ? (
                    <p className="font-mono text-[11px] text-slate-500">SKU: {item.product_sku}</p>
                  ) : null}
                </td>
                <td className="px-3.5 py-3 text-right font-medium text-slate-900 tabular-nums">
                  {formatNumber(item.quantity)}
                </td>
                <td className="px-3.5 py-3 text-right text-slate-700 tabular-nums">
                  {formatCurrency(item.unit_price)}
                </td>
                <td className="px-3.5 py-3 text-right font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(item.line_total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Subtotal & Grand Total (No invented tax/discount/payment lines) */}
      <div className="mt-6 flex justify-end">
        <div className="w-full max-w-xs space-y-2 text-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="font-medium text-slate-900 tabular-nums">
              {formatCurrency(receipt.subtotal)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t-2 border-navy-800 pt-2.5 font-display text-base font-bold text-navy-900">
            <span>Grand Total</span>
            <span className="tabular-nums">{formatCurrency(receipt.grand_total)}</span>
          </div>
        </div>
      </div>

      {/* Footer Thank-you */}
      <div className="mt-10 border-t border-slate-200 pt-5 text-center text-xs text-slate-500">
        <p className="font-medium text-slate-700">
          {store.thank_you_message || 'Thank you for shopping with us!'}
        </p>
      </div>
    </article>
  );
}
