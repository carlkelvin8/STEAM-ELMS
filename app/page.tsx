import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Box,
  Building2,
  ClipboardCheck,
  Glasses,
  GraduationCap,
  Plus,
  Presentation,
  ShieldCheck
} from 'lucide-react';
import { HeroPreview } from '@/components/hero-preview';
import { LandingShowcaseSections } from '@/components/landing-sections';
import { Reveal } from '@/components/reveal';
import { ScrollProgress } from '@/components/scroll-progress';
import { SiteFooter } from '@/components/site-footer';
import { getLandingStats } from '@/lib/landingStats';

export const dynamic = 'force-dynamic';

const features = [
  {
    icon: Glasses,
    tone: '',
    title: 'VR Studio MAX & 3D Maker',
    description: 'Build 3D campus worlds with 43 live-previewed assets, cloud auto-save, .GLB export, and VR walkthroughs.'
  },
  {
    icon: Box,
    tone: 'icon-badge--cyan',
    title: 'Interactive 3D AR Labs',
    description: 'Explore Solar System orbits, Molecular Chemistry bonds, and 3D Polyhedra directly in the browser.'
  },
  {
    icon: BookOpen,
    tone: 'icon-badge--green',
    title: 'Course & Lesson Studio',
    description: 'Compose modules, lessons, private file materials, student notes, bookmarks, and lesson discussions.'
  },
  {
    icon: ClipboardCheck,
    tone: 'icon-badge--amber',
    title: 'Timed Quizzes & Grading Queue',
    description: 'Auto-grade objective quizzes, review attached PDFs with rubric chips, and export gradebook CSVs.'
  },
  {
    icon: Award,
    tone: 'icon-badge--rose',
    title: 'QR Attendance & Certificates',
    description: 'Run instant QR attendance check-ins, track study streaks and leaderboards, and issue QR-verified certificates.'
  },
  {
    icon: ShieldCheck,
    tone: '',
    title: 'Hardened Security & RBAC',
    description: 'Protected by secure HTTP-only sessions, login rate limiting, magic-byte upload checks, and activity audit logs.'
  }
];

const roles = [
  {
    icon: GraduationCap,
    title: 'Students',
    description: 'A focused home for STEAM courses, quizzes, and 3D worlds.',
    points: [
      'VR Studio MAX (auto-save) & 3D AR Labs',
      'Live enrollments, timed quizzes & QR check-in',
      'Study streaks, leaderboard & QR certificates'
    ]
  },
  {
    icon: Presentation,
    title: 'Instructors',
    description: 'Build, publish, monitor, and grade from one studio.',
    points: [
      'Course, module, lesson & assessment builder',
      'Grading queue, rubric chips & CSV gradebook',
      'QR attendance, at-risk alerts & VR Gallery grading'
    ],
    featured: true
  },
  {
    icon: Building2,
    title: 'Administrators',
    description: 'Govern users, institutions, and analytics with confidence.',
    points: [
      'User & role management + bulk CSV import',
      'Institution setup & content moderation',
      'Live SQLite analytics, audit logs & reports'
    ]
  }
];

const workflow = [
  {
    step: 'Build',
    title: 'Create courses & 3D worlds',
    description: 'Compose STEAM lessons, timed assessments, and interactive 3D VR campus spaces.'
  },
  {
    step: 'Engage',
    title: 'Learn, check in & collaborate',
    description: 'Students enroll, check in via QR code, take quizzes, and sculpt 3D projects with auto-save.'
  },
  {
    step: 'Verify',
    title: 'Grade & issue credentials',
    description: 'Review submissions with rubric feedback, track at-risk alerts, and issue QR-verifiable certificates.'
  }
];

const testimonials = [
  {
    quote: 'STEAM-CCW made our blended learning experience seamless and measurable.',
    name: 'Dr. Elena Cruz',
    role: 'Academic Director'
  },
  {
    quote: 'Our instructors love the course editor and the analytics dashboards.',
    name: 'Mr. Mark Silva',
    role: 'Lead Instructor'
  }
];

const faqs = [
  {
    question: 'What can learners build in VR Studio MAX and 3D Model Maker?',
    answer:
      'Students can design 3D campus worlds using 43 procedural assets with live 3D thumbnails, sculpt custom models, export .GLB files, walk through in VR mode, and auto-save directly to their account or publish to the Class VR Gallery.'
  },
  {
    question: 'How do instructors and admins get their accounts?',
    answer:
      'Public sign-up creates student accounts automatically. Administrators create or promote instructor and staff accounts securely from the Admin Console—including bulk CSV user import.'
  },
  {
    question: 'How are certificates and student submissions secured?',
    answer:
      'Completed courses unlock QR-coded certificates verifiable publicly at /verify. Uploaded course materials and assignment files are magic-byte validated and served through authenticated private endpoints.'
  },
  {
    question: 'How do instructors track attendance and student progress?',
    answer:
      'Instructors can generate QR attendance sessions, grade submissions with rubric chips, export CSV gradebooks, and monitor at-risk learner alerts in real time.'
  }
];

function initials(name: string) {
  return name
    .replace(/^(Dr|Mr|Ms|Mrs)\.\s*/, '')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2);
}

