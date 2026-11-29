import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft, BarChart3, BookOpen, ShieldCheck } from 'lucide-react';
import { Brand } from '@/components/brand';
import { ThemeToggle } from '@/components/theme-toggle';

const highlights = [
  { icon: BookOpen, text: 'Courses, modules, and lessons in one place' },
  { icon: BarChart3, text: 'Progress and outcomes tracked in real time' },
  { icon: ShieldCheck, text: 'Secure, role-based access for every user' }
];

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="auth">
      <aside className="auth__aside">
        <div className="hero__grid" />
        <Brand subtitle="Learning Platform" />

        <div>
          <h2 className="auth__headline">
            Learning that&apos;s organized, measurable, and <span className="text-gradient">built for your school.</span>
          </h2>
          <ul className="list-unstyled d-grid gap-3 mt-4 mb-0">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="d-flex align-items-center gap-3">
                <span className="icon-badge icon-badge--sm">
                  <Icon size={17} />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <figure className="auth__testimonial m-0">
          <blockquote className="mb-3 text-strong">
            &ldquo;Saint Francis LMS made our blended learning experience seamless and measurable.&rdquo;
          </blockquote>
          <figcaption className="d-flex align-items-center gap-3">
            <span className="avatar avatar--sm">EC</span>
            <span className="small">
              <span className="d-block fw-semibold text-strong">Dr. Elena Cruz</span>
              <span className="text-muted">Academic Director</span>
            </span>
          </figcaption>
        </figure>
      </aside>

      <main className="auth__main">
        <div className="d-flex align-items-center justify-content-between">
          <div className="d-lg-none">
            <Brand />
          </div>
          <Link href="/" className="btn btn-link px-0 d-none d-lg-inline-flex text-muted">
            <ArrowLeft size={16} /> Back to home
          </Link>
          <ThemeToggle />
        </div>

        <div className="auth__form-wrap animate-fadeInUp">
          <h1>{title}</h1>
          <p className="text-muted mb-4">{description}</p>
          {children}
          {footer ? <div className="mt-4 text-center small text-muted">{footer}</div> : null}
        </div>
      </main>
    </div>
  );
}
