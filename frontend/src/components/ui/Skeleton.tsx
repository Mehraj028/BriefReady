export function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-slate-200/70 ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="card-surface p-5 space-y-3">
            <SkeletonBox className="h-3 w-24" />
            <SkeletonBox className="h-8 w-16" />
            <SkeletonBox className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[1, 2].map((i) => (
          <div key={i} className="card-surface p-6 space-y-4">
            <SkeletonBox className="h-5 w-40" />
            <SkeletonBox className="h-14 w-full" />
            <SkeletonBox className="h-14 w-full" />
            <SkeletonBox className="h-14 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProjectListSkeleton() {
  return (
    <div
      className="grid gap-4 md:grid-cols-2"
      role="status"
      aria-label="Loading projects"
    >
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="card-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <SkeletonBox className="h-5 w-44" />
            <SkeletonBox className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonBox className="h-10 w-full" />
          <SkeletonBox className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

export function ProjectDetailSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6"
      role="status"
      aria-label="Loading project details"
    >
      <div className="card-surface p-6 space-y-3">
        <SkeletonBox className="h-4 w-32" />
        <SkeletonBox className="h-7 w-72" />
        <SkeletonBox className="h-4 w-48" />
      </div>
      <div className="card-surface p-6 space-y-3">
        <SkeletonBox className="h-5 w-48" />
        <SkeletonBox className="h-28 w-full" />
      </div>
      <div className="card-surface p-6 space-y-3">
        <SkeletonBox className="h-6 w-52" />
        <SkeletonBox className="h-20 w-full" />
        <SkeletonBox className="h-20 w-full" />
      </div>
    </div>
  );
}
