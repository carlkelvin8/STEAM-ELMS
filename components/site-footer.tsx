'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import './site-footer.css';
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
      { href: '/dashboard/ar-labs', label: 'AR / VR Studio', badge: 'MAX' },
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
    tag: 'VR Studio MAX',
    title: '43-Asset 3D Campus VR Studio with Live Thumbnails & Cloud Auto-Save',
    detail: 'Build, walk through, and publish interactive 3D VR worlds and AR labs directly in the browser.',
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
              © {currentYear} STEAM-CCW. All rights reserved.
            </span>
            <span className="sf-footer-v2__academy-badge">
              <Sparkles size={12} aria-hidden="true" />
              STEAM-CCW Academy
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

    </footer>
  );
}
