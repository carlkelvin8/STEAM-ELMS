import { Skeleton, SkeletonCards } from '@/components/skeleton';

export default function RootLoading() {
  return (
    <div className="container pb-5" style={{ paddingTop: '6rem' }} role="status" aria-live="polite" aria-label="Loading page">
      <div className="d-grid gap-3 mb-4">
        <Skeleton width="22%" height={16} />
        <Skeleton width="48%" height={32} />
        <Skeleton width="64%" height={16} />
      </div>
      <SkeletonCards count={3} />
    </div>
  );
}