export default function HomePage() {
  const stats = getLandingStats();

  return (
    <>
      <ScrollProgress />
      <main>
        {/* Hero */}
        <section className="hero hero--center">
          <div className="hero__grid" />
          <div className="hero__glow hero__glow--a" />
          <div className="hero__glow hero__glow--b" />
          <div className="hero__glow hero__glow--c" />
          <div className="container">
            <div className="animate-fadeInUp">
              <span className="pill">
                <span className="pill__tag">NEW</span>
                VR Studio MAX · 43 3D Assets, Auto-Save &amp; Live AR Labs
              </span>
              <h1 className="hero__title">
                One STEAM platform for <span className="text-gradient">3D VR labs, courses, and analytics.</span>
              </h1>
              <p className="hero__lead">
                Build interactive 3D VR campus worlds, deliver STEAM courses, run QR attendance and auto-graded quizzes, and issue verifiable certificates in one secure workspace.
              </p>
              <div className="hero__actions">
                <Link href="/register" className="btn btn-primary btn-lg">
                  Get started <ArrowRight size={18} />
                </Link>
                <Link href="/login" className="btn btn-outline-secondary btn-lg">
                  Try demo / Sign in
                </Link>
                <Link href="#features" className="btn btn-link btn-lg">
                  Explore features
                </Link>
              </div>
              <div className="d-flex justify-content-center">
                <ul className="check-list">
                  <li>43-asset 3D VR Studio</li>
                  <li>QR attendance &amp; auto-graded quizzes</li>
                  <li>QR-verified certificates</li>
                </ul>
              </div>
            </div>

            <HeroPreview />
          </div>
        </section>

        {/* Stats */}
        <section className="stats-strip">
          <div className="container">
            <div className="row">
              {stats.map((stat, index) => (
                <div key={stat.label} className="col-6 col-md-3">
                  <Reveal delay={index * 0.06} variant="zoom-in" className="stat-block">
                    <p className="stat-block__value text-gradient">{stat.value}</p>
                    <p className="stat-block__label">{stat.label}</p>
                  </Reveal>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="section">
          <div className="container">
            <Reveal className="section-head">
              <span className="eyebrow">What you get</span>
              <h2>Everything to deliver modern e-learning with confidence.</h2>
              <p>Built for institutions that need secure, scalable, and intuitive learning tools across students, instructors, and administrators.</p>
            </Reveal>
            <div className="row g-4">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="col-md-6 col-lg-4">
                    <Reveal delay={(index % 3) * 0.08} variant={index % 2 === 0 ? 'fade-up' : 'zoom-in'} className="h-100">
                      <article className="feature">
                        <span className={`icon-badge ${feature.tone}`}>
                          <Icon size={20} />
                        </span>
                        <h3>{feature.title}</h3>
                        <p>{feature.description}</p>
                      </article>
                    </Reveal>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Intense Animated STEAM Showcase Sections */}
        <LandingShowcaseSections />

        {/* Roles */}
        <section id="roles" className="section pt-0">
          <div className="container">
            <Reveal className="section-head">
              <span className="eyebrow">Built for every role</span>
              <h2>A platform designed for the full learning lifecycle.</h2>
              <p>From course creation to completion certificates, every experience is built to support student success and instructor efficiency.</p>
            </Reveal>
            <div className="row g-4">
              {roles.map((role, index) => {
                const Icon = role.icon;
                return (
                  <div key={role.title} className="col-lg-4">
                    <Reveal delay={index * 0.08} variant={index === 0 ? 'slide-left' : index === 1 ? 'zoom-in' : 'slide-right'} className="h-100">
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
                    </Reveal>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="section pt-0">
          <div className="container">
            <Reveal className="section-head">
              <span className="eyebrow">Workflow</span>
              <h2>Launch learning faster with guided workflows.</h2>
            </Reveal>
            <div className="row g-5 steps">
              {workflow.map((step, index) => (
                <div key={step.step} className="col-md-4">
                  <Reveal delay={index * 0.1} className="step">
                    <span className="step__num">{String(index + 1).padStart(2, '0')}</span>
                    <span className="step__label">{step.step}</span>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </Reveal>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="section pt-0">
          <div className="container">
            <Reveal className="section-head">
              <span className="eyebrow">Testimonials</span>
              <h2>Trusted by educators and learning leaders.</h2>
            </Reveal>
            <div className="row g-4">
              {testimonials.map((item, index) => (
                <div key={item.name} className="col-md-6">
                  <Reveal delay={index * 0.08} className="h-100">
                    <figure className="quote-card m-0">
                      <blockquote>&ldquo;{item.quote}&rdquo;</blockquote>
                      <figcaption className="d-flex align-items-center gap-3">
                        <span className="avatar">{initials(item.name)}</span>
                        <span>
                          <span className="d-block fw-semibold text-strong">{item.name}</span>
                          <span className="small text-muted">{item.role}</span>
                        </span>
                      </figcaption>
                    </figure>
                  </Reveal>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="section pt-0">
          <div className="container">
            <Reveal className="section-head">
              <span className="eyebrow">FAQ</span>
              <h2>Answers to the most common questions</h2>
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
            <Reveal variant="zoom-in" className="cta">
              <h2>Ready to modernize learning at your school?</h2>
              <p>Set up courses, invite your instructors, and give every student a clear view of their progress.</p>
              <div className="d-flex flex-wrap justify-content-center gap-3">
                <Link href="/register" className="btn btn-white btn-lg">
                  Create your account <ArrowRight size={18} />
                </Link>
                <Link href="/login" className="btn btn-ghost-white btn-lg">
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
