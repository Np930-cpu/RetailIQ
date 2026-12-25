export function SkeletonBox({ className = '' }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <SkeletonBox className="h-7 w-52" />
          <SkeletonBox className="h-4 w-80" />
        </div>
        <div className="flex gap-2">
          <SkeletonBox className="h-9 w-24" />
          <SkeletonBox className="h-9 w-32" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="saas-card p-5 space-y-3">
            <div className="flex justify-between">
              <SkeletonBox className="h-3.5 w-24" />
              <SkeletonBox className="h-9 w-9 rounded-lg" />
            </div>
            <SkeletonBox className="h-8 w-32" />
            <SkeletonBox className="h-3 w-40" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="saas-card p-5 lg:col-span-2 space-y-4">
          <SkeletonBox className="h-5 w-40" />
          <SkeletonBox className="h-72 w-full" />
        </div>
        <div className="saas-card p-5 space-y-4">
          <SkeletonBox className="h-5 w-40" />
          <SkeletonBox className="h-72 w-full" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="saas-card overflow-hidden">
      <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3.5">
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((_, idx) => (
            <SkeletonBox key={idx} className="h-3.5 w-20" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={rIdx}
            className="grid items-center gap-4 px-4 py-4"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, cIdx) => (
              <SkeletonBox
                key={cIdx}
                className={`h-4 ${cIdx === 0 ? 'w-32' : cIdx === cols - 1 ? 'ml-auto w-16' : 'w-24'}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
