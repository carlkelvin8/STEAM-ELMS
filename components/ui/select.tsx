import * as React from 'react';
import { cn } from '@/utils/cn';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <select ref={ref} className={cn('form-select w-100', className)} {...props}>
        {children}
      </select>
    );
  }
);
Select.displayName = 'Select';
