import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <div className="d-block position-relative w-100">
        <select
          ref={ref}
          className={cn('form-select w-100 pe-5', className)}
          style={{ appearance: 'none', WebkitAppearance: 'none', backgroundImage: 'none' }}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={15}
          aria-hidden="true"
          className="position-absolute top-50 end-0 translate-middle-y me-3 pe-none text-muted"
        />
      </div>
    );
  }
);
Select.displayName = 'Select';
