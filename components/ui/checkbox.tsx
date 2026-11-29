import * as React from 'react';
import { cn } from '@/utils/cn';

export const Checkbox = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return (
      <input
        type="checkbox"
        ref={ref}
        className={cn('form-check-input', className)}
        {...props}
      />
    );
  }
);
Checkbox.displayName = 'Checkbox';
