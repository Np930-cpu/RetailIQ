import { AlertTriangle, Lock, RefreshCw } from 'lucide-react';

export function ErrorState({
  title,
  message = 'Something went wrong while loading data.',
  isPermissionError = false,
  onRetry = null,
}) {
  const Icon = isPermissionError ? Lock : AlertTriangle;
  const heading =
    title || (isPermissionError ? 'Administrator Permission Required' : 'Unable to Load Data');

  return (
    <div
      className={`rounded-xl border p-5 shadow-card ${
        isPermissionError
          ? 'border-amber-200/90 bg-amber-50/80'
          : 'border-rose-200/90 bg-rose-50/80'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
              isPermissionError
                ? 'bg-amber-100 text-amber-700 ring-amber-200'
                : 'bg-rose-100 text-rose-700 ring-rose-200'
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">{heading}</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{message}</p>
          </div>
        </div>
        {onRetry ? (
          <button type="button" onClick={onRetry} className="btn-secondary shrink-0">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        ) : null}
      </div>
    </div>
  );
}
