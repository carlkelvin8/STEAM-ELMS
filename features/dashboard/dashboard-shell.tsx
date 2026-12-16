'use client';

import { useEffect, useState, type ElementType } from 'react';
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
  Users
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ProgressRing } from '@/components/ui/progress-ring';
import { Skeleton } from '@/components/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { StudentPortal } from '@/features/dashboard/student-portal';
import { InstructorPortal } from '@/features/dashboard/instructor-portal';
import { AdminPortal } from '@/features/dashboard/admin-portal';
import { AnnouncementsPanel } from '@/features/dashboard/announcements-panel';
import { fetchStudentPortalData } from '@/services/studentPortalService';
import { fetchAllLessons, fetchAllModules, fetchCourses } from '@/services/lmsService';
import { fetchAssessments } from '@/services/assessmentService';
import {
  fetchInstitutions,
  fetchModerationTasks,
  fetchPlatformAnalytics
} from '@/services/adminPortalService';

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

type ActivityRow = {
  name: string;
  detail: string;
  status: string;
  progress: string;
};

type SummaryRow = {
  label: string;
  value: string;
  icon: ElementType;
};

type OverviewState = {
  cards: MetricCard[];
  activity: ActivityRow[];
  summary: SummaryRow[];
};

const initialOverview: Record<DashboardRole, OverviewState> = {
  student: {
    cards: [
      {
        title: 'Active courses',
        icon: BookOpen,
        tone: 'indigo',
        trend: [1, 1, 2, 2, 3, 3, 3],
        description: 'Courses currently in progress.',
        value: '…',
        badge: { label: 'Live', variant: 'secondary' }
      },
      {
        title: 'Completion rate',
        icon: TrendingUp,
        tone: 'blue',
        trend: [20, 35, 45, 50, 60, 70, 75],
        description: 'Average progress across enrolled courses.',
        value: '…',
        badge: { label: 'On track', variant: 'secondary' }
      },
      {
        title: 'Certificates earned',
        icon: Award,
        tone: 'yellow',
        trend: [0, 0, 1, 1, 1, 1, 1],
        description: 'Credentials unlocked from completed courses.',
        value: '…',
        badge: { label: 'Verified', variant: 'success' }
      }
    ],
    activity: [],
    summary: [
      { label: 'Courses enrolled', value: '…', icon: BookOpen },
      { label: 'Lessons available', value: '…', icon: Clock },
      { label: 'Pending assessments', value: '…', icon: ClipboardCheck }
    ]
  },
  instructor: {
    cards: [
      {
        title: 'Courses created',
        icon: BookOpen,
        tone: 'indigo',
        trend: [1, 1, 2, 2, 3, 3, 4],
        description: 'Total courses in your teaching catalog.',
        value: '…',
        badge: { label: 'Live', variant: 'secondary' }
      },
      {
        title: 'Lessons created',
        icon: Layers,
        tone: 'blue',
        trend: [1, 2, 3, 4, 5, 6, 8],
        description: 'Lessons across your course modules.',
        value: '…',
        badge: { label: 'Active', variant: 'secondary' }
      },
      {
        title: 'Assessments',
        icon: ClipboardCheck,
        tone: 'teal',
        trend: [1, 1, 2, 2, 3, 4, 4],
        description: 'Quizzes and assignments in your courses.',
        value: '…',
        badge: { label: 'Auto-graded', variant: 'success' }
      }
    ],
    activity: [],
    summary: [
      { label: 'Published courses', value: '…', icon: BookOpen },
      { label: 'Modules total', value: '…', icon: Layers },
      { label: 'Published assessments', value: '…', icon: FileCheck2 }
    ]
  },
  administrator: {
    cards: [
      {
        title: 'Active institutions',
        icon: Building2,
        tone: 'indigo',
        trend: [1, 1, 1, 1, 1, 1, 1],
        description: 'Learning organizations currently onboarded.',
        value: '…',
        badge: { label: 'Live', variant: 'secondary' }
      },
      {
        title: 'Users managed',
        icon: Users,
        tone: 'blue',
        trend: [2, 2, 3, 3, 3, 3, 4],
        description: 'Total registered accounts on the platform.',
        value: '…',
        badge: { label: 'SQLite', variant: 'secondary' }
      },
      {
        title: 'System health',
        icon: HeartPulse,
        tone: 'teal',
        trend: [98, 99, 99, 100, 100, 100, 100],
        description: 'Platform status and retention rate.',
        value: 'Good',
        badge: { label: 'Operational', variant: 'success' }
      }
    ],
    activity: [],
    summary: [
      { label: 'Published courses', value: '…', icon: BookOpen },
      { label: 'Total assessments', value: '…', icon: Activity },
      { label: 'Retention rate', value: '…', icon: CalendarClock }
    ]
  }
};

