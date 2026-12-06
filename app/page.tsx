import Link from 'next/link';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Building2,
  ClipboardCheck,
  Flame,
  GraduationCap,
  LineChart,
  Plus,
  Presentation,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { Brand } from '@/components/brand';
import { HeroPreview } from '@/components/hero-preview';
import { Reveal } from '@/components/reveal';

const stats = [
  { value: '1,248', label: 'Active learners' },
  { value: '87%', label: 'Average completion rate' },
  { value: '94%', label: 'Assessments auto-graded' },
  { value: '3', label: 'Role-tailored workspaces' }
];

const features = [
  {
    icon: BookOpen,
    tone: '',
    title: 'Course builder',
    description: 'Design lessons, modules, and learning paths with an intuitive course composer.'
  },
  {
    icon: LineChart,
    tone: 'icon-badge--cyan',
    title: 'Performance analytics',
    description: 'Measure engagement, completion, and instructor effectiveness in real time.'
  },
  {
    icon: ClipboardCheck,
    tone: 'icon-badge--green',
    title: 'Assessment workflow',
    description: 'Create quizzes, assignments, and automated grading workflows for every learner.'
  },
  {
    icon: Flame,
    tone: 'icon-badge--amber',
    title: 'Student engagement',
    description: 'Help learners stay motivated with personalized tracking and milestone nudges.'
  },
  {
    icon: Presentation,
    tone: 'icon-badge--rose',
    title: 'Instructor productivity',
    description: 'Save time using reusable content, templates, and performance dashboards.'
  },
  {
    icon: ShieldCheck,
    tone: '',
    title: 'Administrative control',
    description: 'Secure access, role management, and platform-wide audit logs for trust and governance.'
  }
];

const roles = [
  {
    icon: GraduationCap,
    title: 'Students',
    description: 'A focused home for everything they are learning.',
    points: ['Enrollments with live progress', 'Lesson queue and due dates', 'Certificates and learning history']
  },
  {
    icon: Presentation,
    title: 'Instructors',
    description: 'Build, publish, and grade from one workspace.',
    points: ['Course, module, and lesson builder', 'Assessment builder with auto-grading', 'Learner engagement reports'],
    featured: true
  },
  {
    icon: Building2,
    title: 'Administrators',
    description: 'Run the whole platform with confidence.',
    points: ['User and role management', 'Institutions and configuration', 'Moderation and scheduled reports']
  }
];

const workflow = [
  {
    step: 'Plan',
    title: 'Structure courses',
    description: 'Build curriculum with categories, modules, lessons, and resources.'
  },
  {
    step: 'Launch',
    title: 'Enroll learners',
    description: 'Invite students, assign instructors, and manage cohort access securely.'
  },
  {
    step: 'Analyze',
    title: 'Track outcomes',
    description: 'Use analytics and progress signals to improve learning pathways continuously.'
  }
];

