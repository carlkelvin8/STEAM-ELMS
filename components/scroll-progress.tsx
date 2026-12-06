'use client';

import { useEffect } from 'react';

/**
 * Renders a fixed top scroll-progress bar and updates `--scroll-progress` (0 to 1)
 * and `--scroll-y` on `document.documentElement` via `requestAnimationFrame`.
 */
export function ScrollProgress() {
  useEffect(() => {
    const root = document.documentElement;
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const maxScroll = root.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;

      root.style.setProperty('--scroll-progress', progress.toFixed(4));
      root.style.setProperty('--scroll-y', `${scrollY.toFixed(1)}px`);
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  return <div className="scroll-progress" aria-hidden="true" />;
}
