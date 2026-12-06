'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUp,
  ArrowUpRight,
  Award,
  Building2,
  ChevronRight,
  Cpu,
  Database,
  GraduationCap,
  Layers,
  LineChart,
  Presentation,
  Radio,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Brand } from '@/components/brand';

interface FooterLink {
  href: string;
  label: string;
  badge?: string;
}

interface FooterColumn {
  title: string;
  links: FooterLink[];
}

interface CampusUpdate {
  id: string;
  tag: string;
  title: string;
  detail: string;
  href: string;
}

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: 'Platform',
    links: [
      { href: '/#features', label: 'Features' },
      { href: '/#roles', label: 'User Roles' },
      { href: '/#workflow', label: 'How It Works' },
      { href: '/#faq', label: 'FAQ' },
    ],
  },
  {
    title: 'STEAM Labs',
    links: [
      { href: '/dashboard/ar-labs', label: '3D AR Labs', badge: 'Live' },
      { href: '/dashboard/lessons', label: 'Interactive Lessons' },
      { href: '/dashboard/assessments', label: 'Assessments' },
      { href: '/dashboard/certificates', label: 'Certificates' },
    ],
  },
  {
    title: 'Workspaces',
    links: [
      { href: '/dashboard', label: 'Student Portal' },
      { href: '/instructor', label: 'Instructor Studio' },
      { href: '/admin', label: 'Admin Console' },
      { href: '/dashboard/analytics', label: 'Live Analytics' },
    ],
  },
  {
    title: 'Account',
    links: [
      { href: '/login', label: 'Sign In' },
      { href: '/register', label: 'Create Account' },
      { href: '/reset-password', label: 'Reset Password' },
      { href: '/verify', label: 'Verify Credential' },
    ],
  },
];

const ROLE_LAUNCHERS = [
  {
    href: '/dashboard',
    label: 'Student',
    icon: GraduationCap,
    tone: 'blue',
  },
  {
    href: '/instructor',
    label: 'Instructor',
    icon: Presentation,
    tone: 'indigo',
  },
  {
    href: '/admin',
    label: 'Admin',
    icon: Building2,
    tone: 'teal',
  },
] as const;

const CAMPUS_UPDATES: CampusUpdate[] = [
  {
    id: 'ar-engine',
    tag: 'STEAM 3D',
    title: 'WebXR & 3D AR Lab Engine v2.4 active across all cohorts',
    detail: 'Explore interactive molecular, robotics, and physics simulations directly in browser.',
    href: '/dashboard/ar-labs',
  },
  {
    id: 'sync-bridge',
    tag: 'Telemetry',
    title: 'Dual-write SQLite + Supabase real-time sync verified',
    detail: 'Zero-latency attendance, grading, and progress synchronization across all 3 portals.',
    href: '/dashboard/analytics',
  },
  {
    id: 'cert-verify',
    tag: 'Credentials',
    title: 'Instant verifiable STEAM completion certificates enabled',
    detail: 'Public cryptographic credential lookup available for students and institutions.',
    href: '/verify',
  },
];

const TRUST_BADGES = [
  { label: 'Role-Based RBAC', icon: ShieldCheck },
  { label: '3D AR STEAM Labs', icon: Cpu },
  { label: 'Real-Time Analytics', icon: LineChart },
  { label: 'Instant Certificates', icon: Award },
] as const;

