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

/** Fades/animates its children in when they scroll into view (and optionally out when leaving). */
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

    let rafId: number | null = null;

    const updateVisibility = (): boolean => {
      rafId = null;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const enterThreshold = vh * 0.96;

      if (!continuous) {
        const revealed = rect.top <= enterThreshold;
        if (revealed) {
          node.classList.add('is-visible');
          node.style.setProperty('--reveal-progress', '1');
        }
        return revealed;
      }

      const isVisible = rect.top <= enterThreshold && rect.bottom > 0;
      node.classList.toggle('is-visible', isVisible);

      const span = Math.max(1, vh * 0.35);
      const enterProgress = Math.min(1, Math.max(0, (vh - rect.top) / span));
      const exitProgress = Math.min(1, Math.max(0, rect.bottom / span));
      const progress = isVisible ? Math.min(enterProgress, exitProgress) : 0;
      node.style.setProperty('--reveal-progress', progress.toFixed(4));

      return isVisible;
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        updateVisibility();
      });
    };

    if (updateVisibility() && !continuous) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (continuous) {
          updateVisibility();
          return;
        }
        if (entry.isIntersecting || updateVisibility()) {
          node.classList.add('is-visible');
          node.style.setProperty('--reveal-progress', '1');
          observer.disconnect();
          window.removeEventListener('scroll', onScroll);
        }
      },
      { threshold: continuous ? [0, 0.05, 0.15] : 0.01, rootMargin: '0px 0px -4% 0px' }
    );

    const onScroll = () => {
      if (!continuous) {
        if (updateVisibility()) {
          observer.disconnect();
          window.removeEventListener('scroll', onScroll);
        }
        return;
      }
      scheduleUpdate();
    };

    observer.observe(node);
    window.addEventListener('scroll', onScroll, { passive: true });
    if (continuous) {
      window.addEventListener('resize', scheduleUpdate, { passive: true });
    }

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (continuous) {
        window.removeEventListener('resize', scheduleUpdate);
      }
    };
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
