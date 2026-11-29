import * as React from 'react';
import { cn } from '@/utils/cn';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'muted' | 'secondary';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  // Status values often arrive lowercase from the API ("active", "in progress"); show them in sentence case.
  const content = typeof children === 'string' ? children.charAt(0).toUpperCase() + children.slice(1) : children;

  return (
    <span className={cn('badge-soft', `badge-soft--${variant}`, className)} {...props}>
      {content}
    </span>
  );
}
