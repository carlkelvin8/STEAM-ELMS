import { Skeleton, SkeletonCards, SkeletonRows } from '@/components/skeleton';

export function WorkspaceLoading({ label = 'Loading workspace...' }: { label?: string }) {
  return (
    <div className="container py-4" role="status" aria-live="polite" aria-label={label}>
      <div className="rounded-4 border p-4 mb-4 d-grid gap-2">
        <Skeleton width={40} height={40} />
        <Skeleton width="34%" height={24} />
        <Skeleton width="58%" height={14} />
      </div>
      <div className="mb-4">
        <SkeletonCards count={3} />
      </div>
      <div className="card p-4">
        <div className="mb-3 d-grid gap-2">
          <Skeleton width="28%" height={18} />
          <Skeleton width="46%" height={13} />
        </div>
        <SkeletonRows count={4} />
      </div>
    </div>
  );
}
