'use client';

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode
} from 'react';
import { cn } from '@/utils/cn';
import './landing-motion.css';

/**
 * Lightweight 60fps ambient particle + subtle constellation backdrop for the Hero section.
 * Automatically adapts to light/dark theme and pauses when offscreen or reduced-motion is enabled.
 */
export function HeroKineticCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let visible = true;
    const pointer = { x: -9999, y: -9999, active: false };

    type Particle = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      hue: number;
      alpha: number;
    };

    const particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(46, Math.max(20, Math.floor((width * height) / 28000)));
      while (particles.length < targetCount) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.34,
          vy: (Math.random() - 0.5) * 0.28 - 0.06,
          r: 1.3 + Math.random() * 2.1,
          hue: Math.random() > 0.5 ? 245 : 192,
          alpha: 0.22 + Math.random() * 0.38
        });
      }
      if (particles.length > targetCount) {
        particles.length = targetCount;
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const draw = () => {
      rafId = window.requestAnimationFrame(draw);
      if (!visible || width === 0 || height === 0) return;

      const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
      ctx.clearRect(0, 0, width, height);

      // Subtle mouse-following aura on the hero canvas
      if (pointer.active) {
        const aura = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 240);
        aura.addColorStop(0, isDark ? 'rgba(99, 102, 241, 0.16)' : 'rgba(91, 77, 232, 0.09)');
        aura.addColorStop(0.5, isDark ? 'rgba(34, 211, 238, 0.07)' : 'rgba(6, 182, 212, 0.04)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, width, height);
      }

      // Move & render particles
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 18000 && distSq > 1) {
            const force = (1 - Math.sqrt(distSq) / 134) * 0.28;
            p.x += (dx / Math.sqrt(distSq)) * force;
            p.y += (dy / Math.sqrt(distSq)) * force;
          }
        }

        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;
        if (p.y < -12) p.y = height + 12;
        if (p.y > height + 12) p.y = -12;

        // Connect nearby particles with crisp translucent threads
        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 128) {
            const lineAlpha = (1 - dist / 128) * (isDark ? 0.18 : 0.11);
            ctx.strokeStyle = `hsla(${p.hue}, 82%, ${isDark ? 68 : 52}%, ${lineAlpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = `hsla(${p.hue}, 88%, ${isDark ? 72 : 54}%, ${isDark ? p.alpha : p.alpha * 0.72})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="kinetic-hero-canvas" aria-hidden="true" />;
}

/**
 * Interactive 3D perspective tilt wrapper with specular glass sheen for the Hero dashboard preview.
 */
export function TiltStage({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 9; // -4.5deg .. +4.5deg
    const rotateX = (0.5 - py) * 7; // -3.5deg .. +3.5deg

    el.style.setProperty('--tilt-rx', `${rotateX.toFixed(2)}deg`);
    el.style.setProperty('--tilt-ry', `${rotateY.toFixed(2)}deg`);
    el.style.setProperty('--spot-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--spot-y', `${(py * 100).toFixed(1)}%`);
    el.classList.add('is-tilting');
  };

  const handleMouseLeave = () => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-rx', '0deg');
    el.style.setProperty('--tilt-ry', '0deg');
    el.classList.remove('is-tilting');
  };

  return (
    <div
      ref={stageRef}
      className={cn('kinetic-tilt-stage', className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="kinetic-tilt-inner">{children}</div>
    </div>
  );
}

/**
 * Interactive spotlight card that tracks cursor coordinates to illuminate borders & glass surfaces.
 */
export function SpotlightCard({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    el.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      className={cn('kinetic-spotlight', className)}
      onMouseMove={handleMouseMove}
    >
      {children}
    </div>
  );
}

/**
 * Smoothly animates a numeric stat string (e.g. "1,248", "87%", "3") when scrolled into view.
 */
export function AnimatedStatValue({
  value,
  className
}: {
  value: string;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const [display, setDisplay] = useState(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    hasAnimatedRef.current = false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      return;
    }

    const match = value.trim().match(/^([^0-9]*)([\d,]+)(.*)$/);
    if (!match) {
      setDisplay(value);
      return;
    }

    const prefix = match[1] ?? '';
    const targetNum = Number((match[2] ?? '0').replace(/,/g, ''));
    const suffix = match[3] ?? '';
    if (!Number.isFinite(targetNum) || targetNum === 0) {
      setDisplay(value);
      return;
    }

    let rafId = 0;

    const runAnimation = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      const duration = Math.min(1250, Math.max(550, targetNum > 20 ? 1100 : 650));
      const start = performance.now();

      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        // Smooth easeOutExpo curve
        const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        const current = Math.round(targetNum * eased);
        setDisplay(`${prefix}${current.toLocaleString('en-US')}${suffix}`);
        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          rafId = 0;
        }
      };

      rafId = window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        hasAnimatedRef.current = false;
      }
    };
  }, [value]);

  return (
    <p ref={ref} className={className}>
      {display}
    </p>
  );
}
