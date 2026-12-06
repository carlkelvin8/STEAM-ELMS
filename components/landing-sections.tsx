'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  Atom,
  Award,
  BarChart3,
  Bot,
  Box,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Globe2,
  Layers,
  Lock,
  Orbit,
  QrCode,
  Radio,
  ShieldCheck,
  Sparkles,
  Users,
  Zap
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Reveal } from '@/components/reveal';

type MarqueeModule = {
  id: string;
  label: string;
  tag: string;
  icon: LucideIcon;
  tone: 'primary' | 'accent' | 'teal' | 'pink' | 'amber';
};

const MARQUEE_ROW_A: MarqueeModule[] = [
  { id: 'solar-ar', label: '3D Solar System AR', tag: 'WebXR', icon: Orbit, tone: 'primary' },
  { id: 'chem-lab', label: 'Molecular Chemistry Lab', tag: 'Interactive', icon: Atom, tone: 'accent' },
  { id: 'geo-sandbox', label: '3D Geometry Sandbox', tag: 'Spatial', icon: Box, tone: 'teal' },
  { id: 'qr-checkin', label: 'Attendance QR/Code Check-In', tag: 'Instant', icon: QrCode, tone: 'amber' },
  { id: 'auto-quizzes', label: 'Auto-Graded Quizzes', tag: '0.3s Eval', icon: ClipboardCheck, tone: 'pink' }
];

const MARQUEE_ROW_B: MarqueeModule[] = [
  { id: 'live-analytics', label: 'Live Analytics Charts', tag: 'Telemetry', icon: BarChart3, tone: 'accent' },
  { id: 'ai-assistant', label: 'AI Study Assistant', tag: '24/7 Tutor', icon: Bot, tone: 'primary' },
  { id: 'certificates', label: 'Verified Certificates', tag: 'Signed', icon: Award, tone: 'teal' },
  { id: 'role-workspaces', label: 'Role-Based Workspaces', tag: 'RBAC', icon: Users, tone: 'pink' },
  { id: 'stem-sync', label: 'Real-Time Cohort Sync', tag: 'Cloud', icon: Radio, tone: 'amber' }
];

type ArLabCard = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  metrics: string;
  revealClass: string;
  delay: number;
  visual: 'solar' | 'molecule' | 'polyhedra';
};

const AR_LAB_CARDS: ArLabCard[] = [
  {
    id: 'solar-system',
    title: 'Solar System Explorer',
    subtitle: 'Planetary Mechanics & Orbits',
    description:
      'Inspect planetary tilt, orbital velocity, and gravitational resonance in an interactive 3D space-time canvas.',
    badge: 'Astrophysics AR',
    metrics: '8 Planets • Live Ephemeris',
    revealClass: 'reveal-slide-left',
    delay: 0,
    visual: 'solar'
  },
  {
    id: 'molecular-chemistry',
    title: 'Molecular Chemistry',
    subtitle: 'Covalent & Orbital Bonds',
    description:
      'Rotate electron shells, inspect valence geometry, and trigger real-time molecular bonding simulations.',
    badge: 'Chemistry Studio',
    metrics: '3D Valence • Bond Angles',
    revealClass: 'reveal-zoom-in',
    delay: 0.1,
    visual: 'molecule'
  },
  {
    id: 'polyhedra-geometry',
    title: '3D Polyhedra Geometry',
    subtitle: 'Spatial Proofs & Cross-Sections',
    description:
      'Manipulate wireframe prisms, slice planes, and unfold nets to master solid geometry visually.',
    badge: 'Spatial Math',
    metrics: 'Platonic Solids • 60 FPS',
    revealClass: 'reveal-slide-right',
    delay: 0.2,
    visual: 'polyhedra'
  }
];

type ReadinessDomain = {
  id: string;
  label: string;
  score: number;
  delta: string;
  detail: string;
};

const READINESS_DOMAINS: ReadinessDomain[] = [
  { id: 'ar-labs', label: 'AR Lab Readiness', score: 98, delta: '+4.2%', detail: 'WebGL & Spatial Assets Cached' },
  { id: 'attendance', label: 'QR Attendance Sync', score: 99, delta: 'Live', detail: 'Instant Token Verification' },
  { id: 'grading', label: 'Auto-Grader Engine', score: 94, delta: '0.3s', detail: 'Rubric & STEM Formula Eval' },
  { id: 'engagement', label: 'Cohort Engagement', score: 91, delta: '+11%', detail: 'Active Weekly Completion' }
];

