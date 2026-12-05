// Shimmering placeholders shown while data loads (instead of blank screens).
export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

// A page-level loading state with a screen-reader label
export function SkeletonPage({ label = 'Loading…', children }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-surface-200/80 overflow-hidden">
      <div className="h-44 p-5 space-y-2 bg-surface-50">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-2 w-32" />
        <Skeleton className="h-2 w-full mt-4" />
        <Skeleton className="h-2 w-5/6" />
        <Skeleton className="h-2 w-4/6" />
      </div>
      <div className="p-4 space-y-2">
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-2 w-1/3" />
      </div>
    </div>
  );
}

export function RowSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}
    </div>
  );
}
