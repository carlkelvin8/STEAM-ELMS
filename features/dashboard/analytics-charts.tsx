'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Target,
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
  const onTargetCount = courses.filter((c) => c.progress >= 80).length;
  const remainingToMastery = Math.max(0, 80 - avg);

  const stages = [
    { pct: 0, label: 'Start' },
    { pct: 25, label: 'Foundations' },
    { pct: 50, label: 'Proficient' },
    { pct: 80, label: 'Mastery' },
    { pct: 100, label: 'Complete' }
  ];

  return (
    <div className="d-flex flex-column gap-3 flex-grow-1 justify-content-between">
      <div className="d-flex flex-column gap-3">
        {/* Editorial KPI Header */}
        <div className="d-flex flex-wrap align-items-baseline justify-content-between gap-2 pb-3 border-bottom">
          <div className="d-flex align-items-baseline gap-2">
            <span className="fw-bold text-strong tabular" style={{ fontSize: '2rem', lineHeight: 1 }}>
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
            {courses.slice(0, 5).map((course, idx) => {
              const pct = Math.max(0, Math.min(100, Math.round(course.progress)));
              const color = COURSE_COLORS[idx % COURSE_COLORS.length];
              const isHovered = hoveredIdx === idx;
              const statusLabel =
                pct >= 100 ? 'Completed' : pct >= 80 ? 'On Target' : pct >= 40 ? 'In Progress' : 'Just Started';
              const gap = Math.max(0, 80 - pct);

              return (
                <div
                  key={course.id}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="p-3 rounded-3 border"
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

                  <div className="d-flex align-items-center justify-content-between mt-2" style={{ fontSize: '0.72rem' }}>
                    <span className="text-muted">
                      {gap > 0 ? `${gap}% left to reach 80% mastery` : 'Mastery target achieved!'}
                    </span>
                    <span className="text-muted tabular">Target: 80%</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mastery Stage Stepper + Unified Footer Strip */}
      <div className="d-flex flex-column gap-3 pt-2">
        <div className="px-1">
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span className="small fw-semibold text-strong" style={{ fontSize: '0.74rem' }}>
              Mastery Journey
            </span>
            <span className="text-muted" style={{ fontSize: '0.72rem' }}>
              {avg >= 80 ? 'Target reached' : `${remainingToMastery}% to Mastery`}
            </span>
          </div>
          <div className="position-relative d-flex align-items-center justify-content-between">
            <div
              style={{
                position: 'absolute',
                left: 8,
                right: 8,
                top: 6,
                height: 3,
                background: 'var(--border)',
                borderRadius: 999
              }}
            >
              <div
                style={{
                  width: `${avg}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #2563eb, #06b6d4)',
                  borderRadius: 999,
                  transition: 'width 0.35s ease'
                }}
              />
            </div>
            {stages.map((stage) => {
              const reached = avg >= stage.pct;
              return (
                <div
                  key={stage.label}
                  className="d-flex flex-column align-items-center position-relative"
                  style={{ zIndex: 1 }}
                >
                  <span
                    className="rounded-circle"
                    style={{
                      width: 14,
                      height: 14,
                      background: reached ? '#2563eb' : 'var(--bs-body-bg, #fff)',
                      border: reached ? '2px solid #2563eb' : '2px solid var(--border, #cbd5e1)',
                      boxShadow: reached ? '0 0 0 3px rgba(37, 99, 235, 0.14)' : 'none'
                    }}
                  />
                  <span
                    className={`mt-1 ${reached ? 'fw-semibold text-strong' : 'text-muted'}`}
                    style={{ fontSize: '0.67rem' }}
                  >
                    {stage.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3 bg-body-tertiary border px-3 py-2 d-flex align-items-center justify-content-between text-center">
          <div className="flex-grow-1 px-2">
            <div className="text-muted" style={{ fontSize: '0.7rem', fontWeight: 500 }}>Mastery Goal</div>
            <div className="fw-bold small tabular text-strong mt-1">80%</div>
          </div>
          <div className="vr opacity-25 my-1" />
          <div className="flex-grow-1 px-2">
            <div className="text-muted" style={{ fontSize: '0.7rem', fontWeight: 500 }}>To Mastery</div>
            <div className="fw-bold small tabular text-primary mt-1">
              {remainingToMastery > 0 ? `${remainingToMastery}%` : 'Reached'}
            </div>
          </div>
          <div className="vr opacity-25 my-1" />
          <div className="flex-grow-1 px-2">
            <div className="text-muted" style={{ fontSize: '0.7rem', fontWeight: 500 }}>On Target</div>
            <div className="fw-bold small tabular text-success mt-1">
              {onTargetCount}/{courses.length}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Clean Recharts Study Velocity chart (Bars / Area) with peak highlighting, subtle average benchmark & unified KPI strip.
 */
function StudyVelocityChart({ points }: { points: LearningHistoryPoint[] }) {
  const [chartType, setChartType] = useState<'bars' | 'area'>('bars');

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
      {/* Editorial KPI Header + Subtle Segmented Switch */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 border-bottom">
        <div className="d-flex align-items-baseline gap-2">
          <span className="fw-bold text-strong tabular" style={{ fontSize: '2rem', lineHeight: 1 }}>
            {totalHours}h
          </span>
          <span className="small text-muted">logged</span>
          {deltaPct !== 0 && (
            <span
              className="rounded-pill px-2 py-1 d-inline-flex align-items-center gap-1"
              style={{
                background: deltaPct > 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.12)',
                color: deltaPct > 0 ? '#059669' : '#dc2626',
                fontWeight: 600,
                fontSize: '0.72rem',
                lineHeight: 1
              }}
            >
              <ArrowUpRight size={11} /> {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}
            </span>
          )}
        </div>

        <div
          className="d-inline-flex p-1 rounded-pill bg-body-tertiary border"
          role="group"
          aria-label="Chart style"
        >
          <button
            type="button"
            className={`btn btn-sm rounded-pill border-0 px-3 py-1 fw-semibold ${
              chartType === 'bars' ? 'bg-body text-strong shadow-sm' : 'bg-transparent text-muted'
            }`}
            style={{ fontSize: '0.73rem', lineHeight: 1.25 }}
            onClick={() => setChartType('bars')}
          >
            Bars
          </button>
          <button
            type="button"
            className={`btn btn-sm rounded-pill border-0 px-3 py-1 fw-semibold ${
              chartType === 'area' ? 'bg-body text-strong shadow-sm' : 'bg-transparent text-muted'
            }`}
            style={{ fontSize: '0.73rem', lineHeight: 1.25 }}
            onClick={() => setChartType('area')}
          >
            Area
          </button>
        </div>
      </div>

      {/* Full-Width Responsive Recharts Canvas */}
      <div style={{ width: '100%', height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            barCategoryGap="6%"
            margin={{ top: 12, right: 12, left: -18, bottom: 2 }}
          >
            <defs>
              <linearGradient id="rechartsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#2563eb" stopOpacity={0.01} />
              </linearGradient>
            </defs>

            <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="var(--border)" strokeOpacity={0.65} />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--muted)', fontSize: 11.5, fontWeight: 500 }}
              dy={8}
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
              cursor={{ fill: 'rgba(37, 99, 235, 0.05)', stroke: 'rgba(37, 99, 235, 0.25)', strokeDasharray: '3 3' }}
            />
            <ReferenceLine
              y={avgHours}
              stroke="#94a3b8"
              strokeDasharray="4 4"
              strokeWidth={1.25}
              label={{
                value: `Avg ${avgHours.toFixed(1)}h`,
                position: 'insideTopLeft',
                fill: '#64748b',
                fontSize: 10.5,
                fontWeight: 600
              }}
            />

            {chartType === 'bars' ? (
              <Bar dataKey="hours" radius={[10, 10, 3, 3]} animationDuration={500}>
                {data.map((entry, idx) => {
                  const isHighlighted = idx === data.length - 1 || entry.hours === peakPoint.hours;
                  return (
                    <Cell
                      key={entry.name}
                      fill={isHighlighted ? '#2563eb' : 'rgba(37, 99, 235, 0.24)'}
                    />
                  );
                })}
              </Bar>
            ) : (
              <Area
                type="monotone"
                dataKey="hours"
                stroke="#2563eb"
                strokeWidth={2.4}
                fill="url(#rechartsAreaGrad)"
                dot={{ r: 4, fill: '#ffffff', stroke: '#2563eb', strokeWidth: 2.2 }}
                activeDot={{ r: 6, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
                animationDuration={550}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Unified Subtle Footer Strip */}
      <div className="rounded-3 bg-body-tertiary border px-3 py-2 d-flex align-items-center justify-content-between text-center">
        <div className="flex-grow-1 px-2">
          <div className="text-muted" style={{ fontSize: '0.7rem', fontWeight: 500 }}>Peak Week</div>
          <div className="fw-bold small tabular text-strong mt-1">
            {peakPoint.hours}h <span className="text-muted fw-normal">({peakPoint.name})</span>
          </div>
        </div>
        <div className="vr opacity-25 my-1" />
        <div className="flex-grow-1 px-2">
          <div className="text-muted" style={{ fontSize: '0.7rem', fontWeight: 500 }}>Weekly Avg</div>
          <div className="fw-bold small tabular text-strong mt-1">{avgHours.toFixed(1)} hrs</div>
        </div>
        <div className="vr opacity-25 my-1" />
        <div className="flex-grow-1 px-2">
          <div className="text-muted" style={{ fontSize: '0.7rem', fontWeight: 500 }}>10h Goal</div>
          <div className="fw-bold small tabular text-success mt-1">
            {Math.min(100, Math.round((lastVal / 10) * 100))}%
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
  const totalStudyHours = history.reduce((sum, p) => sum + p.value, 0);
  const avgWeeklyHours = history.length > 0 ? totalStudyHours / history.length : 0;
  const peakHours = history.reduce((max, p) => Math.max(max, p.value), 0);
  const avgMastery =
    courses.length > 0
      ? Math.round(courses.reduce((sum, c) => sum + c.progress, 0) / courses.length)
      : 0;
  const lastStudy = history[history.length - 1]?.value ?? 0;
  const prevStudy = history.length > 1 ? history[history.length - 2].value : lastStudy;
  const velocityDelta = prevStudy > 0 ? Math.round(((lastStudy - prevStudy) / prevStudy) * 100) : 0;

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

  const kpiCards = [
    {
      label: 'Total Study Time',
      value: `${totalStudyHours}h`,
      sub: velocityDelta !== 0 ? `${velocityDelta > 0 ? '+' : ''}${velocityDelta}% vs prior week` : 'Logged this term',
      tone: 'text-success',
      icon: Clock,
      iconClass: 'sq--blue'
    },
    {
      label: 'Avg Course Mastery',
      value: `${avgMastery}%`,
      sub: avgMastery >= 80 ? 'On mastery target' : `${Math.max(0, 80 - avgMastery)}% to 80% goal`,
      tone: 'text-primary',
      icon: Target,
      iconClass: 'sq--indigo'
    },
    {
      label: 'Weekly Pace',
      value: `${avgWeeklyHours.toFixed(1)}h`,
      sub: `Peak week: ${peakHours}h`,
      tone: 'text-muted',
      icon: TrendingUp,
      iconClass: 'sq--teal'
    },
    {
      label: 'Total Engagement',
      value: `${totalActivities}`,
      sub: `${courses.length} course · ${attendanceCount} check-ins`,
      tone: 'text-muted',
      icon: Award,
      iconClass: 'sq--emerald'
    }
  ];

  return (
    <div className="d-flex flex-column gap-4">
      {/* Executive 4-KPI Overview Strip */}
      <div className="row g-3">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="col-6 col-xl-3">
              <Card className="h-100 border-0 shadow-sm">
                <div className="card-body p-3 px-4 d-flex flex-column justify-content-between gap-2">
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <span className="small fw-medium text-muted">{kpi.label}</span>
                    <span className={`sq sq--sm ${kpi.iconClass}`}>
                      <Icon size={14} />
                    </span>
                  </div>
                  <div>
                    <div className="h3 fw-bold text-strong mb-0 tabular">{kpi.value}</div>
                    <div className={`small mt-1 ${kpi.tone}`} style={{ fontSize: '0.74rem' }}>
                      {kpi.sub}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          );
        })}
      </div>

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
    </div>
  );
}
