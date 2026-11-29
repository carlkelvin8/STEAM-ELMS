'use client';

import type { ElementType } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  HeartPulse,
  Layers,
  TrendingUp,
  Users,
  Video
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ProgressRing } from '@/components/ui/progress-ring';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StudentPortal } from '@/features/dashboard/student-portal';
import { InstructorPortal } from '@/features/dashboard/instructor-portal';
import { AdminPortal } from '@/features/dashboard/admin-portal';

type DashboardRole = 'student' | 'instructor' | 'administrator';

type MetricCard = {
  title: string;
  description: string;
  value: string;
  icon: ElementType;
  tone: string;
  trend: number[];
  badge?: {
    label: string;
    variant: 'success' | 'warning' | 'secondary';
  };
};

const dashboardData: Record<DashboardRole, { cards: MetricCard[]; activity: { name: string; detail: string; status: string; progress: string }[]; summary: { label: string; value: string; icon: ElementType }[] }> = {
  student: {
    cards: [
      {
        title: 'Active courses',
        icon: BookOpen,
        tone: 'indigo',
        trend: [3, 4, 4, 5, 5, 6, 7],
        description: 'Courses currently in progress.',
        value: '7',
        badge: { label: '+2 this term', variant: 'success' }
      },
      {
        title: 'Completion rate',
        icon: TrendingUp,
        tone: 'blue',
        trend: [58, 61, 60, 66, 69, 71, 74],
        description: 'Average progress across enrolled courses.',
        value: '74%',
        badge: { label: 'On track', variant: 'secondary' }
      },
      {
        title: 'Badges earned',
        icon: Award,
        tone: 'yellow',
        trend: [1, 1, 2, 3, 3, 4, 5],
        description: 'Milestones unlocked this month.',
        value: '5',
        badge: { label: '+1 this week', variant: 'success' }
      }
    ],
    activity: [
      { name: 'Maria Garcia', detail: 'Digital Learning Design', status: 'Active', progress: '82%' },
      { name: 'James Lum', detail: 'Foundations of Analytics', status: 'Pending', progress: '42%' },
      { name: 'Aisha Khan', detail: 'Intro to Instructional Design', status: 'Active', progress: '96%' }
    ],
    summary: [
      { label: 'Courses enrolled', value: '7', icon: BookOpen },
      { label: 'Hours studied', value: '54', icon: Clock },
      { label: 'Certificates earned', value: '3', icon: Award }
    ]
  },
  instructor: {
    cards: [
      {
        title: 'Published lessons',
        icon: Layers,
        tone: 'indigo',
        trend: [22, 25, 27, 30, 33, 34, 38],
        description: 'Lessons available to enrolled students.',
        value: '38',
        badge: { label: '+4 this month', variant: 'success' }
      },
      {
        title: 'Active learners',
        icon: Users,
        tone: 'blue',
        trend: [1180, 1210, 1195, 1230, 1222, 1240, 1248],
        description: 'Students currently engaged in your courses.',
        value: '1,248',
        badge: { label: 'Stable', variant: 'secondary' }
      },
      {
        title: 'Assignments graded',
        icon: ClipboardCheck,
        tone: 'teal',
        trend: [40, 48, 52, 50, 61, 66, 72],
        description: 'Submissions reviewed this week.',
        value: '72',
        badge: { label: '+12 since Monday', variant: 'success' }
      }
    ],
    activity: [
      { name: 'Course review', detail: 'Introduction to Learning Analytics', status: 'Published', progress: '87%' },
      { name: 'Quiz launch', detail: 'Instructional Design Basics', status: 'Ready', progress: '100%' },
      { name: 'Student feedback', detail: 'Course improvement plan', status: 'In review', progress: '60%' }
    ],
    summary: [
      { label: 'Courses active', value: '12', icon: BookOpen },
      { label: 'Assignments published', value: '24', icon: FileCheck2 },
      { label: 'Live sessions', value: '6', icon: Video }
    ]
  },
  administrator: {
    cards: [
      {
        title: 'Active institutions',
        icon: Building2,
        tone: 'indigo',
        trend: [10, 11, 11, 12, 13, 13, 14],
        description: 'Learning organizations currently onboarded.',
        value: '14',
        badge: { label: '+1 this month', variant: 'success' }
      },
      {
        title: 'Users managed',
        icon: Users,
        tone: 'blue',
        trend: [8200, 8450, 8610, 8900, 9050, 9280, 9432],
        description: 'Total users across the platform.',
        value: '9,432',
        badge: { label: 'Monitoring', variant: 'secondary' }
      },
      {
        title: 'System health',
        icon: HeartPulse,
        tone: 'teal',
        trend: [97, 99, 98, 99, 99, 100, 99],
        description: 'Platform status and performance.',
        value: 'Good',
        badge: { label: 'No incidents', variant: 'success' }
      }
    ],
    activity: [
      { name: 'User audit', detail: 'Review administrator activity', status: 'Complete', progress: '100%' },
      { name: 'Policy update', detail: 'Apply new role controls', status: 'Pending', progress: '45%' },
      { name: 'Backup verification', detail: 'Daily backup completed', status: 'Success', progress: '100%' }
    ],
    summary: [
      { label: 'Institution sites', value: '14', icon: Building2 },
      { label: 'Active sessions', value: '2,134', icon: Activity },
      { label: 'Pending approvals', value: '8', icon: CalendarClock }
    ]
  }
};