export function SiteFooter() {
  const [activeUpdateIndex, setActiveUpdateIndex] = useState(0);
  const currentYear = new Date().getFullYear();
  const activeUpdate = CAMPUS_UPDATES[activeUpdateIndex];

  const handleBackToTop = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCycleUpdate = () => {
    setActiveUpdateIndex((prev) => (prev + 1) % CAMPUS_UPDATES.length);
  };

  return (
    <footer className="sf-footer-v2" aria-label="Site footer">
      <div className="sf-footer-v2__aurora" aria-hidden="true" />
      <div className="sf-footer-v2__glow sf-footer-v2__glow--left" aria-hidden="true" />
      <div className="sf-footer-v2__glow sf-footer-v2__glow--right" aria-hidden="true" />

      <div className="container position-relative">
        <div className="row g-4 g-xl-5 align-items-stretch">
          {/* Left Column: Brand, Tagline, Live System Telemetry & Quick Role Launchers */}
          <div className="col-lg-4 d-flex flex-column">
            <div className="sf-footer-v2__brand-panel h-100 d-flex flex-column justify-content-between">
              <div>
                <Brand subtitle="Learning Platform" />
                <p className="sf-footer-v2__tagline">
                  Architectural STEAM learning infrastructure uniting interactive 3D AR labs,
                  real-time telemetry, and role-governed academic workflows.
                </p>

                {/* Live System Telemetry Glass Card */}
                <div className="sf-footer-v2__telemetry" role="status" aria-live="polite">
                  <div className="sf-footer-v2__telemetry-head">
                    <span className="sf-footer-v2__status-pill">
                      <span className="sf-footer-v2__pulse-dot" aria-hidden="true" />
                      All systems operational
                    </span>
                    <Activity size={14} className="sf-footer-v2__telemetry-icon" aria-hidden="true" />
                  </div>

                  <div className="sf-footer-v2__telemetry-metrics">
                    <div className="sf-footer-v2__metric">
                      <Layers size={13} aria-hidden="true" />
                      <span>3 Active Portals</span>
                    </div>
                    <div className="sf-footer-v2__metric">
                      <Database size={13} aria-hidden="true" />
                      <span>SQLite + Supabase Sync</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Role Launcher Pills */}
              <div className="sf-footer-v2__launchers">
                <span className="sf-footer-v2__eyebrow">Quick Role Launchers</span>
                <div className="sf-footer-v2__pill-row">
                  {ROLE_LAUNCHERS.map((launcher) => {
                    const Icon = launcher.icon;
                    return (
                      <Link
                        key={launcher.href}
                        href={launcher.href}
                        className={`sf-footer-v2__role-pill sf-footer-v2__role-pill--${launcher.tone}`}
                      >
                        <Icon size={14} aria-hidden="true" />
                        <span>{launcher.label}</span>
                        <ArrowUpRight size={13} className="sf-footer-v2__pill-arrow" aria-hidden="true" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: 4 Navigation Columns, Interactive Quick Campus Updates & Trust Badges */}
          <div className="col-lg-8 d-flex flex-column">
            <div className="sf-footer-v2__nav-panel h-100 d-flex flex-column justify-content-between">
              <div className="row g-4">
                {FOOTER_COLUMNS.map((column) => (
                  <div key={column.title} className="col-6 col-sm-3">
                    <h4 className="sf-footer-v2__col-title">{column.title}</h4>
                    <ul className="sf-footer-v2__col-list">
                      {column.links.map((link) => (
                        <li key={link.href}>
                          <Link href={link.href} className="sf-footer-v2__nav-link">
                            <span>{link.label}</span>
                            {link.badge ? (
                              <span className="sf-footer-v2__link-badge">{link.badge}</span>
                            ) : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="sf-footer-v2__lower-stack">
                {/* Interactive Quick Campus Updates Strip */}
                <div className="sf-footer-v2__updates">
                  <div className="sf-footer-v2__updates-top">
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <span className="sf-footer-v2__updates-label">
                        <Radio size={13} aria-hidden="true" />
                        Quick Campus Updates
                      </span>
                      <span className="sf-footer-v2__updates-tag">{activeUpdate.tag}</span>
                    </div>

                    <div className="d-flex align-items-center gap-1">
                      {CAMPUS_UPDATES.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveUpdateIndex(idx)}
                          className={`sf-footer-v2__dot-btn ${
                            idx === activeUpdateIndex ? 'is-active' : ''
                          }`}
                          aria-label={`Show update ${idx + 1}: ${item.tag}`}
                          aria-pressed={idx === activeUpdateIndex}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={handleCycleUpdate}
                        className="sf-footer-v2__cycle-btn"
                        aria-label="Next campus update"
                      >
                        Next <ChevronRight size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="sf-footer-v2__updates-body">
                    <div className="min-w-0">
                      <p className="sf-footer-v2__updates-title">{activeUpdate.title}</p>
                      <p className="sf-footer-v2__updates-detail">{activeUpdate.detail}</p>
                    </div>
                    <Link href={activeUpdate.href} className="sf-footer-v2__updates-link">
                      Explore <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {/* Trust Badges Row */}
                <div className="sf-footer-v2__trust-row" aria-label="Platform capabilities">
                  {TRUST_BADGES.map((badge) => {
                    const Icon = badge.icon;
                    return (
                      <span key={badge.label} className="sf-footer-v2__trust-badge">
                        <Icon size={14} aria-hidden="true" />
                        <span>{badge.label}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="sf-footer-v2__legal">
          <div className="d-flex flex-wrap align-items-center gap-3">
            <span className="sf-footer-v2__copyright">
              © {currentYear} Saint Francis LMS. All rights reserved.
            </span>
            <span className="sf-footer-v2__academy-badge">
              <Sparkles size={12} aria-hidden="true" />
              Saint Francis Academy
            </span>
          </div>

          <button
            type="button"
            onClick={handleBackToTop}
            className="sf-footer-v2__top-btn"
            aria-label="Back to top"
          >
            <span>Back to top</span>
            <span className="sf-footer-v2__top-icon" aria-hidden="true">
              <ArrowUp size={13} />
            </span>
          </button>
        </div>
      </div>

      <style>{`
        .sf-footer-v2 {
          position: relative;
          overflow: hidden;
          margin-top: 4rem;
          padding: 3.75rem 0 2.25rem;
          background: var(--bg-soft);
          border-top: 1px solid var(--border);
          color: var(--text);
        }

        .sf-footer-v2__aurora {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(
            90deg,
            var(--c-blue),
            var(--primary),
            var(--c-pink),
            var(--c-teal),
            var(--c-blue)
          );
          background-size: 240% 100%;
          animation: sfAuroraShift 9s ease infinite;
        }

        .sf-footer-v2__glow {
          position: absolute;
          pointer-events: none;
          border-radius: 999px;
          filter: blur(72px);
          opacity: 0.32;
        }

        .sf-footer-v2__glow--left {
          top: -90px;
          left: -80px;
          width: 340px;
          height: 240px;
          background: radial-gradient(circle, rgba(var(--primary-rgb), 0.35), transparent 70%);
        }

        .sf-footer-v2__glow--right {
          bottom: -110px;
          right: -60px;
          width: 360px;
          height: 260px;
          background: radial-gradient(circle, rgba(14, 165, 233, 0.28), transparent 70%);
        }

        .sf-footer-v2__brand-panel,
        .sf-footer-v2__nav-panel {
          position: relative;
          padding: 1.5rem;
          border-radius: 1.25rem;
          background: var(--surface);
          border: 1px solid var(--border);
          box-shadow: var(--shadow-sm);
        }

        .sf-footer-v2__tagline {
          margin: 0.95rem 0 1.25rem;
          font-size: 0.9rem;
          line-height: 1.6;
          color: var(--muted);
        }

        .sf-footer-v2__telemetry {
          padding: 0.95rem 1rem;
          border-radius: 0.95rem;
          background: var(--glass);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid var(--border-strong);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
        }

        .sf-footer-v2__telemetry-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
          margin-bottom: 0.7rem;
        }

        .sf-footer-v2__status-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-strong);
        }

        .sf-footer-v2__pulse-dot {
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: var(--success);
          box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.55);
          animation: sfTelemetryPulse 2.2s infinite;
          flex-shrink: 0;
        }

        .sf-footer-v2__telemetry-icon {
          color: var(--primary);
        }

        .sf-footer-v2__telemetry-metrics {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .sf-footer-v2__metric {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.3rem 0.6rem;
          border-radius: 999px;
          background: var(--surface-2);
          border: 1px solid var(--border);
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--text);
        }

        .sf-footer-v2__launchers {
          margin-top: 1.35rem;
          padding-top: 1.15rem;
          border-top: 1px solid var(--border);
        }

        .sf-footer-v2__eyebrow {
          display: block;
          margin-bottom: 0.65rem;
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--muted);
        }

        .sf-footer-v2__pill-row {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .sf-footer-v2__role-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.42rem 0.75rem;
          border-radius: 999px;
          font-size: 0.8rem;
          font-weight: 600;
          text-decoration: none;
          color: var(--text-strong);
          background: var(--surface-2);
          border: 1px solid var(--border);
          transition: transform 0.18s ease, border-color 0.18s ease, background-color 0.18s ease;
        }

        .sf-footer-v2__role-pill:hover {
          transform: translateY(-1px);
          border-color: var(--border-strong);
          background: var(--surface-3);
          color: var(--text-strong);
        }

        .sf-footer-v2__role-pill--blue svg:first-child {
          color: var(--c-blue);
        }

        .sf-footer-v2__role-pill--indigo svg:first-child {
          color: var(--c-indigo);
        }

        .sf-footer-v2__role-pill--teal svg:first-child {
          color: var(--c-teal);
        }

        .sf-footer-v2__pill-arrow {
          color: var(--muted);
          transition: transform 0.18s ease, color 0.18s ease;
        }

        .sf-footer-v2__role-pill:hover .sf-footer-v2__pill-arrow {
          transform: translate(1px, -1px);
          color: var(--primary);
        }

        .sf-footer-v2__col-title {
          margin: 0 0 0.85rem;
          font-size: 0.76rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--text-strong);
        }

        .sf-footer-v2__col-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: grid;
          gap: 0.55rem;
        }

        .sf-footer-v2__nav-link {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          font-size: 0.88rem;
          color: var(--muted);
          text-decoration: none;
          transition: color 0.16s ease, transform 0.16s ease;
        }

        .sf-footer-v2__nav-link:hover {
          color: var(--text-strong);
          transform: translateX(2px);
        }

        .sf-footer-v2__link-badge {
          padding: 0.1rem 0.42rem;
          border-radius: 999px;
          font-size: 0.66rem;
          font-weight: 700;
          letter-spacing: 0.03em;
          color: var(--primary);
          background: rgba(var(--primary-rgb), 0.12);
          border: 1px solid rgba(var(--primary-rgb), 0.24);
        }

        .sf-footer-v2__lower-stack {
          margin-top: 1.5rem;
          display: grid;
          gap: 1rem;
        }

        .sf-footer-v2__updates {
          padding: 0.9rem 1rem;
          border-radius: 0.95rem;
          background: var(--surface-2);
          border: 1px solid var(--border);
        }

        .sf-footer-v2__updates-top {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.6rem;
          margin-bottom: 0.55rem;
        }

        .sf-footer-v2__updates-label {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          color: var(--primary);
        }

        .sf-footer-v2__updates-tag {
          padding: 0.15rem 0.5rem;
          border-radius: 999px;
          font-size: 0.7rem;
          font-weight: 600;
          background: var(--surface);
          border: 1px solid var(--border);
          color: var(--text-strong);
        }

        .sf-footer-v2__dot-btn {
          width: 7px;
          height: 7px;
          padding: 0;
          border: 0;
          border-radius: 999px;
          background: var(--border-strong);
          cursor: pointer;
          transition: width 0.18s ease, background-color 0.18s ease;
        }

        .sf-footer-v2__dot-btn.is-active {
          width: 18px;
          background: var(--primary);
        }

        .sf-footer-v2__cycle-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.15rem;
          margin-left: 0.35rem;
          padding: 0.2rem 0.5rem;
          border-radius: 999px;
          border: 1px solid var(--border);
          background: var(--surface);
          color: var(--text-strong);
          font-size: 0.73rem;
          font-weight: 600;
          cursor: pointer;
          transition: border-color 0.16s ease, background-color 0.16s ease;
        }

        .sf-footer-v2__cycle-btn:hover {
          border-color: var(--border-strong);
          background: var(--surface-3);
        }

        .sf-footer-v2__updates-body {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
        }

        .sf-footer-v2__updates-title {
          margin: 0;
          font-size: 0.87rem;
          font-weight: 600;
          color: var(--text-strong);
        }

        .sf-footer-v2__updates-detail {
          margin: 0.15rem 0 0;
          font-size: 0.79rem;
          color: var(--muted);
        }

        .sf-footer-v2__updates-link {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--primary);
          text-decoration: none;
          white-space: nowrap;
        }

        .sf-footer-v2__updates-link:hover {
          text-decoration: underline;
        }

        .sf-footer-v2__trust-row {
          display: flex;
          flex-wrap: wrap;
          gap: 0.55rem;
          padding-top: 0.25rem;
        }

        .sf-footer-v2__trust-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.42rem;
          padding: 0.38rem 0.72rem;
          border-radius: 999px;
          background: var(--surface-2);
          border: 1px solid var(--border);
          font-size: 0.77rem;
          font-weight: 500;
          color: var(--text);
        }

        .sf-footer-v2__trust-badge svg {
          color: var(--primary);
        }

        .sf-footer-v2__legal {
          margin-top: 1.75rem;
          padding-top: 1.25rem;
          border-top: 1px solid var(--border);
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }

        .sf-footer-v2__copyright {
          font-size: 0.82rem;
          color: var(--muted);
        }

        .sf-footer-v2__academy-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.38rem;
          padding: 0.26rem 0.65rem;
          border-radius: 999px;
          font-size: 0.74rem;
          font-weight: 600;
          color: var(--text-strong);
          background: var(--surface);
          border: 1px solid var(--border);
        }

        .sf-footer-v2__academy-badge svg {
          color: var(--primary);
        }

        .sf-footer-v2__top-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.42rem 0.85rem;
          border-radius: 999px;
          background: var(--surface);
          border: 1px solid var(--border);
          color: var(--text-strong);
          font-size: 0.8rem;
          font-weight: 600;
          text-decoration: none;
          transition: border-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
        }

        @media (min-width: 768px) {
          .sf-footer-v2__top-btn {
            margin-right: 124px;
          }
        }

        .sf-footer-v2__top-btn:hover {
          border-color: var(--border-strong);
          transform: translateY(-2px);
          box-shadow: var(--shadow-sm);
          color: var(--text-strong);
        }

        .sf-footer-v2__top-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 22px;
          height: 22px;
          border-radius: 999px;
          background: rgba(var(--primary-rgb), 0.12);
          color: var(--primary);
          transition: transform 0.22s ease;
        }

        .sf-footer-v2__top-btn:hover .sf-footer-v2__top-icon {
          transform: translateY(-2px);
        }

        @keyframes sfAuroraShift {
          0% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
          100% {
            background-position: 0% 50%;
          }
        }

        @keyframes sfTelemetryPulse {
          0% {
            box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.55);
          }
          70% {
            box-shadow: 0 0 0 7px rgba(22, 163, 74, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(22, 163, 74, 0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .sf-footer-v2__aurora,
          .sf-footer-v2__pulse-dot {
            animation: none;
          }
        }
      `}</style>
    </footer>
  );
}
