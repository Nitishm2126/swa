export function SkeletonCard() {
  return (
    <div className="surface-card rounded-2xl p-5" aria-hidden="true">
      <div className="flex items-start justify-between">
        <div className="space-y-2.5">
          <div className="h-3 w-24 animate-pulse rounded bg-[var(--bg-muted)]" />
          <div className="h-7 w-16 animate-pulse rounded bg-[var(--bg-muted)]" />
        </div>
        <div className="h-10 w-10 animate-pulse rounded-xl bg-[var(--bg-muted)]" />
      </div>
      <div className="mt-4 h-3 w-36 animate-pulse rounded bg-[var(--bg-subtle)]" />
    </div>
  );
}

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 py-3.5"
        >
          <div className="space-y-2">
            <div className="h-3.5 w-44 animate-pulse rounded bg-[var(--bg-muted)]" />
            <div className="h-2.5 w-28 animate-pulse rounded bg-[var(--bg-subtle)]" />
          </div>
          <div className="h-7 w-20 animate-pulse rounded-md bg-[var(--bg-subtle)]" />
        </div>
      ))}
    </div>
  );
}
