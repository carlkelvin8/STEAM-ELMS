'use client';

import { useEffect, useMemo, useState } from 'react';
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

function buildSmoothAreaPath(coords: Array<{ x: number; y: number }>) {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
  let d = `M${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C${cx},${p0.y.toFixed(1)} ${cx},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
  }
  return d;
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
 * Interactive Crosshair Area / Bar Trend Chart with zero overlapping labels.
 */
function StudyVelocityChart({ points }: { points: LearningHistoryPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [chartType, setChartType] = useState<'area' | 'bars'>('area');

  const data = useMemo(
    () => (points.length > 0 ? points : [{ label: 'Current', value: 0 }]),
    [points]
  );

  const totalHours = data.reduce((sum, p) => sum + p.value, 0);
  const avgHours = totalHours / Math.max(1, data.length);
  const maxVal = Math.max(10, Math.ceil(Math.max(...data.map((d) => d.value), 1) / 4) * 4);

  const lastVal = data[data.length - 1]?.value ?? 0;
  const prevVal = data.length > 1 ? data[data.length - 2].value : lastVal;
  const deltaPct = prevVal > 0 ? Math.round(((lastVal - prevVal) / prevVal) * 100) : 0;

  const width = 480;
  const height = 196;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 30;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const coords = data.map((pt, i) => {
    const x =
      data.length === 1
        ? padLeft + chartW / 2
        : padLeft + (i / (data.length - 1)) * chartW;
    const y = padTop + chartH - (pt.value / maxVal) * chartH;
    return { x, y, label: pt.label, value: pt.value };
  });

  const linePath = buildSmoothAreaPath(coords);
  const areaPath =
    coords.length > 0
      ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padTop + chartH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padTop + chartH).toFixed(1)} Z`
      : '';

  const avgY = padTop + chartH - (avgHours / maxVal) * chartH;
  const activePt = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="d-flex flex-column gap-2">
      {/* Editorial KPI + View Switch */}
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
            className={`btn ${chartType === 'area' ? 'btn-primary' : 'btn-outline-secondary'}`}
            style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem' }}
            onClick={() => setChartType('area')}
          >
            Curve
          </button>
          <button
            type="button"
            className={`btn ${chartType === 'bars' ? 'btn-primary' : 'btn-outline-secondary'}`}
            style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem' }}
            onClick={() => setChartType('bars')}
          >
            Bars
          </button>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="position-relative">
        {activePt && (
          <div
            className="position-absolute px-2 py-1 rounded-2 shadow-sm small"
            style={{
              top: 4,
              right: 8,
              background: '#0f172a',
              color: '#f8fafc',
              fontSize: '0.74rem',
              zIndex: 3,
              pointerEvents: 'none'
            }}
          >
            <span className="text-info fw-semibold">{activePt.label}:</span>{' '}
            <strong className="tabular">{activePt.value} hrs</strong>
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-100"
          style={{ height: 196 }}
          role="img"
          aria-label="Weekly study hours trend chart"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="steamAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="steamStrokeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>

          {/* Horizontal Y ticks */}
          {[0, 0.5, 1].map((ratio) => {
            const val = Math.round(maxVal * ratio);
            const y = padTop + chartH - ratio * chartH;
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--border)"
                  strokeDasharray={ratio === 0 ? undefined : '3 4'}
                />
                <text x={padLeft - 8} y={y + 3.5} textAnchor="end" fontSize={10} fill="var(--muted)">
                  {val}h
                </text>
              </g>
            );
          })}

          {/* Weekly Average Benchmark Line */}
          <line
            x1={padLeft}
            y1={avgY}
            x2={width - padRight}
            y2={avgY}
            stroke="#14b8a6"
            strokeOpacity="0.55"
            strokeDasharray="5 4"
            strokeWidth={1.2}
          />
          <text x={width - padRight} y={avgY - 5} textAnchor="end" fontSize={9.5} fill="#0d9488" fontWeight={600}>
            Avg {avgHours.toFixed(1)}h
          </text>

          {chartType === 'area' ? (
            <>
              <path d={areaPath} fill="url(#steamAreaGrad)" />
              <path
                d={linePath}
                fill="none"
                stroke="url(#steamStrokeGrad)"
                strokeWidth={2.8}
                strokeLinecap="round"
              />
            </>
          ) : (
            coords.map((pt, idx) => {
              const bw = Math.min(44, (chartW / Math.max(1, coords.length)) * 0.45);
              const bh = Math.max(4, padTop + chartH - pt.y);
              const isHov = hoveredIdx === idx;
              return (
                <rect
                  key={pt.label}
                  x={pt.x - bw / 2}
                  y={pt.y}
                  width={bw}
                  height={bh}
                  rx={6}
                  fill="url(#steamStrokeGrad)"
                  opacity={hoveredIdx === null || isHov ? 0.92 : 0.4}
                />
              );
            })
          )}

          {/* Crosshair + Interactive Hit Zones */}
          {coords.map((pt, idx) => {
            const isHov = hoveredIdx === idx;
            const zoneW = chartW / Math.max(1, coords.length);
            return (
              <g
                key={pt.label}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoveredIdx(idx)}
              >
                {isHov && (
                  <line
                    x1={pt.x}
                    y1={padTop}
                    x2={pt.x}
                    y2={padTop + chartH}
                    stroke="#0ea5e9"
                    strokeWidth={1.2}
                    strokeDasharray="3 3"
                  />
                )}
                {chartType === 'area' && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHov ? 6 : 4}
                    fill="#ffffff"
                    stroke={isHov ? '#06b6d4' : '#2563eb'}
                    strokeWidth={isHov ? 3 : 2.2}
                  />
                )}
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={isHov ? 700 : 500}
                  fill={isHov ? 'var(--text-strong)' : 'var(--muted)'}
                >
                  {pt.label}
                </text>
                {/* Invisible wider hit column for effortless hover */}
                <rect
                  x={pt.x - zoneW / 2}
                  y={padTop}
                  width={zoneW}
                  height={chartH + padBottom}
                  fill="transparent"
                />
              </g>
            );
          })}
        </svg>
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
    <div className="row g-4 mb-4">
      <div className="col-lg-6">
        <Card className="h-100 border-0 shadow-sm">
          <CardHeader>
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
          <div className="card-body pt-0">
            <CourseMasteryChart courses={courses} />
          </div>
        </Card>
      </div>

      <div className="col-lg-6">
        <Card className="h-100 border-0 shadow-sm">
          <CardHeader>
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
          <div className="card-body pt-0">
            <StudyVelocityChart points={history} />
          </div>
        </Card>
      </div>

      <div className="col-12">
        <Card className="border-0 shadow-sm">
          <CardHeader>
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
          <div className="card-body pt-0">
            <ActivityProportionBreakdown items={activityItems} />
          </div>
        </Card>
      </div>
    </div>
  );
}
