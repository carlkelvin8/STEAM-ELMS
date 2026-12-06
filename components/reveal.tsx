'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type RevealVariant = 'fade-up' | 'fade-down' | 'zoom-in' | 'slide-left' | 'slide-right';

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: RevealVariant;
  continuous?: boolean;
};

/** Fades/animates its children in when they scroll into view using IntersectionObserver. */
export function Reveal({
  children,
  className,
  delay = 0,
  variant = 'fade-up',
  continuous = true,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.add('is-visible');
          node.style.setProperty('--reveal-progress', '1');
          if (!continuous) {
            observer.disconnect();
          }
        } else if (continuous) {
          node.classList.remove('is-visible');
          node.style.setProperty('--reveal-progress', '0');
        }
      },
      { threshold: continuous ? [0, 0.04] : 0.01, rootMargin: '0px 0px -4% 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [continuous]);

  const style = {
    '--reveal-delay': `${delay}s`,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={cn('reveal', `reveal-${variant}`, className)}
      data-reveal-variant={variant}
      style={style}
    >
      {children}
    </div>
  );
}
