import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../common/Modal';
import { Spinner } from '../common/Spinner';
import { FormField, inputBaseClass } from './FormField';
import { customerService } from '../../services/customerService';
import { parseApiError } from '../../utils/errorHandler';

const INITIAL_STATE = {
  name: '',
  email: '',
  phone: '',
  address: '',
  is_active: true,
};

export function CustomerFormModal({ isOpen, onClose, customer = null, onSaved }) {
  const isEditing = Boolean(customer);
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (customer) {
      setForm({
        name: customer.name || '',
        email: customer.email || '',
        phone: customer.phone || '',
        address: customer.address || '',
        is_active: Boolean(customer.is_active),
      });
    } else {
      setForm(INITIAL_STATE);
    }
    setErrors({});
    setGeneralError('');
  }, [isOpen, customer]);

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = 'Customer name is required.';
    else if (form.name.trim().length > 200) next.name = 'Max 200 characters allowed.';

    const email = form.email.trim();
    if (!email) next.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = 'Enter a valid email address.';
    }

    const phone = form.phone.trim();
    if (!phone) {
      next.phone = 'Phone number is required.';
    } else if (!/^\d+$/.test(phone)) {
      next.phone = 'Phone number must contain digits (0-9) only.';
    } else if (phone.length > 15) {
      next.phone = 'Phone number cannot exceed 15 digits.';
    }

    if (!form.address.trim()) next.address = 'Address is required.';
    else if (form.address.trim().length > 500) next.address = 'Max 500 characters allowed.';

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setGeneralError('');
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      is_active: Boolean(form.is_active),
    };

    setSubmitting(true);
    try {
      const saved = isEditing
        ? await customerService.update(customer.id, payload)
        : await customerService.create(payload);
      toast.success(isEditing ? 'Customer updated successfully.' : 'Customer added successfully.');
      onSaved?.(saved);
      onClose?.();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to save customer.');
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
      title={isEditing ? 'Edit Customer' : 'Add Customer'}
      subtitle={
        isEditing
          ? `Updating customer record #${customer.id}`
          : 'Staff-managed customer directory record'
      }
    >
      {generalError ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {generalError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormField label="Full Name" htmlFor="cust-name" required error={errors.name}>
          <input
            id="cust-name"
            type="text"
            maxLength={200}
            value={form.name}
            onChange={updateField('name')}
            placeholder="e.g., Amit Verma"
            className={inputBaseClass}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Email" htmlFor="cust-email" required error={errors.email}>
            <input
              id="cust-email"
              type="email"
              value={form.email}
              onChange={updateField('email')}
              placeholder="customer@example.com"
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label="Phone Number"
            htmlFor="cust-phone"
            required
            error={errors.phone}
            hint="Digits 0-9 only (max 15 digits)"
          >
            <input
              id="cust-phone"
              type="tel"
              maxLength={15}
              value={form.phone}
              onChange={updateField('phone')}
              placeholder="9876543210"
              className={`${inputBaseClass} font-mono`}
            />
          </FormField>
        </div>

        <FormField label="Address" htmlFor="cust-address" required error={errors.address}>
          <textarea
            id="cust-address"
            rows={3}
            maxLength={500}
            value={form.address}
            onChange={updateField('address')}
            placeholder="Street, city, postal code"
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
            <span className="text-sm font-medium text-slate-800">Active Customer</span>
            <p className="text-xs text-slate-500">Available for staff order selection.</p>
          </div>
        </label>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? <Spinner size="sm" className="border-white/40 border-t-white" /> : null}
            {isEditing ? 'Save Changes' : 'Add Customer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