const testimonials = [
  {
    quote: 'Saint Francis LMS made our blended learning experience seamless and measurable.',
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
    question: 'Can I manage multiple institutions in one account?',
    answer: 'Yes. The platform supports institution-level separation with role-aware access control.'
  },
  {
    question: 'Is Supabase Auth compatible with student login flows?',
    answer: 'Absolutely. It supports email/password, magic links, password reset, and secure sessions.'
  },
  {
    question: 'How do I monitor student progress?',
    answer: 'Use the dashboard to track enrollments, lesson completion, assessment results, and event analytics.'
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
  return (
    <>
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
                Role-based dashboards for every learner
              </span>
              <h1 className="hero__title">
                One learning platform for <span className="text-gradient">students, instructors, and admins.</span>
              </h1>
              <p className="hero__lead">
                Build courses, automate assessments, and track real-time outcomes in one secure workspace designed for schools and academies.
              </p>
              <div className="hero__actions">
                <Link href="#features" className="btn btn-primary btn-lg">
                  Explore features <ArrowRight size={18} />
                </Link>
              </div>
              <div className="d-flex justify-content-center">
                <ul className="check-list">
                  <li>Role-based access</li>
                  <li>Secure Supabase auth</li>
                  <li>Real-time analytics</li>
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
                  <Reveal delay={index * 0.06} className="stat-block">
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
                    <Reveal delay={(index % 3) * 0.08} className="h-100">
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
                    <Reveal delay={index * 0.08} className="h-100">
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
            <Reveal className="cta">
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

      <footer className="site-footer">
        <div className="container">
          <div className="site-footer__cta">
            <div className="min-w-0">
              <span className="site-footer__cta-eyebrow">
                <Sparkles size={12} /> Saint Francis STEAM Academy
              </span>
              <h3 className="site-footer__cta-title">Ready to elevate your STEAM learning experience?</h3>
              <p className="site-footer__cta-sub">
                Unified courses, attendance, real-time analytics, and interactive 3D AR labs in one workspace.
              </p>
            </div>
            <div className="site-footer__cta-actions">
              <Link href="/login" className="btn btn-outline-secondary">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary">
                Get started <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div className="site-footer__grid">
            <div className="site-footer__card site-footer__brand-card">
              <div>
                <Brand subtitle="Learning Platform" />
                <p className="site-footer__desc">
                  A secure, scalable Learning Management &amp; Analytics Platform for students, instructors, and administrators.
                </p>
              </div>

              <div className="site-footer__workspaces">
                <span className="site-footer__eyebrow">Jump to workspace</span>
                <div className="site-footer__ws-list">
                  <Link href="/dashboard" className="site-footer__ws-item">
                    <span className="d-flex align-items-center gap-2 min-w-0">
                      <span className="sq sq--sm sq--blue flex-shrink-0">
                        <GraduationCap size={14} />
                      </span>
                      <span className="min-w-0">
                        <span className="d-block">Student</span>
                        <span className="site-footer__ws-meta">Courses &amp; progress</span>
                      </span>
                    </span>
                    <ArrowUpRight size={15} className="site-footer__ws-arrow" />
                  </Link>
                  <Link href="/instructor" className="site-footer__ws-item">
                    <span className="d-flex align-items-center gap-2 min-w-0">
                      <span className="sq sq--sm sq--indigo flex-shrink-0">
                        <Presentation size={14} />
                      </span>
                      <span className="min-w-0">
                        <span className="d-block">Instructor</span>
                        <span className="site-footer__ws-meta">Builder &amp; grading</span>
                      </span>
                    </span>
                    <ArrowUpRight size={15} className="site-footer__ws-arrow" />
                  </Link>
                  <Link href="/admin" className="site-footer__ws-item">
                    <span className="d-flex align-items-center gap-2 min-w-0">
                      <span className="sq sq--sm sq--teal flex-shrink-0">
                        <Building2 size={14} />
                      </span>
                      <span className="min-w-0">
                        <span className="d-block">Administrator</span>
                        <span className="site-footer__ws-meta">Users &amp; governance</span>
                      </span>
                    </span>
                    <ArrowUpRight size={15} className="site-footer__ws-arrow" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="site-footer__card site-footer__nav-card">
              <div className="row g-4">
                <div className="col-6 col-sm-4">
                  <h4>Product</h4>
                  <ul>
                    <li>
                      <Link href="#features">Features</Link>
                    </li>
                    <li>
                      <Link href="#roles">Roles</Link>
                    </li>
                    <li>
                      <Link href="#workflow">How it works</Link>
                    </li>
                    <li>
                      <Link href="#faq">FAQ</Link>
                    </li>
                  </ul>
                </div>

                <div className="col-6 col-sm-4">
                  <h4>Workspaces</h4>
                  <ul>
                    <li>
                      <Link href="/dashboard">Student portal</Link>
                    </li>
                    <li>
                      <Link href="/dashboard/ar-labs">3D AR Labs</Link>
                    </li>
                    <li>
                      <Link href="/instructor">Instructor studio</Link>
                    </li>
                    <li>
                      <Link href="/admin">Admin console</Link>
                    </li>
                  </ul>
                </div>

                <div className="col-12 col-sm-4">
                  <h4>Account</h4>
                  <ul>
                    <li>
                      <Link href="/login">Sign in</Link>
                    </li>
                    <li>
                      <Link href="/register">Create account</Link>
                    </li>
                    <li>
                      <Link href="/reset-password">Reset password</Link>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="site-footer__highlights">
                <span>
                  <ShieldCheck size={14} /> Role-based security
                </span>
                <span>
                  <LineChart size={14} /> Real-time analytics
                </span>
                <span>
                  <ClipboardCheck size={14} /> Auto-graded assessments
                </span>
                <span>
                  <Sparkles size={14} /> 3D AR STEAM Labs
                </span>
              </div>
            </div>
          </div>

          <div className="site-footer__bottom">
            <div className="d-flex flex-wrap align-items-center gap-3">
              <span>© {new Date().getFullYear()} Saint Francis LMS. All rights reserved.</span>
              <span className="site-footer__status">
                <span className="site-footer__dot" aria-hidden="true" />
                All systems operational
              </span>
            </div>
            <div className="site-footer__bottom-right">
              <span className="site-footer__stack">Next.js · SQLite · Supabase</span>
              <a href="#" className="site-footer__top" aria-label="Back to top">
                Back to top <ArrowUp size={13} />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
