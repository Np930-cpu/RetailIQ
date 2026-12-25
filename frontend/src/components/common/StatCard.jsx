export function StatCard({
  title,
  value,
  subtitle = '',
  icon: Icon = null,
  tone = 'navy',
  badge = null,
  featured = false,
  loading = false,
}) {
  const tones = {
    navy: 'bg-gradient-to-br from-navy-50 to-navy-100/70 text-navy-800 ring-navy-200/70',
    blue: 'bg-gradient-to-br from-sky-50 to-sky-100/60 text-sky-700 ring-sky-200/70',
    emerald: 'bg-gradient-to-br from-emerald-50 to-emerald-100/60 text-emerald-700 ring-emerald-200/70',
    amber: 'bg-gradient-to-br from-amber-50 to-amber-100/60 text-amber-700 ring-amber-200/70',
    rose: 'bg-gradient-to-br from-rose-50 to-rose-100/60 text-rose-700 ring-rose-200/70',
    slate: 'bg-slate-100 text-slate-700 ring-slate-200/80',
  };

  return (
    <div
      className={`saas-card-interactive relative overflow-hidden p-5 ${
        featured ? 'border-t-2 border-t-navy-700' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {title}
            </p>
            {badge ? (
              <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                {badge}
              </span>
            ) : null}
          </div>
          {loading ? (
            <div className="mt-3 h-7 w-28 animate-pulse rounded-md bg-slate-200" />
          ) : (
            <p className="mt-2 truncate font-display text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {value}
            </p>
          )}
          {subtitle ? <p className="mt-1.5 truncate text-xs text-slate-500">{subtitle}</p> : null}
        </div>
        {Icon ? (
          <div
            aria-hidden="true"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
              tones[tone] || tones.navy
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
