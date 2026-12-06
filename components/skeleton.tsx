import type { ElementType, ReactNode } from 'react';
import { Inbox } from 'lucide-react';

type SkeletonProps = {
  width?: number | string;
  height?: number | string;
  circle?: boolean;
  className?: string;
};

export function Skeleton({ width = '100%', height = 16, circle = false, className = '' }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`sf-skeleton ${circle ? 'sf-skeleton--circle' : ''} ${className}`.trim()}
      style={{ width, height }}
    />
  );
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="row g-3" role="status" aria-label="Loading items">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="col-md-6 col-xl-4">
          <div className="card h-100 p-3 d-grid gap-2">
            <div className="d-flex align-items-center justify-content-between gap-2">
              <Skeleton width="58%" height={18} />
              <Skeleton width={56} height={20} />
            </div>
            <Skeleton width="90%" height={13} />
            <Skeleton width="72%" height={13} />
            <div className="d-flex align-items-center justify-content-between pt-2">
              <Skeleton width={88} height={28} />
              <Skeleton width={64} height={14} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div className="d-grid gap-2" role="status" aria-label="Loading list">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="d-flex align-items-center justify-content-between gap-3 rounded-3 border p-3"
        >
          <div className="d-flex align-items-center gap-3 flex-grow-1">
            <Skeleton width={36} height={36} circle />
            <div className="d-grid gap-1 flex-grow-1">
              <Skeleton width="42%" height={15} />
              <Skeleton width="68%" height={12} />
            </div>
          </div>
          <Skeleton width={76} height={28} />
        </div>
      ))}
    </div>
  );
}

type EmptyStateProps = {
  icon?: ElementType;
  title: string;
  description?: string;
  action?: ReactNode;
};

export function EmptyState({ icon: Icon = Inbox, title, description, action }: EmptyStateProps) {
  return (
    <div className="sf-empty-state">
      <div className="sf-empty-state__icon">
        <Icon size={18} />
      </div>
      <p className="fw-semibold text-strong mb-1">{title}</p>
      {description ? <p className="small text-muted mb-0">{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
