'use client';

import { useState } from 'react';
import Link from 'next/link';
import './landing-sections.css';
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
  { id: 'vr-studio', label: 'VR Studio MAX (43 3D Assets)', tag: 'Auto-Save', icon: Globe2, tone: 'primary' },
  { id: 'solar-ar', label: '3D Solar System AR', tag: 'WebGL', icon: Orbit, tone: 'accent' },
  { id: 'chem-lab', label: 'Molecular Chemistry Lab', tag: 'Interactive', icon: Atom, tone: 'teal' },
  { id: 'qr-checkin', label: 'Attendance QR Check-In', tag: 'Instant', icon: QrCode, tone: 'amber' },
  { id: 'auto-quizzes', label: 'Timed Auto-Graded Quizzes', tag: 'Rubrics', icon: ClipboardCheck, tone: 'pink' }
];

const MARQUEE_ROW_B: MarqueeModule[] = [
  { id: 'model-maker', label: '3D Model Maker & .GLB Export', tag: 'Sculpt', icon: Box, tone: 'accent' },
  { id: 'live-analytics', label: 'Streaks, Leaderboard & Analytics', tag: 'Live DB', icon: BarChart3, tone: 'primary' },
  { id: 'certificates', label: 'QR-Verified Certificates', tag: '/verify', icon: Award, tone: 'teal' },
  { id: 'role-workspaces', label: '3 Role-Based Portals', tag: 'RBAC', icon: Users, tone: 'pink' },
  { id: 'security', label: 'Rate-Limited Auth & Safe Uploads', tag: 'Hardened', icon: ShieldCheck, tone: 'amber' }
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

      {/* 1. STEAM Infinite Dual-Track Marquee */}
      <section className="marquee-section" aria-label="STEAM Platform Modules">
        <div className="container">
          <Reveal className="marquee-header">
            <span className="eyebrow">
              <Sparkles size={14} />
              Connected STEAM Ecosystem
            </span>
            <h2>Every lab, quiz, and workspace in one living stream.</h2>
            <p>Hover any module to pause the stream and inspect the capabilities powering STEAM-CCW.</p>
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
