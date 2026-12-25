import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../common/Modal';
import { Spinner } from '../common/Spinner';
import { FormField, inputBaseClass } from './FormField';
import { productService } from '../../services/productService';
import { parseApiError } from '../../utils/errorHandler';

const INITIAL_FORM = {
  name: '',
  sku: '',
  category: '',
  price: '',
  cost_price: '',
  stock_quantity: '0',
  reorder_level: '5',
  description: '',
  is_active: true,
};

export function ProductFormModal({
  isOpen,
  onClose,
  product = null,
  categories = [],
  onSaved,
}) {
  const isEditing = Boolean(product);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (product) {
      setForm({
        name: product.name || '',
        sku: product.sku || '',
        category: product.category ? String(product.category) : '',
        price: product.price !== undefined ? String(product.price) : '',
        cost_price: product.cost_price !== undefined ? String(product.cost_price) : '',
        stock_quantity:
          product.stock_quantity !== undefined ? String(product.stock_quantity) : '0',
        reorder_level:
          product.reorder_level !== undefined ? String(product.reorder_level) : '0',
        description: product.description || '',
        is_active: Boolean(product.is_active),
      });
    } else {
      const defaultCat = categories.find((c) => c.is_active) || categories[0];
      setForm({
        ...INITIAL_FORM,
        category: defaultCat ? String(defaultCat.id) : '',
      });
    }
    setErrors({});
    setGeneralError('');
  }, [isOpen, product, categories]);

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = 'Product name is required.';
    else if (form.name.trim().length > 200) next.name = 'Max 200 characters allowed.';

    if (!form.sku.trim()) next.sku = 'SKU is required.';
    else if (form.sku.trim().length > 50) next.sku = 'Max 50 characters allowed.';

    if (!form.category) next.category = 'Please select a category.';

    const price = Number(form.price);
    if (form.price === '' || Number.isNaN(price) || price <= 0) {
      next.price = 'Selling price must be greater than zero.';
    }

    const costPrice = Number(form.cost_price);
    if (form.cost_price === '' || Number.isNaN(costPrice) || costPrice < 0) {
      next.cost_price = 'Cost price cannot be negative.';
    }

    const stockQty = Number(form.stock_quantity);
    if (
      form.stock_quantity === '' ||
      !Number.isInteger(stockQty) ||
      stockQty < 0
    ) {
      next.stock_quantity = 'Stock quantity must be a whole number (0 or greater).';
    }

    const reorder = Number(form.reorder_level);
    if (form.reorder_level === '' || !Number.isInteger(reorder) || reorder < 0) {
      next.reorder_level = 'Reorder level must be a whole number (0 or greater).';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setGeneralError('');
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: Number(form.category),
      price: Number(form.price).toFixed(2),
      cost_price: Number(form.cost_price).toFixed(2),
      stock_quantity: Number(form.stock_quantity),
      reorder_level: Number(form.reorder_level),
      description: form.description.trim(),
      is_active: Boolean(form.is_active),
    };

    setSubmitting(true);
    try {
      const saved = isEditing
        ? await productService.update(product.id, payload)
        : await productService.create(payload);
      toast.success(isEditing ? 'Product updated successfully.' : 'Product created successfully.');
      onSaved?.(saved);
      onClose?.();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to save product.');
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setErrors(parsed.fieldErrors);
      }
      setGeneralError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  const updateField = (key) => (e) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      title={isEditing ? 'Edit Product' : 'Add New Product'}
      subtitle={isEditing ? `SKU: ${product.sku}` : 'Register a product in your RetailQ catalog'}
      maxWidth="max-w-2xl"
    >
      {generalError ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {generalError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Product Name" htmlFor="prod-name" required error={errors.name}>
            <input
              id="prod-name"
              type="text"
              maxLength={200}
              value={form.name}
              onChange={updateField('name')}
              placeholder="e.g., Wireless Mouse"
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="SKU" htmlFor="prod-sku" required error={errors.sku}>
            <input
              id="prod-sku"
              type="text"
              maxLength={50}
              value={form.sku}
              onChange={updateField('sku')}
              placeholder="e.g., ELEC-001"
              className={`${inputBaseClass} font-mono`}
            />
          </FormField>
        </div>

        <FormField label="Category" htmlFor="prod-category" required error={errors.category}>
          <select
            id="prod-category"
            value={form.category}
            onChange={updateField('category')}
            className={inputBaseClass}
          >
            <option value="">Select category...</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name} {!cat.is_active ? '(Inactive)' : ''}
              </option>
            ))}
          </select>
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Selling Price (₹)" htmlFor="prod-price" required error={errors.price}>
            <input
              id="prod-price"
              type="number"
              step="0.01"
              min="0.01"
              value={form.price}
              onChange={updateField('price')}
              placeholder="0.00"
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Cost Price (₹)" htmlFor="prod-cost" required error={errors.cost_price}>
            <input
              id="prod-cost"
              type="number"
              step="0.01"
              min="0"
              value={form.cost_price}
              onChange={updateField('cost_price')}
              placeholder="0.00"
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Stock Quantity"
            htmlFor="prod-stock"
            required
            error={errors.stock_quantity}
            hint={isEditing ? 'For audited stock adjustments, prefer Inventory Stock-In / Stock-Out.' : ''}
          >
            <input
              id="prod-stock"
              type="number"
              min="0"
              step="1"
              value={form.stock_quantity}
              onChange={updateField('stock_quantity')}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label="Reorder Level"
            htmlFor="prod-reorder"
            required
            error={errors.reorder_level}
            hint="Low-stock alert triggers when stock drops below this level."
          >
            <input
              id="prod-reorder"
              type="number"
              min="0"
              step="1"
              value={form.reorder_level}
              onChange={updateField('reorder_level')}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <FormField label="Description" htmlFor="prod-desc" error={errors.description}>
          <textarea
            id="prod-desc"
            rows={3}
            value={form.description}
            onChange={updateField('description')}
            placeholder="Optional product specifications or notes"
            className={inputBaseClass}
          />
        </FormField>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 transition hover:bg-slate-50">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
            className="h-4 w-4 rounded border-slate-300 text-navy-700 focus:ring-navy-500"
          />
          <div>
            <span className="text-sm font-medium text-slate-800">Active Product</span>
            <p className="text-xs text-slate-500">Available for staff order selection.</p>
          </div>
        </label>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? <Spinner size="sm" className="border-white/40 border-t-white" /> : null}
            {isEditing ? 'Save Changes' : 'Create Product'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
