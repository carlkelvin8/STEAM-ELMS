import { cn } from '@/utils/cn';

export interface ProgressRingProps {
  value: number;
  size?: number;
  stroke?: number;
  tone?: 'success' | 'warning' | 'primary';
  showLabel?: boolean;
  className?: string;
}

export function ProgressRing({ value, size = 22, stroke = 3, tone = 'success', showLabel = true, className }: ProgressRingProps) {
  const percentage = Math.min(100, Math.max(0, Math.round(value)));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percentage / 100);

  return (
    <span
      className={cn('ring', tone !== 'success' && `ring--${tone}`, className)}
      role="progressbar"
      aria-valuenow={percentage}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ring__track" cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} />
        <circle
          className="ring__value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      {showLabel ? <span>{percentage}%</span> : null}
    </span>
  );
}
