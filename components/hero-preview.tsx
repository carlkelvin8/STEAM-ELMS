'use client';

import { useEffect, useState, type ElementType } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  HeartPulse,
  Layers,
  Presentation,
  TrendingUp,
  Users
} from 'lucide-react';
import { ProgressRing } from '@/components/ui/progress-ring';
import { cn } from '@/utils/cn';

type Role = 'student' | 'instructor' | 'administrator';

type Preview = {
  label: string;
  color: string;
  icon: ElementType;
  title: string;
  tags: string[];
  tabs: string[];
  metrics: { label: string; value: string; icon: ElementType; color: string }[];
  rows: { title: string; detail: string; status: string; progress: number }[];
};

// Mirrors the data shown in the real dashboards so the preview matches the product.
const previews: Record<Role, Preview> = {
  student: {
    label: 'Student',
    color: 'blue',
    icon: GraduationCap,
    title: 'Welcome back, Maria',
    tags: ['Student', '18h this week', '6-day streak'],
    tabs: ['Overview', 'Enrollments', 'Lessons', 'Assessments'],
    metrics: [
      { label: 'Active courses', value: '7', icon: BookOpen, color: 'indigo' },
      { label: 'Completion', value: '74%', icon: TrendingUp, color: 'blue' },
      { label: 'Badges earned', value: '5', icon: Award, color: 'yellow' }
    ],
    rows: [
      { title: 'Digital Learning Design', detail: 'Module 4 · Lesson 2', status: 'Active', progress: 82 },
      { title: 'Foundations of Analytics', detail: 'Module 2 · Quiz', status: 'Pending', progress: 42 },
      { title: 'Intro to Instructional Design', detail: 'Final project', status: 'Active', progress: 96 }
    ]
  },
  instructor: {
    label: 'Instructor',
    color: 'yellow',
    icon: Presentation,
    title: 'Instructor workspace',
    tags: ['Instructor', '12 active courses', '1,248 learners'],
    tabs: ['Overview', 'Courses', 'Assessments', 'Reports'],
    metrics: [
      { label: 'Published lessons', value: '38', icon: Layers, color: 'indigo' },
      { label: 'Active learners', value: '1,248', icon: Users, color: 'blue' },
      { label: 'Graded', value: '72', icon: ClipboardCheck, color: 'teal' }
    ],
    rows: [
      { title: 'Course review', detail: 'Introduction to Learning Analytics', status: 'Published', progress: 87 },
      { title: 'Quiz launch', detail: 'Instructional Design Basics', status: 'Ready', progress: 100 },
      { title: 'Student feedback', detail: 'Course improvement plan', status: 'In review', progress: 60 }
    ]
  },
  administrator: {
    label: 'Administrator',
    color: 'teal',
    icon: Building2,
    title: 'Administrator console',
    tags: ['Administrator', '14 institutions', 'All systems normal'],
    tabs: ['Overview', 'Users', 'Institutions', 'Reports'],
    metrics: [
      { label: 'Institutions', value: '14', icon: Building2, color: 'indigo' },
      { label: 'Users managed', value: '9,432', icon: Users, color: 'blue' },
      { label: 'System health', value: 'Good', icon: HeartPulse, color: 'teal' }
    ],
    rows: [
      { title: 'User audit', detail: 'Review administrator activity', status: 'Complete', progress: 100 },
      { title: 'Policy update', detail: 'Apply new role controls', status: 'Pending', progress: 45 },
      { title: 'Backup verification', detail: 'Daily backup completed', status: 'Complete', progress: 100 }
    ]
  }
};

const roles: Role[] = ['student', 'instructor', 'administrator'];
const thumbColors = ['blue', 'pink', 'yellow'];
const warningStatuses = ['Pending', 'In review'];

