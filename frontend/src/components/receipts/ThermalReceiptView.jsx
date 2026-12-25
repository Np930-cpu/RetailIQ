import { formatCurrency, formatDateTime, formatNumber } from '../../utils/formatters';

export function ThermalReceiptView({ receipt, width = '80mm' }) {
  if (!receipt) return null;

  const is58mm = width === '58mm';
  const store = receipt.store || {};
  const customer = receipt.customer || {};
  const items = receipt.items || [];

  return (
    <article
      aria-label={`${width} Thermal Receipt ${receipt.receipt_number}`}
      className={`receipt-thermal-sheet mx-auto border border-slate-200 bg-white font-mono text-black shadow-card ${
        is58mm ? 'w-[58mm] p-2.5 text-[10.5px] leading-snug' : 'w-[80mm] p-4 text-[11.5px] leading-snug'
      }`}
    >
      {/* Store Header */}
      <div className="text-center">
        <p className={`font-bold uppercase tracking-wide ${is58mm ? 'text-xs' : 'text-sm'}`}>
          {store.name || 'RetailQ'}
        </p>
        {store.address ? <p className="mt-0.5 break-words">{store.address}</p> : null}
        {store.phone ? <p>Tel: {store.phone}</p> : null}
        {store.email ? <p className="break-all">{store.email}</p> : null}
      </div>

      <div className="my-2 border-t border-dashed border-slate-400" />

      {/* Receipt Metadata */}
      <div className="space-y-0.5">
        <div className="flex justify-between gap-2">
          <span>Receipt:</span>
          <span className="font-bold">{receipt.receipt_number}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Order:</span>
          <span>#{receipt.order_id}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Date:</span>
          <span className="text-right">{formatDateTime(receipt.order_date)}</span>
        </div>
        {receipt.staff_member ? (
          <div className="flex justify-between gap-2">
            <span>Staff:</span>
            <span className="truncate">{receipt.staff_member.full_name}</span>
          </div>
        ) : null}
        {receipt.reprint_count > 0 ? (
          <p className="pt-0.5 text-center font-bold uppercase">
            *** REPRINT #{receipt.reprint_count} ***
          </p>
        ) : null}
      </div>

      <div className="my-2 border-t border-dashed border-slate-400" />

      {/* Customer Info */}
      <div className="space-y-0.5">
        <p className="font-bold">Customer: {customer.name || '—'}</p>
        {customer.phone ? <p>Phone: {customer.phone}</p> : null}
        {customer.address ? <p className="break-words">{customer.address}</p> : null}
      </div>

      <div className="my-2 border-t border-dashed border-slate-400" />

      {/* Items */}
      <div className="flex justify-between font-bold uppercase">
        <span>Item</span>
        <span>Amount</span>
      </div>
      <div className="my-1 border-t border-dashed border-slate-300" />

      <div className="space-y-1.5">
        {items.map((item, idx) => (
          <div key={item.id || idx}>
            <p className="font-semibold break-words">{item.product_name}</p>
            <div className="flex justify-between gap-2 tabular-nums">
              <span>
                {formatNumber(item.quantity)} x {formatCurrency(item.unit_price)}
              </span>
              <span className="font-semibold">{formatCurrency(item.line_total)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="my-2 border-t border-dashed border-slate-400" />

      {/* Totals */}
      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatCurrency(receipt.subtotal)}</span>
        </div>
        <div
          className={`flex justify-between border-t border-slate-400 pt-1 font-bold ${
            is58mm ? 'text-xs' : 'text-sm'
          }`}
        >
          <span>TOTAL</span>
          <span>{formatCurrency(receipt.grand_total)}</span>
        </div>
      </div>

      <div className="my-2.5 border-t border-dashed border-slate-400" />

      <p className="text-center font-medium">
        {store.thank_you_message || 'Thank you for shopping with us!'}
      </p>
    </article>
  );
}