const statusVariant: Record<string, 'success' | 'warning' | 'default' | 'secondary'> = {
  Active: 'success',
  Completed: 'success',
  Published: 'success',
  Complete: 'success',
  Success: 'success',
  Ready: 'default',
  Pending: 'warning',
  Draft: 'warning',
  'In review': 'warning'
};

const thumbColors = ['blue', 'pink', 'yellow', 'teal', 'orange', 'indigo'] as const;
const thumbIcons: Record<DashboardRole, ElementType> = {
  student: BookOpen,
  instructor: Layers,
  administrator: ClipboardCheck
};

function Sparkline({ values, id }: { values: number[]; id: string }) {
  const width = 120;
  const height = 40;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map((value, index) => {
    const x = (index / Math.max(1, values.length - 1)) * width;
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

export function DashboardShell({ role, showPortal = true }: { role: DashboardRole; showPortal?: boolean }) {
  const { session } = useSupabaseAuth();
  const [overview, setOverview] = useState<OverviewState>(initialOverview[role]);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const ThumbIcon = thumbIcons[role];
  const userId = session?.user.id;

  useEffect(() => {
    let active = true;
    setLoadingOverview(true);

    async function loadOverview() {
      if (role === 'student') {
        if (!userId) return;
        const bundle = await fetchStudentPortalData(userId);
        if (!active) return;

        const avgProgress =
          bundle.enrollments.length > 0
            ? Math.round(
                bundle.enrollments.reduce((sum, e) => sum + e.progress, 0) / bundle.enrollments.length
              )
            : 0;
        const pendingAssessments = bundle.assessments.filter((a) => a.status === 'pending').length;

        setOverview({
          cards: [
            {
              ...initialOverview.student.cards[0],
              value: String(bundle.enrollments.length),
              badge: { label: 'Enrolled', variant: 'success' }
            },
            {
              ...initialOverview.student.cards[1],
              value: `${avgProgress}%`,
              badge: { label: avgProgress >= 50 ? 'On track' : 'In progress', variant: 'secondary' }
            },
            {
              ...initialOverview.student.cards[2],
              value: String(bundle.certificates.length),
              badge: { label: 'Earned', variant: 'success' }
            }
          ],
          activity: bundle.enrollments.slice(0, 5).map((course) => ({
            name: course.title,
            detail: course.summary,
            status: course.status === 'completed' ? 'Completed' : 'Active',
            progress: `${course.progress}%`
          })),
          summary: [
            { label: 'Courses enrolled', value: String(bundle.enrollments.length), icon: BookOpen },
            { label: 'Lessons available', value: String(bundle.lessons.length), icon: Clock },
            { label: 'Pending assessments', value: String(pendingAssessments), icon: ClipboardCheck }
          ]
        });
      } else if (role === 'instructor') {
        if (!userId) return;
        const [courses, allModules, allLessons, assessments] = await Promise.all([
          fetchCourses(userId),
          fetchAllModules(),
          fetchAllLessons(),
          fetchAssessments(userId)
        ]);
        if (!active) return;

        const courseIds = new Set(courses.map((c) => c.id));
        const myModules = allModules.filter((m) => courseIds.has(m.course_id));
        const myModuleIds = new Set(myModules.map((m) => m.id));
        const myLessons = allLessons.filter((l) => myModuleIds.has(l.module_id));
        const publishedCourses = courses.filter((c) => c.status === 'published').length;
        const publishedAssessments = assessments.filter(
          (a) => a.published || a.status === 'published'
        ).length;

        setOverview({
          cards: [
            {
              ...initialOverview.instructor.cards[0],
              value: String(courses.length),
              badge: { label: `${publishedCourses} published`, variant: 'success' }
            },
            {
              ...initialOverview.instructor.cards[1],
              value: String(myLessons.length),
              badge: { label: `${myModules.length} modules`, variant: 'secondary' }
            },
            {
              ...initialOverview.instructor.cards[2],
              value: String(assessments.length),
              badge: { label: `${publishedAssessments} published`, variant: 'success' }
            }
          ],
          activity: courses.slice(0, 5).map((course) => {
            const modCount = myModules.filter((m) => m.course_id === course.id).length;
            return {
              name: course.title,
              detail: `${course.level} · ${modCount} module${modCount === 1 ? '' : 's'}`,
              status: course.status === 'published' ? 'Published' : 'Draft',
              progress: course.status === 'published' ? '100%' : '50%'
            };
          }),
          summary: [
            { label: 'Published courses', value: String(publishedCourses), icon: BookOpen },
            { label: 'Modules total', value: String(myModules.length), icon: Layers },
            { label: 'Published assessments', value: String(publishedAssessments), icon: FileCheck2 }
          ]
        });
      } else {
        const [analytics, institutions, moderation] = await Promise.all([
          fetchPlatformAnalytics(),
          fetchInstitutions(),
          fetchModerationTasks()
        ]);
        if (!active) return;

        setOverview({
          cards: [
            {
              ...initialOverview.administrator.cards[0],
              value: String(institutions.length),
              badge: { label: 'Active', variant: 'success' }
            },
            {
              ...initialOverview.administrator.cards[1],
              value: String(analytics.activeUsers),
              badge: { label: 'Registered', variant: 'secondary' }
            },
            {
              ...initialOverview.administrator.cards[2],
              value: `${analytics.retentionRate}%`,
              description: 'Platform retention across active enrollments.',
              badge: { label: 'Operational', variant: 'success' }
            }
          ],
          activity: moderation.slice(0, 5).map((item) => ({
            name: item.contentTitle,
            detail: `${item.kind} · ${item.submittedBy}`,
            status: item.status === 'published' ? 'Published' : 'Draft',
            progress: item.status === 'published' ? '100%' : '50%'
          })),
          summary: [
            { label: 'Published courses', value: String(analytics.coursesPublished), icon: BookOpen },
            { label: 'Total assessments', value: String(analytics.totalAssessments), icon: Activity },
            { label: 'Retention rate', value: `${analytics.retentionRate}%`, icon: CalendarClock }
          ]
        });
      }
    }

    loadOverview()
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoadingOverview(false);
      });

    return () => {
      active = false;
    };
  }, [role, userId]);

  return (
    <section className="d-flex flex-column gap-4" id="overview">
      <div className="row g-4 align-items-stretch">
        {overview.cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="col-md-6 col-xl-4">
              <article className={`metric h-100 d-flex flex-column justify-content-between animate-fadeInUp animate-delay-${index + 1}`}>
                <div className="d-flex align-items-center gap-2">
                  <span className={`sq sq--${card.tone}`}>
                    <Icon size={15} />
                  </span>
                  <p className="metric__label">{card.title}</p>
                </div>
                <p className="metric__value">
                  {loadingOverview && card.value === '…' ? (
                    <Skeleton width={74} height={28} />
                  ) : (
                    card.value
                  )}
                </p>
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

      <div className="row g-4 align-items-stretch">
        <div className="col-xl-8">
          <Card className="h-100 overflow-hidden d-flex flex-column" id="courses">
            <div className="section-bar">
              <div>
                <h2>Recent activity</h2>
                <p>Live course and platform items from the database.</p>
              </div>
              <span className="tag">
                <CalendarClock size={12} /> Live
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
                  {loadingOverview ? (
                    Array.from({ length: 3 }).map((_, index) => (
                      <TableRow key={`skeleton-${index}`}>
                        <TableCell>
                          <div className="d-flex align-items-center gap-3">
                            <Skeleton width={28} height={28} />
                            <div className="d-grid gap-1 flex-grow-1">
                              <Skeleton width="55%" height={14} />
                              <Skeleton width="78%" height={11} />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Skeleton width={64} height={20} />
                        </TableCell>
                        <TableCell>
                          <Skeleton width={48} height={16} />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : overview.activity.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center small text-muted">
                        No recent items yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    overview.activity.map((item, index) => {
                      const progress = Number.parseInt(item.progress, 10) || 0;
                      const color = thumbColors[index % thumbColors.length];
                      return (
                        <TableRow key={`${item.name}-${index}`}>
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
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>

        <div className="col-xl-4">
          <Card className="h-100 d-flex flex-column" id="progress">
            <div className="section-bar pb-2">
              <div>
                <h2>Summary</h2>
                <p>Key indicators for your current focus areas.</p>
              </div>
            </div>
            <div className="px-4 pb-4 flex-grow-1 d-flex flex-column justify-content-between">
              <ul className="prop-list mb-0">
                {overview.summary.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label} className="prop">
                      <Icon size={16} />
                      <span className="prop__label">{item.label}</span>
                      <span className="prop__value">
                        {loadingOverview && item.value === '…' ? (
                          <Skeleton width={40} height={18} />
                        ) : (
                          item.value
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div className="d-flex align-items-center gap-2 small text-muted pt-3 mt-3 border-top">
                <CheckCircle2 size={14} style={{ color: 'var(--success)' }} /> Synced with local SQLite
              </div>
            </div>
          </Card>
        </div>
      </div>

      <AnnouncementsPanel
        canPost={role === 'instructor' || role === 'administrator'}
        currentUserId={userId}
        currentUserRole={role}
      />

      {showPortal && role === 'student' ? <StudentPortal /> : null}
      {showPortal && role === 'instructor' ? <InstructorPortal /> : null}
      {showPortal && role === 'administrator' ? <AdminPortal /> : null}
    </section>
  );
}