export function HeroPreview() {
  const [role, setRole] = useState<Role>('student');
  const [autoplay, setAutoplay] = useState(true);

  // Cycle through the roles until the visitor picks one themselves.
  useEffect(() => {
    if (!autoplay || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setRole((current) => roles[(roles.indexOf(current) + 1) % roles.length]);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoplay]);

  const preview = previews[role];
  const Icon = preview.icon;

  return (
    <div className="preview-wrap animate-fadeInUp animate-delay-3">
      <div className="d-flex justify-content-center">
        <div className="role-switch" role="tablist" aria-label="Preview a workspace">
          {roles.map((item) => {
            const RoleIcon = previews[item].icon;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={item === role}
                className={cn('role-switch__btn', item === role && 'is-active')}
                onClick={() => {
                  setAutoplay(false);
                  setRole(item);
                }}
              >
                <span className={`sq sq--xs sq--${previews[item].color}`}>
                  <RoleIcon size={11} />
                </span>
                {previews[item].label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="preview-stage">
        <div className="float-card float-card--tl d-none d-lg-flex">
          <span className="sq sq--md sq--teal">
            <CheckCircle2 size={16} />
          </span>
          <span>
            <strong>Quiz graded</strong>
            <span className="text-muted">Score 94% · just now</span>
          </span>
        </div>

        <div className="preview" aria-hidden="true">
          <div className="mockup__bar">
            <span className="mockup__dot" />
            <span className="mockup__dot" />
            <span className="mockup__dot" />
            <span className="mockup__url">lms.saintfrancis.edu/{role === 'student' ? 'dashboard' : role === 'instructor' ? 'instructor' : 'admin'}</span>
          </div>

          <div className="preview__body">
            <aside className="preview__side">
              <div className="d-flex align-items-center gap-2 mb-3 px-1">
                <span className="sq sq--xs sq--indigo">
                  <GraduationCap size={11} />
                </span>
                <span className="fw-bold text-strong">Saint Francis</span>
              </div>
              <p className="preview__label">Workspaces</p>
              {roles.map((item) => {
                const RoleIcon = previews[item].icon;
                return (
                  <div key={item} className={cn('preview__nav', item === role && 'is-active')}>
                    <span className={`sq sq--xs sq--${previews[item].color}`}>
                      <RoleIcon size={10} />
                    </span>
                    {previews[item].label}
                  </div>
                );
              })}
              <p className="preview__label">In this workspace</p>
              {preview.tabs.map((tab) => (
                <div key={tab} className="preview__nav">
                  <span className="preview__dot" />
                  {tab}
                </div>
              ))}
            </aside>

            <div className="preview__main">
              <div className="preview__header">
                <div className="d-flex align-items-center gap-2">
                  <span className={`sq sq--xs sq--${preview.color}`}>
                    <Icon size={11} />
                  </span>
                  <span className="fw-bold text-strong">{preview.label} workspace</span>
                  <span className="tag d-none d-sm-inline-flex">Saint Francis Academy</span>
                </div>
                <div className="preview__tabs">
                  {preview.tabs.map((tab, index) => (
                    <span key={tab} className={cn('ws-tab', index === 0 && 'is-active')}>
                      {tab}
                    </span>
                  ))}
                </div>
              </div>

              <div className="preview__content" key={role}>
                <div className="preview__cover-card">
                  <div className={`cover-header__cover cover--${preview.color}`}>
                    <div className="cover-header__dots" />
                  </div>
                  <div className="px-3 pb-3">
                    <span className={`sq sq--lg sq--${preview.color}`}>
                      <Icon size={20} />
                    </span>
                    <p className="preview__title">{preview.title}</p>
                    <div className="d-flex flex-wrap gap-1">
                      {preview.tags.map((tag) => (
                        <span key={tag} className="tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="preview__metrics">
                  {preview.metrics.map((metric) => {
                    const MetricIcon = metric.icon;
                    return (
                      <div key={metric.label} className="preview__metric">
                        <div className="d-flex align-items-center gap-2">
                          <span className={`sq sq--xs sq--${metric.color}`}>
                            <MetricIcon size={11} />
                          </span>
                          <span className="text-muted text-truncate">{metric.label}</span>
                        </div>
                        <p className="preview__metric-value">{metric.value}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="preview__list">
                  {preview.rows.map((row, index) => (
                    <div key={row.title} className="preview__row">
                      <span className={`thumb cover--${thumbColors[index]}`}>
                        <span className={`sq sq--xs sq--${thumbColors[index]}`}>
                          <BookOpen size={10} />
                        </span>
                      </span>
                      <span className="min-w-0">
                        <span className="d-block fw-semibold text-strong text-truncate">{row.title}</span>
                        <span className="d-block text-muted text-truncate">{row.detail}</span>
                      </span>
                      <span
                        className={cn(
                          'badge-soft d-none d-sm-inline-flex',
                          warningStatuses.includes(row.status) ? 'badge-soft--warning' : 'badge-soft--success'
                        )}
                      >
                        {row.status}
                      </span>
                      <ProgressRing value={row.progress} size={20} tone={row.progress < 50 ? 'warning' : 'success'} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="float-card float-card--br d-none d-lg-flex">
          <span className="sq sq--md sq--pink">
            <Award size={16} />
          </span>
          <span>
            <strong>Certificate earned</strong>
            <span className="text-muted">Instructional Design</span>
          </span>
        </div>
      </div>
    </div>
  );
}
