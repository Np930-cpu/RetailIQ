export function FormField({
  label,
  htmlFor,
  required = false,
  error = '',
  hint = '',
  children,
}) {
  return (
    <div>
      {label ? (
        <label
          htmlFor={htmlFor}
          className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
        >
          {label}
          {required ? <span className="ml-1 text-rose-500">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export const inputBaseClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 transition focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-500/15 disabled:bg-slate-100 disabled:text-slate-500';
