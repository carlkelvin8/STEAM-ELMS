'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

/** Fades its children in when they scroll into view. */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.add('is-visible');
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={cn('reveal', className)} style={{ ['--reveal-delay' as string]: `${delay}s` }}>
      {children}
    </div>
  );
}
