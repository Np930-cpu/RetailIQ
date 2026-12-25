import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Spinner } from '../common/Spinner';
import { Modal } from '../common/Modal';
import { FormField, inputBaseClass } from './FormField';
import { categoryService } from '../../services/categoryService';
import { parseApiError } from '../../utils/errorHandler';

const INITIAL_STATE = {
  name: '',
  description: '',
  is_active: true,
};

export function CategoryFormModal({ isOpen, onClose, category = null, onSaved }) {
  const isEditing = Boolean(category);
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (category) {
      setForm({
        name: category.name || '',
        description: category.description || '',
        is_active: Boolean(category.is_active),
      });
    } else {
      setForm(INITIAL_STATE);
    }
    setErrors({});
    setGeneralError('');
  }, [isOpen, category]);

  function validate() {
    const nextErrors = {};
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      nextErrors.name = 'Category name is required.';
    } else if (trimmedName.length > 100) {
      nextErrors.name = 'Category name cannot exceed 100 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setGeneralError('');
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      is_active: Boolean(form.is_active),
    };

    setSubmitting(true);
    try {
      const saved = isEditing
        ? await categoryService.update(category.id, payload)
        : await categoryService.create(payload);
      toast.success(isEditing ? 'Category updated successfully.' : 'Category created successfully.');
      onSaved?.(saved);
      onClose?.();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to save category.');
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setErrors(parsed.fieldErrors);
      }
      setGeneralError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      title={isEditing ? 'Edit Category' : 'Create Category'}
      subtitle={isEditing ? `Updating category #${category.id}` : 'Organize your retail product catalog'}
    >
      {generalError ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {generalError}
        </div>
      ) : null}

      <form id="category-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormField label="Category Name" htmlFor="category-name" required error={errors.name}>
          <input
            id="category-name"
            type="text"
            maxLength={100}
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="e.g., Electronics"
            className={inputBaseClass}
          />
        </FormField>

        <FormField label="Description" htmlFor="category-description" error={errors.description}>
          <textarea
            id="category-description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Optional description for this category"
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
            <span className="text-sm font-medium text-slate-800">Active Category</span>
            <p className="text-xs text-slate-500">Inactive categories remain archived in reports.</p>
          </div>
        </label>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? <Spinner size="sm" className="border-white/40 border-t-white" /> : null}
            {isEditing ? 'Save Changes' : 'Create Category'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