function MarqueeTrack({ items, reverse = false }: { items: MarqueeModule[]; reverse?: boolean }) {
  return (
    <div className="marquee-viewport">
      <div className={`marquee-track ${reverse ? 'marquee-track--reverse' : 'marquee-track--forward'}`}>
        {[0, 1].map((dupIndex) => (
          <div
            key={dupIndex}
            className="marquee-group"
            aria-hidden={dupIndex === 1 ? true : undefined}
          >
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <div key={`${dupIndex}-${item.id}`} className={`marquee-pill marquee-pill--${item.tone}`}>
                  <span className="marquee-pill__icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <span className="marquee-pill__label">{item.label}</span>
                  <span className="marquee-pill__tag">{item.tag}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function ArVisualStage({ visual }: { visual: ArLabCard['visual'] }) {
  if (visual === 'solar') {
    return (
      <div className="ar-stage ar-stage--solar" aria-hidden="true">
        <div className="ar-stage__grid" />
        <div className="solar-sun" />
        <div className="solar-orbit solar-orbit--1">
          <span className="solar-planet solar-planet--1" />
        </div>
        <div className="solar-orbit solar-orbit--2">
          <span className="solar-planet solar-planet--2" />
        </div>
        <div className="solar-orbit solar-orbit--3">
          <span className="solar-planet solar-planet--3" />
        </div>
      </div>
    );
  }

  if (visual === 'molecule') {
    return (
      <div className="ar-stage ar-stage--molecule" aria-hidden="true">
        <div className="ar-stage__grid" />
        <div className="mol-core">
          <span className="mol-nucleus" />
          <div className="mol-ring mol-ring--a">
            <span className="mol-electron" />
          </div>
          <div className="mol-ring mol-ring--b">
            <span className="mol-electron mol-electron--accent" />
          </div>
          <div className="mol-ring mol-ring--c">
            <span className="mol-electron mol-electron--pink" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ar-stage ar-stage--polyhedra" aria-hidden="true">
      <div className="ar-stage__grid" />
      <div className="prism-scene">
        <div className="prism-cube">
          <span className="prism-face prism-face--front" />
          <span className="prism-face prism-face--back" />
          <span className="prism-face prism-face--left" />
          <span className="prism-face prism-face--right" />
          <span className="prism-face prism-face--top" />
          <span className="prism-face prism-face--bottom" />
        </div>
      </div>
    </div>
  );
}

export function LandingShowcaseSections() {
  const [activeDomainId, setActiveDomainId] = useState<string>(READINESS_DOMAINS[0].id);
  const activeDomain =
    READINESS_DOMAINS.find((domain) => domain.id === activeDomainId) ?? READINESS_DOMAINS[0];

  return (
    <>
      <style>{`
        /* ================================================================
           1. STEAM Infinite Dual-Track Marquee
           ================================================================ */
        .marquee-section {
          position: relative;
          padding: 4.5rem 0;
          overflow: hidden;
          background:
            radial-gradient(ellipse 70% 55% at 50% 0%, rgba(var(--primary-rgb), 0.08), transparent 70%),
            var(--bg);
          border-top: 1px solid var(--border);
          border-bottom: 1px solid var(--border);
        }

        .marquee-header {
          text-align: center;
          max-width: 680px;
          margin: 0 auto 2.5rem;
        }

        .marquee-header h2 {
          font-size: clamp(1.65rem, 2.8vw, 2.35rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          color: var(--text-strong);
          margin: 0.75rem 0 0.65rem;
        }

        .marquee-header p {
          color: var(--muted);
          margin: 0;
          font-size: 1rem;
        }

        .marquee-stack {
          display: flex;
          flex-direction: column;
          gap: 1.1rem;
        }

        .marquee-viewport {
          position: relative;
          width: 100%;
          overflow: hidden;
          padding: 0.35rem 0;
          -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 8%, #000 92%, transparent 100%);
          mask-image: linear-gradient(90deg, transparent 0%, #000 8%, #000 92%, transparent 100%);
        }

        .marquee-track {
          display: flex;
          width: max-content;
          will-change: transform;
        }

        .marquee-track--forward {
          animation: sfMarqueeForward 34s linear infinite;
        }

        .marquee-track--reverse {
          animation: sfMarqueeReverse 38s linear infinite;
        }

        .marquee-viewport:hover .marquee-track,
        .marquee-viewport:focus-within .marquee-track {
          animation-play-state: paused;
        }

        .marquee-group {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding-right: 1rem;
        }

        .marquee-pill {
          --pill-glow: rgba(var(--primary-rgb), 0.28);
          --pill-color: var(--primary);
          display: inline-flex;
          align-items: center;
          gap: 0.7rem;
          padding: 0.72rem 1.1rem;
          border-radius: 999px;
          background: var(--surface);
          border: 1px solid var(--border);
          box-shadow: 0 4px 16px -6px rgba(0, 0, 0, 0.12), 0 0 0 1px transparent;
          color: var(--text-strong);
          white-space: nowrap;
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
                      border-color 0.25s ease,
                      box-shadow 0.25s ease;
        }

        .marquee-pill:hover {
          transform: translateY(-3px) scale(1.02);
          border-color: var(--pill-color);
          box-shadow: 0 10px 28px -8px var(--pill-glow), 0 0 18px -4px var(--pill-glow);
        }

        .marquee-pill--primary {
          --pill-color: var(--primary);
          --pill-glow: rgba(var(--primary-rgb), 0.35);
        }

        .marquee-pill--accent {
          --pill-color: var(--accent);
          --pill-glow: rgba(14, 165, 233, 0.35);
        }

        .marquee-pill--teal {
          --pill-color: var(--c-teal);
          --pill-glow: rgba(20, 184, 166, 0.35);
        }

        .marquee-pill--pink {
          --pill-color: var(--c-pink);
          --pill-glow: rgba(220, 63, 166, 0.32);
        }

        .marquee-pill--amber {
          --pill-color: var(--c-orange);
          --pill-glow: rgba(242, 98, 46, 0.32);
        }

        .marquee-pill__icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 999px;
          background: color-mix(in srgb, var(--pill-color) 14%, transparent);
          color: var(--pill-color);
          box-shadow: 0 0 14px var(--pill-glow);
          flex-shrink: 0;
        }

        .marquee-pill__label {
          font-size: 0.92rem;
          font-weight: 650;
          letter-spacing: -0.01em;
        }

        .marquee-pill__tag {
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          padding: 0.18rem 0.55rem;
          border-radius: 999px;
          background: var(--surface-2);
          color: var(--muted);
          border: 1px solid var(--border);
        }

        @keyframes sfMarqueeForward {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }

        @keyframes sfMarqueeReverse {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }

        /* ================================================================
           2. Interactive 3D AR Labs & STEM Studio Showcase
           ================================================================ */
        .ar-showcase-section {
          position: relative;
          padding: 6.5rem 0;
          overflow: hidden;
        }

        .js .reveal.reveal-slide-left {
          transform: translateX(-36px);
        }

        .js .reveal.reveal-zoom-in {
          transform: scale(0.92) translateY(18px);
        }

        .js .reveal.reveal-slide-right {
          transform: translateX(36px);
        }

        .js .reveal.reveal-slide-left.is-visible,
        .js .reveal.reveal-zoom-in.is-visible,
        .js .reveal.reveal-slide-right.is-visible {
          transform: none;
        }

        .ar-card {
          position: relative;
          display: flex;
          flex-direction: column;
          height: 100%;
          border-radius: 1.35rem;
          background: var(--surface);
          border: 1px solid var(--border);
          overflow: hidden;
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
                      border-color 0.35s ease,
                      box-shadow 0.35s ease;
        }

        .ar-card::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(135deg, rgba(var(--primary-rgb), 0.45), rgba(14, 165, 233, 0.35), transparent 65%);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0;
          transition: opacity 0.35s ease;
          pointer-events: none;
        }

        .ar-card:hover {
          transform: translateY(-6px);
          border-color: rgba(var(--primary-rgb), 0.4);
          box-shadow: 0 24px 54px -18px rgba(var(--primary-rgb), 0.25);
        }

        .ar-card:hover::before {
          opacity: 1;
        }

        .ar-stage {
          position: relative;
          height: 215px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          background:
            radial-gradient(circle at 50% 45%, rgba(var(--primary-rgb), 0.16), transparent 68%),
            var(--surface-2);
          border-bottom: 1px solid var(--border);
        }

        .ar-stage__grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
            linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
          background-size: 24px 24px;
          mask-image: radial-gradient(circle at center, #000 35%, transparent 85%);
          -webkit-mask-image: radial-gradient(circle at center, #000 35%, transparent 85%);
        }

        /* Solar System Explorer Visual */
        .solar-sun {
          position: relative;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 35%, #fef08a, #f59e0b 65%, #ea580c 100%);
          box-shadow: 0 0 28px rgba(245, 158, 11, 0.75), 0 0 60px rgba(245, 158, 11, 0.35);
          animation: sfPulseScale 3.2s ease-in-out infinite;
          z-index: 2;
        }

        .solar-orbit {
          position: absolute;
          border-radius: 50%;
          border: 1px dashed rgba(var(--primary-rgb), 0.36);
          transform-style: preserve-3d;
        }

        .solar-orbit--1 {
          width: 86px;
          height: 86px;
          animation: sfOrbitSpin 5.5s linear infinite;
        }

        .solar-orbit--2 {
          width: 132px;
          height: 132px;
          border-color: rgba(14, 165, 233, 0.38);
          animation: sfOrbitSpin 9s linear infinite reverse;
        }

        .solar-orbit--3 {
          width: 176px;
          height: 176px;
          border-color: rgba(220, 63, 166, 0.28);
          animation: sfOrbitSpin 14s linear infinite;
        }

        .solar-planet {
          position: absolute;
          top: -5px;
          left: 50%;
          transform: translateX(-50%);
          border-radius: 50%;
        }

        .solar-planet--1 {
          width: 10px;
          height: 10px;
          background: var(--primary);
          box-shadow: 0 0 12px var(--primary);
        }

        .solar-planet--2 {
          width: 13px;
          height: 13px;
          top: -6.5px;
          background: var(--accent);
          box-shadow: 0 0 14px var(--accent);
        }

        .solar-planet--3 {
          width: 11px;
          height: 11px;
          background: var(--c-pink);
          box-shadow: 0 0 12px var(--c-pink);
        }

        /* Molecular Chemistry Visual */
        .mol-core {
          position: relative;
          width: 150px;
          height: 150px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .mol-nucleus {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: var(--grad);
          box-shadow: 0 0 24px rgba(var(--primary-rgb), 0.65);
          z-index: 2;
          animation: sfPulseScale 2.6s ease-in-out infinite;
        }

        .mol-ring {
          position: absolute;
          width: 132px;
          height: 52px;
          border-radius: 50%;
          border: 1.5px solid rgba(var(--primary-rgb), 0.45);
        }

        .mol-ring--a {
          animation: sfMolSpinA 4.5s linear infinite;
        }

        .mol-ring--b {
          border-color: rgba(14, 165, 233, 0.48);
          animation: sfMolSpinB 5.8s linear infinite;
        }

        .mol-ring--c {
          border-color: rgba(220, 63, 166, 0.4);
          animation: sfMolSpinC 7.2s linear infinite;
        }

        .mol-electron {
          position: absolute;
          top: -5px;
          left: 50%;
          width: 10px;
          height: 10px;
          margin-left: -5px;
          border-radius: 50%;
          background: var(--primary);
          box-shadow: 0 0 12px var(--primary);
        }

        .mol-electron--accent {
          background: var(--accent);
          box-shadow: 0 0 12px var(--accent);
        }

        .mol-electron--pink {
          background: var(--c-pink);
          box-shadow: 0 0 12px var(--c-pink);
        }

        /* 3D Polyhedra Geometry Visual */
        .prism-scene {
          perspective: 520px;
          width: 110px;
          height: 110px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .prism-cube {
          position: relative;
          width: 72px;
          height: 72px;
          transform-style: preserve-3d;
          animation: sfCubeFloat 8s linear infinite;
        }

        .prism-face {
          position: absolute;
          inset: 0;
          border: 1.5px solid rgba(14, 165, 233, 0.72);
          background: linear-gradient(135deg, rgba(var(--primary-rgb), 0.14), rgba(14, 165, 233, 0.08));
          box-shadow: inset 0 0 16px rgba(var(--primary-rgb), 0.22);
          backface-visibility: visible;
        }

        .prism-face--front  { transform: translateZ(36px); }
        .prism-face--back   { transform: rotateY(180deg) translateZ(36px); }
        .prism-face--right  { transform: rotateY(90deg) translateZ(36px); }
        .prism-face--left   { transform: rotateY(-90deg) translateZ(36px); }
        .prism-face--top    { transform: rotateX(90deg) translateZ(36px); }
        .prism-face--bottom { transform: rotateX(-90deg) translateZ(36px); }

        .ar-card__body {
          display: flex;
          flex-direction: column;
          flex: 1 1 auto;
          padding: 1.5rem;
        }

        .ar-card__meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          margin-bottom: 0.85rem;
        }

        .ar-card__badge {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.74rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          padding: 0.26rem 0.65rem;
          border-radius: 999px;
          background: rgba(var(--primary-rgb), 0.11);
          color: var(--primary);
        }

        .ar-card__metrics {
          font-size: 0.76rem;
          font-weight: 600;
          color: var(--muted);
        }

        .ar-card__title {
          font-size: 1.25rem;
          font-weight: 750;
          letter-spacing: -0.02em;
          color: var(--text-strong);
          margin: 0 0 0.25rem;
        }

        .ar-card__subtitle {
          font-size: 0.86rem;
          font-weight: 600;
          color: var(--accent);
          margin: 0 0 0.75rem;
        }

        .ar-card__desc {
          color: var(--muted);
          font-size: 0.94rem;
          line-height: 1.55;
          margin: 0 0 1.4rem;
          flex: 1 1 auto;
        }

        .ar-card__link {
          display: inline-flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
          padding: 0.7rem 1rem;
          border-radius: 0.85rem;
          background: var(--surface-2);
          border: 1px solid var(--border);
          color: var(--text-strong);
          font-size: 0.88rem;
          font-weight: 650;
          text-decoration: none;
          transition: background-color 0.25s ease, border-color 0.25s ease, color 0.25s ease, transform 0.25s ease;
        }

        .ar-card__link:hover {
          background: var(--grad);
          border-color: transparent;
          color: #ffffff;
          transform: translateY(-1px);
        }

        @keyframes sfOrbitSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes sfPulseScale {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.08); }
        }

        @keyframes sfMolSpinA {
          from { transform: rotate(25deg) rotateZ(0deg); }
          to { transform: rotate(25deg) rotateZ(360deg); }
        }

        @keyframes sfMolSpinB {
          from { transform: rotate(85deg) rotateZ(0deg); }
          to { transform: rotate(85deg) rotateZ(360deg); }
        }

        @keyframes sfMolSpinC {
          from { transform: rotate(145deg) rotateZ(0deg); }
          to { transform: rotate(145deg) rotateZ(360deg); }
        }

        @keyframes sfCubeFloat {
          0%   { transform: rotateX(20deg) rotateY(0deg) translateY(0); }
          50%  { transform: rotateX(200deg) rotateY(180deg) translateY(-6px); }
          100% { transform: rotateX(380deg) rotateY(360deg) translateY(0); }
        }

        /* ================================================================
           3. Live Platform Telemetry & Security Bento
           ================================================================ */
        .telemetry-bento {
          position: relative;
          padding: 6rem 0;
          background:
            radial-gradient(ellipse 65% 50% at 80% 15%, rgba(14, 165, 233, 0.08), transparent 65%),
            radial-gradient(ellipse 60% 50% at 15% 85%, rgba(var(--primary-rgb), 0.09), transparent 65%);
        }

        .bento-grid {
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 1.35rem;
        }

        .bento-card {
          position: relative;
          border-radius: 1.35rem;
          background: var(--surface);
          border: 1px solid var(--border);
          padding: 1.75rem;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition: transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
        }

        .bento-card::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1.5px;
          background: linear-gradient(125deg, var(--primary), var(--accent), rgba(220, 63, 166, 0.65), var(--primary));
          background-size: 220% 220%;
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0.32;
          animation: sfBorderFlow 6s ease infinite;
          pointer-events: none;
        }

        .bento-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 22px 46px -18px rgba(var(--primary-rgb), 0.22);
        }

        .bento-card:hover::before {
          opacity: 0.9;
        }

        .bento-card--sync { grid-column: span 7; }
        .bento-card--security { grid-column: span 5; }
        .bento-card--grader { grid-column: span 5; }
        .bento-card--readiness { grid-column: span 7; }

        @media (max-width: 991.98px) {
          .bento-card--sync,
          .bento-card--security,
          .bento-card--grader,
          .bento-card--readiness {
            grid-column: span 12;
          }
        }

        .bento-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 1rem;
          margin-bottom: 1.25rem;
        }

        .bento-kicker {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: var(--primary);
          margin-bottom: 0.4rem;
        }

        .bento-title {
          font-size: 1.25rem;
          font-weight: 750;
          letter-spacing: -0.02em;
          color: var(--text-strong);
          margin: 0;
        }

        .bento-desc {
          color: var(--muted);
          font-size: 0.92rem;
          margin: 0.45rem 0 0;
          line-height: 1.55;
        }

        .live-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--success);
          box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.55);
          animation: sfLiveDot 1.8s ease-out infinite;
          display: inline-block;
        }

        /* Sync Pulse Radar */
        .pulse-radar {
          position: relative;
          width: 84px;
          height: 84px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .pulse-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 1.5px solid var(--accent);
          opacity: 0;
          animation: sfRadarPulse 2.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }

        .pulse-ring--2 {
          animation-delay: 0.85s;
        }

        .pulse-ring--3 {
          animation-delay: 1.7s;
        }

        .pulse-core {
          position: relative;
          z-index: 2;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: var(--grad);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 20px rgba(var(--primary-rgb), 0.45);
        }

        .sync-bars {
          display: flex;
          align-items: flex-end;
          gap: 0.4rem;
          height: 44px;
          padding: 0.65rem 0.9rem;
          border-radius: 0.9rem;
          background: var(--surface-2);
          border: 1px solid var(--border);
        }

        .sync-bar {
          flex: 1;
          border-radius: 999px;
          background: linear-gradient(180deg, var(--accent), var(--primary));
          animation: sfEqualizer 1.6s ease-in-out infinite alternate;
        }

        .sync-metrics-row {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
          margin-top: 1rem;
        }

        .telemetry-chip {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          padding: 0.38rem 0.75rem;
          border-radius: 999px;
          background: var(--surface-2);
          border: 1px solid var(--border);
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-strong);
        }

        /* Security Shield Visual */
        .shield-emblem {
          position: relative;
          width: 58px;
          height: 58px;
          border-radius: 1rem;
          background: linear-gradient(135deg, rgba(var(--primary-rgb), 0.16), rgba(14, 165, 233, 0.14));
          border: 1px solid rgba(var(--primary-rgb), 0.3);
          color: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .role-matrix {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0.55rem;
          margin-top: 1.25rem;
        }

        .role-pill {
          padding: 0.6rem 0.65rem;
          border-radius: 0.85rem;
          background: var(--surface-2);
          border: 1px solid var(--border);
          text-align: center;
        }

        .role-pill__name {
          display: block;
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--text-strong);
        }

        .role-pill__scope {
          display: block;
          font-size: 0.68rem;
          color: var(--muted);
          margin-top: 0.15rem;
        }

        /* Auto-Grader Speed */
        .grader-meter {
          margin-top: 1.2rem;
          padding: 1rem;
          border-radius: 1rem;
          background: var(--surface-2);
          border: 1px solid var(--border);
        }

        .grader-meter__head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          margin-bottom: 0.6rem;
        }

        .grader-meter__val {
          font-size: 1.85rem;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: var(--text-strong);
        }

        .grader-track {
          position: relative;
          height: 10px;
          border-radius: 999px;
          background: rgba(var(--primary-rgb), 0.12);
          overflow: hidden;
        }

        .grader-fill {
          width: 94%;
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg, var(--primary), var(--accent));
          position: relative;
        }

        .grader-fill::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.45), transparent);
          animation: sfShimmerSweep 2.2s linear infinite;
        }

        /* Interactive Readiness Card */
        .readiness-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin: 1.15rem 0 1rem;
        }

        .readiness-tab {
          border: 1px solid var(--border);
          background: var(--surface-2);
          color: var(--muted);
          padding: 0.42rem 0.85rem;
          border-radius: 999px;
          font-size: 0.8rem;
          font-weight: 650;
          transition: all 0.2s ease;
        }

        .readiness-tab:hover {
          color: var(--text-strong);
          border-color: rgba(var(--primary-rgb), 0.4);
        }

        .readiness-tab.is-active {
          background: var(--grad);
          border-color: transparent;
          color: #ffffff;
          box-shadow: 0 6px 18px -6px rgba(var(--primary-rgb), 0.5);
        }

        .readiness-panel {
          padding: 1.1rem 1.2rem;
          border-radius: 1rem;
          background: var(--surface-2);
          border: 1px solid var(--border);
        }

        .readiness-panel__row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          margin-bottom: 0.65rem;
        }

        .readiness-panel__score {
          font-size: 1.7rem;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: var(--text-strong);
        }

        .readiness-bar {
          height: 8px;
          border-radius: 999px;
          background: rgba(var(--primary-rgb), 0.14);
          overflow: hidden;
        }

        .readiness-bar__fill {
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg, var(--primary), var(--accent));
          transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
        }

        @keyframes sfBorderFlow {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }

        @keyframes sfRadarPulse {
          0%   { transform: scale(0.45); opacity: 0.85; }
          100% { transform: scale(1.25); opacity: 0; }
        }

        @keyframes sfLiveDot {
          0%   { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.6); }
          70%  { box-shadow: 0 0 0 8px rgba(22, 163, 74, 0); }
          100% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0); }
        }

        @keyframes sfEqualizer {
          0%   { height: 28%; opacity: 0.65; }
          100% { height: 95%; opacity: 1; }
        }

        @keyframes sfShimmerSweep {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        @media (prefers-reduced-motion: reduce) {
          .marquee-track--forward,
          .marquee-track--reverse,
          .solar-sun,
          .solar-orbit,
          .mol-nucleus,
          .mol-ring,
          .prism-cube,
          .bento-card::before,
          .pulse-ring,
          .live-dot,
          .sync-bar,
          .grader-fill::after {
            animation: none !important;
          }
        }
      `}</style>

      {/* 1. STEAM Infinite Dual-Track Marquee */}
      <section className="marquee-section" aria-label="STEAM Platform Modules">
        <div className="container">
          <Reveal className="marquee-header">
            <span className="eyebrow">
              <Sparkles size={14} />
              Connected STEAM Ecosystem
            </span>
            <h2>Every lab, quiz, and workspace in one living stream.</h2>
            <p>Hover any module to pause the stream and inspect the capabilities powering Saint Francis LMS.</p>
          </Reveal>
        </div>
        <div className="marquee-stack">
          <MarqueeTrack items={MARQUEE_ROW_A} />
          <MarqueeTrack items={MARQUEE_ROW_B} reverse />
        </div>
      </section>

      {/* 2. Interactive 3D AR Labs & STEM Studio Showcase */}
      <section className="ar-showcase-section" aria-label="Interactive 3D AR Labs and STEM Studio">
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">
              <Layers size={14} />
              3D AR Labs &amp; STEM Studio
            </span>
            <h2>Hands-on spatial labs built directly into your curriculum.</h2>
            <p>
              Launch interactive astrophysics, molecular chemistry, and 3D geometry simulations right inside the browser
              with zero extra installs.
            </p>
          </Reveal>

          <div className="row g-4">
            {AR_LAB_CARDS.map((card) => (
              <div key={card.id} className="col-lg-4">
                <Reveal delay={card.delay} className={`h-100 ${card.revealClass}`}>
                  <article className="ar-card">
                    <ArVisualStage visual={card.visual} />
                    <div className="ar-card__body">
                      <div className="ar-card__meta">
                        <span className="ar-card__badge">{card.badge}</span>
                        <span className="ar-card__metrics">{card.metrics}</span>
                      </div>
                      <h3 className="ar-card__title">{card.title}</h3>
                      <p className="ar-card__subtitle">{card.subtitle}</p>
                      <p className="ar-card__desc">{card.description}</p>
                      <Link href="/dashboard/ar-labs" className="ar-card__link">
                        <span>Explore in AR Labs</span>
                        <ArrowUpRight size={17} />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Live Platform Telemetry & Security Bento */}
      <section className="telemetry-bento" aria-label="Live Platform Telemetry and Security">
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">
              <Activity size={14} />
              Live Telemetry &amp; Trust
            </span>
            <h2>Engineered for real-time reliability and campus security.</h2>
            <p>
              Continuous synchronization, strict role-based governance, and instant assessment pipelines keep every
              cohort moving smoothly.
            </p>
          </Reveal>

          <div className="bento-grid">
            {/* Card 1: Real-Time Sync Pulse */}
            <Reveal delay={0} className="bento-card bento-card--sync">
              <div className="bento-top">
                <div>
                  <span className="bento-kicker">
                    <span className="live-dot" aria-hidden="true" />
                    Real-Time Sync Pulse
                  </span>
                  <h3 className="bento-title">Low-latency attendance &amp; progress stream</h3>
                  <p className="bento-desc">
                    QR check-ins, lesson completions, and live cohort telemetry propagate across student and instructor
                    dashboards in milliseconds.
                  </p>
                </div>
                <div className="pulse-radar" aria-hidden="true">
                  <span className="pulse-ring" />
                  <span className="pulse-ring pulse-ring--2" />
                  <span className="pulse-ring pulse-ring--3" />
                  <span className="pulse-core">
                    <Globe2 size={18} />
                  </span>
                </div>
              </div>

              <div>
                <div className="sync-bars" aria-hidden="true">
                  {[0.1, 0.35, 0.2, 0.55, 0.15, 0.45, 0.3, 0.6, 0.25, 0.5, 0.18, 0.4].map((delaySec, idx) => (
                    <span
                      key={idx}
                      className="sync-bar"
                      style={{ animationDelay: `${delaySec}s` }}
                    />
                  ))}
                </div>
                <div className="sync-metrics-row">
                  <span className="telemetry-chip">
                    <Zap size={14} /> 38 ms median sync
                  </span>
                  <span className="telemetry-chip">
                    <CheckCircle2 size={14} /> 99.98% uptime SLA
                  </span>
                </div>
              </div>
            </Reveal>

            {/* Card 2: Role-Based Security Shield */}
            <Reveal delay={0.08} className="bento-card bento-card--security">
              <div className="bento-top">
                <div>
                  <span className="bento-kicker">
                    <Lock size={13} />
                    Role-Based Security
                  </span>
                  <h3 className="bento-title">Scoped governance &amp; audit trail</h3>
                  <p className="bento-desc">
                    Enforced workspace boundaries isolate student submissions, grading controls, and admin policies.
                  </p>
                </div>
                <div className="shield-emblem" aria-hidden="true">
                  <ShieldCheck size={26} />
                </div>
              </div>

              <div className="role-matrix">
                <div className="role-pill">
                  <span className="role-pill__name">Student</span>
                  <span className="role-pill__scope">Labs &amp; Enrollments</span>
                </div>
                <div className="role-pill">
                  <span className="role-pill__name">Instructor</span>
                  <span className="role-pill__scope">Author &amp; Grade</span>
                </div>
                <div className="role-pill">
                  <span className="role-pill__name">Admin</span>
                  <span className="role-pill__scope">Audit &amp; Policy</span>
                </div>
              </div>
            </Reveal>

            {/* Card 3: Assessment Auto-Grader Speed */}
            <Reveal delay={0.14} className="bento-card bento-card--grader">
              <div className="bento-top mb-0">
                <div>
                  <span className="bento-kicker">
                    <Cpu size={13} />
                    Auto-Grader Engine
                  </span>
                  <h3 className="bento-title">Instant rubric evaluation</h3>
                  <p className="bento-desc">
                    Objective quizzes and structured STEM checkpoints return immediate feedback without instructor
                    bottlenecks.
                  </p>
                </div>
              </div>

              <div className="grader-meter">
                <div className="grader-meter__head">
                  <span className="grader-meter__val">94%</span>
                  <span className="telemetry-chip">
                    <Zap size={13} /> 0.3s avg grading
                  </span>
                </div>
                <div className="grader-track" aria-hidden="true">
                  <div className="grader-fill" />
                </div>
              </div>
            </Reveal>

            {/* Card 4: Interactive Campus Readiness Metrics */}
            <Reveal delay={0.2} className="bento-card bento-card--readiness">
              <div>
                <div className="bento-top mb-0">
                  <div>
                    <span className="bento-kicker">
                      <BarChart3 size={13} />
                      Campus Readiness
                    </span>
                    <h3 className="bento-title">Interactive operational health</h3>
                    <p className="bento-desc">
                      Select a platform pillar below to inspect live readiness benchmarks across your institution.
                    </p>
                  </div>
                </div>

                <div className="readiness-tabs" role="tablist" aria-label="Campus readiness pillars">
                  {READINESS_DOMAINS.map((domain) => {
                    const isActive = domain.id === activeDomain.id;
                    return (
                      <button
                        key={domain.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`readiness-tab ${isActive ? 'is-active' : ''}`}
                        onClick={() => setActiveDomainId(domain.id)}
                      >
                        {domain.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="readiness-panel" role="tabpanel">
                <div className="readiness-panel__row">
                  <div>
                    <div className="fw-bold text-strong">{activeDomain.label}</div>
                    <div className="small text-muted">{activeDomain.detail}</div>
                  </div>
                  <div className="text-end">
                    <span className="readiness-panel__score">{activeDomain.score}%</span>
                    <span className="d-block small fw-semibold" style={{ color: 'var(--accent)' }}>
                      {activeDomain.delta}
                    </span>
                  </div>
                </div>
                <div className="readiness-bar" aria-hidden="true">
                  <div className="readiness-bar__fill" style={{ width: `${activeDomain.score}%` }} />
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
