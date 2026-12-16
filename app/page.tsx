import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Glasses,
  GraduationCap,
  Plus,
  Presentation,
  ShieldCheck
} from 'lucide-react';
import { HeroPreview } from '@/components/hero-preview';
import {
  AnimatedStatValue,
  HeroKineticCanvas,
  SpotlightCard,
  TiltStage
} from '@/components/landing-motion';
import { Reveal } from '@/components/reveal';
import { ScrollProgress } from '@/components/scroll-progress';
import { SiteFooter } from '@/components/site-footer';
import { getLandingStats } from '@/lib/landingStats';

export const dynamic = 'force-dynamic';

const features = [
  {
    icon: Glasses,
    tone: '',
    title: 'VR Studio MAX & AR Labs',
    description: 'Build 3D campus worlds with 43 assets, auto-save, and interactive AR science labs.'
  },
  {
    icon: BookOpen,
    tone: 'icon-badge--cyan',
    title: 'Courses & Auto-Graded Quizzes',
    description: 'Deliver structured lessons, timed assessments, and instant rubric grading.'
  },
  {
    icon: Award,
    tone: 'icon-badge--green',
    title: 'QR Attendance & Certificates',
    description: 'Check in via QR code, track study streaks, and issue verifiable certificates.'
  },
  {
    icon: ShieldCheck,
    tone: 'icon-badge--amber',
    title: 'Secure Role Workspaces',
    description: 'Dedicated portals for students, instructors, and admins with protected file uploads.'
  }
];

const roles = [
  {
    icon: GraduationCap,
    title: 'Students',
    description: 'Courses, quizzes, and 3D labs in one view.',
    points: ['VR Studio & AR Labs', 'Enrollments & timed quizzes', 'QR check-in & certificates']
  },
  {
    icon: Presentation,
    title: 'Instructors',
    description: 'Create, grade, and track cohorts faster.',
    points: ['Course & quiz builder', 'Grading queue & CSV export', 'QR attendance & alerts'],
    featured: true
  },
  {
    icon: Building2,
    title: 'Administrators',
    description: 'Manage users, institutions, and analytics.',
    points: ['User roles & CSV import', 'Content moderation', 'Live analytics & audit logs']
  }
];

const faqs = [
  {
    question: 'What can students build in VR Studio MAX?',
    answer: 'Students can design 3D campus worlds with 43 assets, sculpt custom models, and auto-save directly to their account.'
  },
  {
    question: 'How do instructors get accounts?',
    answer: 'Public sign-up creates student accounts; administrators assign instructor and staff roles from the Admin Console.'
  },
  {
    question: 'How are certificates verified?',
    answer: 'Completed courses generate QR-coded certificates that anyone can verify publicly at /verify.'
  }
];

