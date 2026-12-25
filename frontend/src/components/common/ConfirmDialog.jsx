import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  isLoading = false,
}) {
  const variantStyles = {
    danger: {
      iconBg: 'bg-rose-50 text-rose-600 ring-rose-200',
      button: 'btn-danger',
      Icon: AlertTriangle,
    },
    warning: {
      iconBg: 'bg-amber-50 text-amber-600 ring-amber-200',
      button:
        'inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500/40 disabled:opacity-55',
      Icon: AlertTriangle,
    },
    primary: {
      iconBg: 'bg-emerald-50 text-emerald-600 ring-emerald-200',
      button: 'btn-success',
      Icon: CheckCircle2,
    },
  };

  const style = variantStyles[variant] || variantStyles.danger;
  const Icon = style.Icon;

  return (
    <Modal isOpen={isOpen} onClose={isLoading ? undefined : onClose} title={title} maxWidth="max-w-md">
      <div className="flex items-start gap-4">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${style.iconBg}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <p className="text-sm leading-relaxed text-slate-600">{message}</p>
      </div>

      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button type="button" onClick={onClose} disabled={isLoading} className="btn-secondary">
          {cancelLabel}
        </button>
        <button type="button" onClick={onConfirm} disabled={isLoading} className={style.button}>
          {isLoading ? <Spinner size="sm" className="border-white/40 border-t-white" /> : null}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
