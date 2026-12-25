import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../common/Modal';
import { Spinner } from '../common/Spinner';
import { FormField, inputBaseClass } from './FormField';
import { inventoryService } from '../../services/inventoryService';
import { parseApiError } from '../../utils/errorHandler';

export function StockAdjustmentModal({
  isOpen,
  onClose,
  mode = 'IN',
  products = [],
  defaultProductId = '',
  onSuccess,
}) {
  const isStockIn = mode === 'IN';
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const initialId = defaultProductId
      ? String(defaultProductId)
      : products[0]
      ? String(products[0].id)
      : '';
    setProductId(initialId);
    setQuantity('1');
    setNotes('');
    setErrors({});
    setGeneralError('');
  }, [isOpen, defaultProductId, products, mode]);

  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id) === String(productId)) || null,
    [products, productId]
  );

  function validate() {
    const next = {};
    if (!productId) {
      next.product_id = 'Please select a product.';
    }
    const qty = Number(quantity);
    if (quantity === '' || !Number.isInteger(qty) || qty <= 0) {
      next.quantity = 'Quantity must be a positive whole number greater than zero.';
    } else if (!isStockIn && selectedProduct && qty > Number(selectedProduct.stock_quantity)) {
      next.quantity = `Cannot remove ${qty} units; only ${selectedProduct.stock_quantity} available in stock.`;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setGeneralError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        product_id: Number(productId),
        quantity: Number(quantity),
        notes: notes.trim(),
      };
      const res = isStockIn
        ? await inventoryService.stockIn(payload)
        : await inventoryService.stockOut(payload);
      toast.success(
        res?.message || (isStockIn ? 'Stock added successfully.' : 'Stock removed successfully.')
      );
      onSuccess?.(res);
      onClose?.();
    } catch (err) {
      const parsed = parseApiError(err, 'Stock update failed.');
      setGeneralError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      title={isStockIn ? 'Stock In (Add Inventory)' : 'Stock Out (Remove Inventory)'}
      subtitle={
        isStockIn
          ? 'Record incoming stock and automatically update product quantity'
          : 'Record outgoing stock adjustment or shrinkage'
      }
    >
      {generalError ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {generalError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormField label="Product" htmlFor="stock-product" required error={errors.product_id}>
          <select
            id="stock-product"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">Select a product...</option>
            {products.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.name} ({p.sku}) — Current: {p.stock_quantity}
              </option>
            ))}
          </select>
        </FormField>

        {selectedProduct ? (
          <div className="flex items-center justify-between rounded-xl border border-navy-100 bg-navy-50/60 px-4 py-2.5 text-xs">
            <span className="font-medium text-navy-800">Current Stock Level</span>
            <span className="font-bold text-navy-900 tabular-nums">
              {selectedProduct.stock_quantity} units (Reorder at {selectedProduct.reorder_level})
            </span>
          </div>
        ) : null}

        <FormField label="Quantity" htmlFor="stock-qty" required error={errors.quantity}>
          <input
            id="stock-qty"
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className={inputBaseClass}
          />
        </FormField>

        <FormField label="Notes" htmlFor="stock-notes" error={errors.notes}>
          <textarea
            id="stock-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              isStockIn
                ? 'e.g., Supplier shipment #402 received'
                : 'e.g., Damaged units write-off'
            }
            className={inputBaseClass}
          />
        </FormField>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={isStockIn ? 'btn-success' : 'btn-danger'}
          >
            {submitting ? <Spinner size="sm" className="border-white/40 border-t-white" /> : null}
            {isStockIn ? 'Confirm Stock In' : 'Confirm Stock Out'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
