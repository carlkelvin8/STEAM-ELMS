import * as React from 'react';
import { cn } from '@/utils/cn';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, rows = 5, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        rows={rows}
        className={cn('form-control w-100', className)}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
