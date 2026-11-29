import * as React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

const alertStyles: Record<AlertVariant, { className: string; icon: React.ElementType; color: string }> = {
  info: { className: 'alert-primary', icon: Info, color: 'var(--primary)' },
  success: { className: 'alert-success', icon: CheckCircle2, color: 'var(--success)' },
  warning: { className: 'alert-warning', icon: AlertTriangle, color: 'var(--warning)' },
  danger: { className: 'alert-danger', icon: XCircle, color: 'var(--danger)' }
};

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
}

export function Alert({ className, title, variant = 'info', children, ...props }: AlertProps) {
  const { className: variantClass, icon: Icon, color } = alertStyles[variant];

  return (
    <div className={cn('alert d-flex align-items-start', variantClass, className)} role="alert" {...props}>
      <Icon size={18} style={{ color, flexShrink: 0, marginTop: 2 }} />
      <div className="flex-grow-1">
        {title ? <h6 className="alert-heading fw-semibold mb-1">{title}</h6> : null}
        <div className="mb-0 small">{children}</div>
      </div>
    </div>
  );
}