const statusVariant: Record<string, 'success' | 'warning' | 'default' | 'secondary'> = {
  Active: 'success',
  Published: 'success',
  Complete: 'success',
  Success: 'success',
  Ready: 'default',
  Pending: 'warning',
  'In review': 'warning'
};

// Thumbnail colours cycle through the content-type palette.
const thumbColors = ['blue', 'pink', 'yellow', 'teal', 'orange', 'indigo'] as const;
const thumbIcons: Record<DashboardRole, ElementType> = {
  student: BookOpen,
  instructor: Layers,
  administrator: ClipboardCheck
};

/** Small trend line rendered from a list of values. */
function Sparkline({ values, id }: { values: number[]; id: string }) {
  const width = 120;
  const height = 40;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width;
    const y = height - 4 - ((value - min) / range) * (height - 8);
    return [x, y] as const;
  });
  const line = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;

  return (
    <svg className="sparkline" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.8" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} opacity="0.3" />
      <path className="line" d={line} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function DashboardShell({ role }: { role: DashboardRole }) {
  const data = dashboardData[role];
  const ThumbIcon = thumbIcons[role];

  return (
    <section className="mb-5" id="overview">
      <div className="row g-3 mb-3">
        {data.cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="col-md-6 col-xl-4">
              <article className={`metric animate-fadeInUp animate-delay-${index + 1}`}>
                <div className="d-flex align-items-center gap-2">
                  <span className={`sq sq--${card.tone}`}>
                    <Icon size={15} />
                  </span>
                  <p className="metric__label">{card.title}</p>
                </div>
                <p className="metric__value">{card.value}</p>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  {card.badge ? <Badge variant={card.badge.variant}>{card.badge.label}</Badge> : null}
                  <span className="metric__desc">{card.description}</span>
                </div>
                <Sparkline values={card.trend} id={`spark-${role}-${index}`} />
              </article>
            </div>
          );
        })}
      </div>

      <div className="row g-3 mb-4">
        <div className="col-xl-8">
          <Card className="h-100 overflow-hidden" id="courses">
            <div className="section-bar">
              <div>
                <h2>Recent activity</h2>
                <p>Review the latest course and platform updates.</p>
              </div>
              <span className="tag">
                <CalendarClock size={12} /> This week
              </span>
            </div>
            <div className="table-responsive">
              <Table className="content-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Completion</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.activity.map((item, index) => {
                    const progress = Number.parseInt(item.progress, 10) || 0;
                    const color = thumbColors[index % thumbColors.length];
                    return (
                      <TableRow key={item.name}>
                        <TableCell>
                          <div className="d-flex align-items-center gap-3">
                            <span className={`thumb cover--${color}`}>
                              <span className={`sq sq--xs sq--${color}`}>
                                <ThumbIcon size={11} />
                              </span>
                            </span>
                            <span className="min-w-0">
                              <span className="d-block fw-semibold text-strong text-truncate">{item.name}</span>
                              <span className="d-block small text-muted text-truncate">{item.detail}</span>
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariant[item.status] ?? 'secondary'}>{item.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <ProgressRing value={progress} tone={progress < 50 ? 'warning' : 'success'} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>

        <div className="col-xl-4">
          <Card className="h-100" id="progress">
            <div className="section-bar pb-2">
              <div>
                <h2>Summary</h2>
                <p>Key indicators for your current focus areas.</p>
              </div>
            </div>
            <div className="px-3 pb-3">
              <ul className="prop-list">
                {data.summary.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label} className="prop">
                      <Icon size={16} />
                      <span className="prop__label">{item.label}</span>
                      <span className="prop__value">{item.value}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="d-flex align-items-center gap-2 small text-muted px-2 pt-3">
                <CheckCircle2 size={14} style={{ color: 'var(--success)' }} /> Updated just now
              </div>
            </div>
          </Card>
        </div>
      </div>

      {role === 'student' ? <StudentPortal /> : null}
      {role === 'instructor' ? <InstructorPortal /> : null}
      {role === 'administrator' ? <AdminPortal /> : null}
    </section>
  );
}
