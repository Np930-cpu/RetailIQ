export function ChartCard({
  title,
  subtitle = '',
  metricBadge = null,
  action = null,
  children,
  className = '',
}) {
  return (
    <section className={`saas-card p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-sm font-semibold text-slate-900">{title}</h2>
            {metricBadge ? (
              <span className="inline-flex items-center rounded-full bg-navy-50 px-2.5 py-0.5 text-[11px] font-semibold text-navy-800 tabular-nums">
                {metricBadge}
              </span>
            ) : null}
          </div>
          {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      <div>{children}</div>
    </section>
  );
}

export function ChartTooltip({ active, payload, label, valueFormatter, labelMap = {} }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-card-hover backdrop-blur-sm">
      {label ? <p className="mb-1.5 text-xs font-semibold text-slate-900">{label}</p> : null}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const displayName = labelMap[entry.dataKey] || entry.name || entry.dataKey;
          const formatted = valueFormatter
            ? valueFormatter(entry.value, entry.dataKey)
            : entry.value;
          return (
            <div
              key={`${entry.dataKey}-${idx}`}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <div className="flex items-center gap-1.5 text-slate-600">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color || entry.fill || '#0F294D' }}
                />
                <span>{displayName}</span>
              </div>
              <span className="font-semibold text-slate-900 tabular-nums">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