export default function HomePage() {
  const stats = getLandingStats();

  return (
    <>
      <ScrollProgress />
      <main>
        {/* Hero */}
        <section className="hero hero--center">
          <div className="hero__grid" />
          <HeroKineticCanvas />
          <div className="kinetic-orbit kinetic-orbit--outer" aria-hidden="true">
            <span className="kinetic-orbit__dot" />
          </div>
          <div className="kinetic-orbit kinetic-orbit--inner" aria-hidden="true">
            <span className="kinetic-orbit__dot" />
          </div>
          <div className="hero__glow hero__glow--a" />
          <div className="hero__glow hero__glow--b" />
          <div className="container">
            <div>
              <div className="kinetic-stagger kinetic-stagger--1">
                <span className="pill kinetic-pill">
                  <span className="pill__tag">NEW</span>
                  VR Studio MAX &amp; 3D STEAM Labs
                </span>
              </div>
              <h1 className="hero__title kinetic-stagger kinetic-stagger--2">
                One STEAM platform for{' '}
                <span className="text-gradient kinetic-gradient-text">3D labs, courses, and analytics.</span>
              </h1>
              <p className="hero__lead kinetic-stagger kinetic-stagger--3">
                Build 3D VR worlds, manage courses and quizzes, and track student progress in one workspace.
              </p>
              <div className="hero__actions kinetic-stagger kinetic-stagger--4">
                <Link href="/register" className="btn btn-primary btn-lg kinetic-btn">
                  Get started <ArrowRight size={18} />
                </Link>
                <Link href="/login" className="btn btn-outline-secondary btn-lg kinetic-btn">
                  Sign in
                </Link>
              </div>
              <div className="d-flex justify-content-center kinetic-stagger kinetic-stagger--5">
                <ul className="check-list">
                  <li>43-asset VR Studio</li>
                  <li>Auto-graded quizzes</li>
                  <li>QR certificates</li>
                </ul>
              </div>
            </div>

            <TiltStage>
              <HeroPreview />
            </TiltStage>
          </div>
        </section>

        {/* Live Stats */}
        <section className="stats-strip">
          <div className="container">
            <div className="row">
              {stats.map((stat, index) => (
                <div key={stat.label} className="col-6 col-md-3">
                  <Reveal delay={index * 0.07} variant="zoom-in" className="stat-block">
                    <AnimatedStatValue
                      value={stat.value}
                      className="stat-block__value text-gradient kinetic-gradient-text"
                    />
                    <p className="stat-block__label">{stat.label}</p>
                  </Reveal>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Core Features */}
        <section id="features" className="section">
          <div className="container">
            <Reveal className="section-head">
              <span className="eyebrow">Platform</span>
              <h2>Everything you need for modern STEAM learning.</h2>
            </Reveal>
            <div className="row g-4">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="col-md-6">
                    <Reveal
                      delay={(index % 2) * 0.1}
                      variant={index % 2 === 0 ? 'slide-left' : 'slide-right'}
                      className="h-100"
                    >
                      <SpotlightCard>
                        <article className="feature">
                          <span className={`icon-badge ${feature.tone}`}>
                            <Icon size={20} />
                          </span>
                          <h3>{feature.title}</h3>
                          <p>{feature.description}</p>
                        </article>
                      </SpotlightCard>
                    </Reveal>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Roles */}
        <section id="roles" className="section pt-0">
          <div className="container">
            <Reveal className="section-head">
              <span className="eyebrow">Workspaces</span>
              <h2>Built for every role.</h2>
            </Reveal>
            <div className="row g-4">
              {roles.map((role, index) => {
                const Icon = role.icon;
                return (
                  <div key={role.title} className="col-lg-4">
                    <Reveal
                      delay={index * 0.1}
                      variant={index === 0 ? 'slide-left' : index === 1 ? 'zoom-in' : 'slide-right'}
                      className="h-100"
                    >
                      <SpotlightCard>
                        <article className={`role-card ${role.featured ? 'role-card--featured' : ''}`}>
                          <div className="d-flex align-items-center gap-3">
                            <span className={`icon-badge ${role.featured ? 'icon-badge--solid' : ''}`}>
                              <Icon size={20} />
                            </span>
                            <div>
                              <h3 className="h5 fw-bold mb-0">{role.title}</h3>
                              <p className="small text-muted mb-0">{role.description}</p>
                            </div>
                          </div>
                          <ul>
                            {role.points.map((point) => (
                              <li key={point}>{point}</li>
                            ))}
                          </ul>
                        </article>
                      </SpotlightCard>
                    </Reveal>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="section pt-0">
          <div className="container">
            <Reveal className="section-head">
              <span className="eyebrow">FAQ</span>
              <h2>Quick answers</h2>
            </Reveal>
            <Reveal className="faq">
              {faqs.map((item, index) => (
                <details key={item.question} open={index === 0}>
                  <summary>
                    {item.question}
                    <Plus size={18} />
                  </summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </Reveal>
          </div>
        </section>

        {/* CTA */}
        <section className="pb-2">
          <div className="container">
            <Reveal variant="zoom-in" className="cta cta--kinetic">
              <h2>Ready to start learning?</h2>
              <p>Create your student account or sign in to open your workspace.</p>
              <div className="d-flex flex-wrap justify-content-center gap-3">
                <Link href="/register" className="btn btn-white btn-lg kinetic-btn">
                  Create account <ArrowRight size={18} />
                </Link>
                <Link href="/login" className="btn btn-ghost-white btn-lg kinetic-btn">
                  Sign in
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
