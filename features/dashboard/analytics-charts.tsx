'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  GraduationCap,
  TrendingUp
} from 'lucide-react';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { fetchAttendanceData } from '@/services/attendanceService';
import {
  fetchStudentPortalData,
  LearningHistoryPoint,
  StudentCourseSummary
} from '@/services/studentPortalService';

const COURSE_COLORS = ['#2563eb', '#0891b2', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

function VelocityTooltip({
  active,
  payload,
  label
}: {
  active?: boolean;
  payload?: Array<{ value?: number; dataKey?: string }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const hrs = Number(payload[0]?.value ?? 0);
  const goalPct = Math.min(100, Math.round((hrs / 10) * 100));

  return (
    <div
      className="rounded-3 px-3 py-2 shadow-lg"
      style={{
        background: 'rgba(15, 23, 42, 0.94)',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        color: '#f8fafc',
        minWidth: 148
      }}
    >
      <div className="small fw-semibold mb-1" style={{ color: '#7dd3fc', fontSize: '0.72rem' }}>
        {label}
      </div>
      <div className="d-flex align-items-baseline justify-content-between gap-3">
        <span className="fw-bold tabular" style={{ fontSize: '1.1rem' }}>
          {hrs} hrs
        </span>
        <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{goalPct}% of 10h goal</span>
      </div>
    </div>
  );
}

/**
 * Editorial Horizontal Mastery Bullet Chart (looks sharp with 1 course or 6 courses).
 */
function CourseMasteryChart({ courses }: { courses: StudentCourseSummary[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const avg =
    courses.length > 0
      ? Math.round(courses.reduce((sum, c) => sum + c.progress, 0) / courses.length)
      : 0;
  const completedCount = courses.filter((c) => c.progress >= 100).length;

  return (
    <div className="d-flex flex-column gap-3">
      {/* Editorial KPI Header */}
      <div className="d-flex flex-wrap align-items-baseline justify-content-between gap-2 pb-2 border-bottom">
        <div className="d-flex align-items-baseline gap-2">
          <span className="fw-bold tabular" style={{ fontSize: '2rem', lineHeight: 1 }}>
            {avg}%
          </span>
          <span className="small text-muted">average completion</span>
        </div>
        <div className="d-flex align-items-center gap-2 small text-muted">
          <span>
            <strong className="text-strong">{completedCount}</strong>/{courses.length} completed
          </span>
          <span>·</span>
          <span>80% mastery target</span>
        </div>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-3 border border-dashed py-4 px-3 text-center small text-muted">
          Enroll in a course to track milestone progress here.
        </div>
      ) : (
        <div className="d-flex flex-column gap-3 pt-1">
          {courses.slice(0, 6).map((course, idx) => {
            const pct = Math.max(0, Math.min(100, Math.round(course.progress)));
            const color = COURSE_COLORS[idx % COURSE_COLORS.length];
            const isHovered = hoveredIdx === idx;
            const statusLabel =
              pct >= 100 ? 'Completed' : pct >= 80 ? 'On Target' : pct >= 40 ? 'In Progress' : 'Just Started';

            return (
              <div
                key={course.id}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="p-2 px-3 rounded-3 border"
                style={{
                  transition: 'border-color 0.16s ease, background-color 0.16s ease',
                  borderColor: isHovered ? color : undefined,
                  backgroundColor: isHovered ? 'rgba(37, 99, 235, 0.03)' : undefined
                }}
              >
                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    <span
                      className="rounded-circle flex-shrink-0"
                      style={{ width: 8, height: 8, backgroundColor: color }}
                    />
                    <span className="fw-semibold small text-strong text-truncate">
                      {course.title}
                    </span>
                  </div>
                  <div className="d-flex align-items-center gap-2 flex-shrink-0">
                    <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                      {statusLabel}
                    </span>
                    <span className="fw-bold small tabular" style={{ color }}>
                      {pct}%
                    </span>
                  </div>
                </div>

                {/* Bullet Track with 80% Mastery Target Marker */}
                <div
                  className="position-relative rounded-pill overflow-hidden"
                  style={{
                    height: 10,
                    background: 'var(--surface-2, rgba(148, 163, 184, 0.16))'
                  }}
                >
                  <div
                    className="h-100 rounded-pill"
                    style={{
                      width: `${pct}%`,
                      background: `linear-gradient(90deg, ${color}, #06b6d4)`,
                      transition: 'width 0.35s cubic-bezier(0.22, 1, 0.36, 1)'
                    }}
                  />
                  {/* Subtle 80% mastery benchmark tick */}
                  <div
                    title="80% Mastery Goal"
                    style={{
                      position: 'absolute',
                      left: '80%',
                      top: 0,
                      bottom: 0,
                      width: 2,
                      background: 'rgba(15, 23, 42, 0.35)'
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Real Recharts ComposedChart (Combo Bars + Trend / Area) with mouse-tracking tooltips & KPI strip.
 */
function StudyVelocityChart({ points }: { points: LearningHistoryPoint[] }) {
  const [chartType, setChartType] = useState<'combo' | 'area'>('combo');

  const data = useMemo(() => {
    const raw = points.length > 0 ? points : [{ label: 'Current', value: 0 }];
    return raw.map((pt) => ({
      name: pt.label,
      hours: pt.value,
      goal: 10
    }));
  }, [points]);

  const totalHours = data.reduce((sum, p) => sum + p.hours, 0);
  const avgHours = totalHours / Math.max(1, data.length);
  const peakPoint = data.reduce(
    (best, cur) => (cur.hours > best.hours ? cur : best),
    data[0] ?? { name: '—', hours: 0 }
  );

  const lastVal = data[data.length - 1]?.hours ?? 0;
  const prevVal = data.length > 1 ? data[data.length - 2].hours : lastVal;
  const deltaPct = prevVal > 0 ? Math.round(((lastVal - prevVal) / prevVal) * 100) : 0;

  return (
    <div className="d-flex flex-column gap-3" style={{ userSelect: 'none' }}>
      {/* Editorial KPI Header + View Switch */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-2 border-bottom">
        <div className="d-flex align-items-baseline gap-2">
          <span className="fw-bold tabular" style={{ fontSize: '2rem', lineHeight: 1 }}>
            {totalHours}h
          </span>
          <span className="small text-muted">logged</span>
          {deltaPct !== 0 && (
            <span
              className="badge rounded-pill d-inline-flex align-items-center gap-1"
              style={{
                background: deltaPct > 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(244, 63, 94, 0.14)',
                color: deltaPct > 0 ? '#059669' : '#e11d48',
                fontWeight: 700,
                fontSize: '0.7rem'
              }}
            >
              <ArrowUpRight size={11} /> {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}
            </span>
          )}
        </div>

        <div className="btn-group btn-group-sm" role="group" aria-label="Chart style">
          <button
            type="button"
            className={`btn ${chartType === 'combo' ? 'btn-primary' : 'btn-outline-secondary'}`}
            style={{ fontSize: '0.72rem', padding: '0.22rem 0.65rem' }}
            onClick={() => setChartType('combo')}
          >
            Combo
          </button>
          <button
            type="button"
            className={`btn ${chartType === 'area' ? 'btn-primary' : 'btn-outline-secondary'}`}
            style={{ fontSize: '0.72rem', padding: '0.22rem 0.65rem' }}
            onClick={() => setChartType('area')}
          >
            Area
          </button>
        </div>
      </div>

      {/* Real Full-Width Responsive Recharts Canvas */}
      <div style={{ width: '100%', height: 215 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 2 }}>
            <defs>
              <linearGradient id="rechartsBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.78} />
              </linearGradient>
              <linearGradient id="rechartsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.34} />
                <stop offset="100%" stopColor="#2563eb" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="var(--border)" />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--muted)', fontSize: 11, fontWeight: 500 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              tickFormatter={(v: number) => `${v}h`}
              allowDecimals={false}
            />
            <Tooltip
              content={<VelocityTooltip />}
              cursor={{ fill: 'rgba(37, 99, 235, 0.06)', stroke: '#38bdf8', strokeDasharray: '3 3' }}
            />
            <ReferenceLine
              y={avgHours}
              stroke="#14b8a6"
              strokeDasharray="5 4"
              strokeWidth={1.5}
              label={{
                value: `Avg ${avgHours.toFixed(1)}h`,
                position: 'insideTopRight',
                fill: '#0d9488',
                fontSize: 10.5,
                fontWeight: 700
              }}
            />

            {chartType === 'combo' ? (
              <>
                <Bar
                  dataKey="hours"
                  barSize={34}
                  radius={[8, 8, 3, 3]}
                  fill="url(#rechartsBarGrad)"
                  animationDuration={550}
                />
                <Line
                  type="monotone"
                  dataKey="hours"
                  stroke="#0f172a"
                  strokeOpacity={0.28}
                  strokeWidth={2}
                  dot={{ r: 4, fill: '#ffffff', stroke: '#06b6d4', strokeWidth: 2.5 }}
                  activeDot={{ r: 6, fill: '#06b6d4', stroke: '#ffffff', strokeWidth: 2 }}
                  animationDuration={650}
                />
              </>
            ) : (
              <Area
                type="monotone"
                dataKey="hours"
                stroke="#0ea5e9"
                strokeWidth={2.8}
                fill="url(#rechartsAreaGrad)"
                dot={{ r: 4.5, fill: '#ffffff', stroke: '#2563eb', strokeWidth: 2.5 }}
                activeDot={{ r: 6.5, fill: '#06b6d4', stroke: '#ffffff', strokeWidth: 2 }}
                animationDuration={600}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Crisp 3-Stat Footer Strip */}
      <div className="row g-2 pt-1">
        <div className="col-4">
          <div className="rounded-3 border px-2 py-2 text-center">
            <div className="text-muted" style={{ fontSize: '0.68rem' }}>Peak Week</div>
            <div className="fw-bold small tabular text-strong">
              {peakPoint.hours}h <span className="text-muted fw-normal">({peakPoint.name})</span>
            </div>
          </div>
        </div>
        <div className="col-4">
          <div className="rounded-3 border px-2 py-2 text-center">
            <div className="text-muted" style={{ fontSize: '0.68rem' }}>Weekly Avg</div>
            <div className="fw-bold small tabular text-primary">{avgHours.toFixed(1)} hrs</div>
          </div>
        </div>
        <div className="col-4">
          <div className="rounded-3 border px-2 py-2 text-center">
            <div className="text-muted" style={{ fontSize: '0.68rem' }}>10h Goal</div>
            <div className="fw-bold small tabular text-success">
              {Math.min(100, Math.round((lastVal / 10) * 100))}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Stripe/GitHub-style Stacked Proportion Bar + 4-Column Interactive Breakdown Grid.
 */
function ActivityProportionBreakdown({
  items
}: {
  items: Array<{
    key: string;
    label: string;
    value: number;
    color: string;
    icon: typeof BookOpen;
  }>;
}) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const total = items.reduce((sum, i) => sum + i.value, 0);

  return (
    <div className="d-flex flex-column gap-3">
      {/* Stacked Proportion Bar */}
      <div
        className="d-flex rounded-pill overflow-hidden"
        style={{
          height: 14,
          gap: 3,
          background: 'var(--surface-2, rgba(148, 163, 184, 0.16))'
        }}
        role="img"
        aria-label="Activity proportion bar"
      >
        {total === 0 ? (
          <div className="w-100 h-100" />
        ) : (
          items
            .filter((i) => i.value > 0)
            .map((item) => {
              const pct = (item.value / total) * 100;
              const isDimmed = activeKey !== null && activeKey !== item.key;
              return (
                <div
                  key={item.key}
                  title={`${item.label}: ${item.value} (${Math.round(pct)}%)`}
                  onMouseEnter={() => setActiveKey(item.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  style={{
                    width: `${pct}%`,
                    backgroundColor: item.color,
                    opacity: isDimmed ? 0.35 : 1,
                    transition: 'opacity 0.16s ease, transform 0.16s ease',
                    cursor: 'pointer'
                  }}
                />
              );
            })
        )}
      </div>

      {/* 4-Column Responsive Metric Tiles (never overflows or clips!) */}
      <div className="row g-3">
        {items.map((item) => {
          const Icon = item.icon;
          const share = total > 0 ? Math.round((item.value / total) * 100) : 0;
          const isActive = activeKey === item.key;

          return (
            <div key={item.key} className="col-6 col-xl-3">
              <div
                onMouseEnter={() => setActiveKey(item.key)}
                onMouseLeave={() => setActiveKey(null)}
                className="rounded-3 border p-3 h-100 d-flex flex-column justify-content-between gap-2"
                style={{
                  cursor: 'pointer',
                  transition: 'border-color 0.15s ease, transform 0.15s ease',
                  borderColor: isActive ? item.color : undefined,
                  transform: isActive ? 'translateY(-2px)' : undefined
                }}
              >
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-2"
                    style={{
                      width: 28,
                      height: 28,
                      background: `${item.color}1a`,
                      color: item.color
                    }}
                  >
                    <Icon size={14} />
                  </span>
                  <span className="small fw-semibold tabular" style={{ color: item.color }}>
                    {share}%
                  </span>
                </div>
                <div>
                  <div className="h4 fw-bold mb-0 tabular">{item.value}</div>
                  <div className="small text-muted">{item.label}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AnalyticsCharts() {
  const { session } = useSupabaseAuth();
  const [courses, setCourses] = useState<StudentCourseSummary[]>([]);
  const [history, setHistory] = useState<LearningHistoryPoint[]>([]);
  const [assessmentsDone, setAssessmentsDone] = useState(0);
  const [lessonsCount, setLessonsCount] = useState(0);
  const [attendanceCount, setAttendanceCount] = useState(0);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;
    let active = true;

    Promise.all([fetchStudentPortalData(userId), fetchAttendanceData().catch(() => [])])
      .then(([bundle, sessions]) => {
        if (!active) return;
        setCourses(bundle.enrollments);
        setHistory(bundle.history);
        setLessonsCount(bundle.lessons.length);
        setAssessmentsDone(bundle.assessments.filter((a) => a.status !== 'pending').length);
        setAttendanceCount(sessions.filter((s) => Boolean(s.my_record)).length);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [userId]);

  const totalActivities = courses.length + lessonsCount + assessmentsDone + attendanceCount;

  const activityItems = [
    {
      key: 'courses',
      label: 'Enrolled Courses',
      value: courses.length,
      color: '#2563eb',
      icon: GraduationCap
    },
    {
      key: 'lessons',
      label: 'Lessons Available',
      value: lessonsCount,
      color: '#10b981',
      icon: BookOpen
    },
    {
      key: 'assessments',
      label: 'Assessments Done',
      value: assessmentsDone,
      color: '#f59e0b',
      icon: ClipboardCheck
    },
    {
      key: 'attendance',
      label: 'Attendance Check-Ins',
      value: attendanceCount,
      color: '#06b6d4',
      icon: CalendarCheck
    }
  ];

  return (
    <div className="row g-4 align-items-stretch">
      <div className="col-lg-6 d-flex flex-column">
        <Card className="h-100 d-flex flex-column border-0 shadow-sm">
          <CardHeader className="px-4 pt-4 pb-3">
            <div className="d-flex align-items-center gap-2">
              <span className="sq sq--sm sq--blue">
                <BarChart3 size={15} />
              </span>
              <div>
                <CardTitle className="mb-0">Course Mastery</CardTitle>
                <CardDescription className="mb-0">
                  Progress per enrolled course against the 80% target
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <div className="card-body pt-0 px-4 pb-4 flex-grow-1 d-flex flex-column">
            <CourseMasteryChart courses={courses} />
          </div>
        </Card>
      </div>

      <div className="col-lg-6 d-flex flex-column">
        <Card className="h-100 d-flex flex-column border-0 shadow-sm">
          <CardHeader className="px-4 pt-4 pb-3">
            <div className="d-flex align-items-center gap-2">
              <span className="sq sq--sm sq--teal">
                <TrendingUp size={15} />
              </span>
              <div>
                <CardTitle className="mb-0">Study Velocity</CardTitle>
                <CardDescription className="mb-0">
                  Weekly study hours with average benchmark
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <div className="card-body pt-0 px-4 pb-4 flex-grow-1 d-flex flex-column">
            <StudyVelocityChart points={history} />
          </div>
        </Card>
      </div>

      <div className="col-12">
        <Card className="border-0 shadow-sm">
          <CardHeader className="px-4 pt-4 pb-3">
            <div className="d-flex align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="sq sq--sm sq--indigo">
                  <Activity size={15} />
                </span>
                <div>
                  <CardTitle className="mb-0">Activity Mix</CardTitle>
                  <CardDescription className="mb-0">
                    Hover any category to inspect its share across your workspace
                  </CardDescription>
                </div>
              </div>
              <span className="chart-kpi-pill tabular">{totalActivities} total</span>
            </div>
          </CardHeader>
          <div className="card-body pt-0 px-4 pb-4">
            <ActivityProportionBreakdown items={activityItems} />
          </div>
        </Card>
      </div>
    </div>
  );
}
