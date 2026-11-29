import * as React from 'react';
import { cn } from '@/utils/cn';

export function H2({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn('h2 fw-bold', className)} {...props} />;
}

export function Subtitle({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('lead text-muted', className)} {...props} />;
}
