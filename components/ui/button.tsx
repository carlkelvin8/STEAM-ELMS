import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva('btn d-inline-flex align-items-center justify-content-center', {
  variants: {
    variant: {
      default: 'btn-primary',
      secondary: 'btn-soft',
      ghost: 'btn-link'
    },
    size: {
      default: '',
      sm: 'btn-sm',
      lg: 'btn-lg'
    }
  },
  defaultVariants: {
    variant: 'default',
    size: 'default'
  }
});

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, ...props }, ref) => {
  return <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
Button.displayName = 'Button';
