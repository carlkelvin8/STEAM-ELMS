'use client';

import { useEffect, useState } from 'react';
import { BarChart3, PieChart as PieIcon, TrendingUp } from 'lucide-react';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { fetchAttendanceData } from '@/services/attendanceService';
import {
  fetchStudentPortalData,
  LearningHistoryPoint,
  StudentCourseSummary
} from '@/services/studentPortalService';

const CHART_PALETTE = [
  { id: 'indigo', start: '#818cf8', end: '#4f46e5', solid: '#5b4de8' },
  { id: 'sky', start: '#38bdf8', end: '#0284c7', solid: '#0ea5e9' },
  { id: 'emerald', start: '#34d399', end: '#059669', solid: '#10b981' },
  { id: 'amber', start: '#fbbf24', end: '#d97706', solid: '#f59e0b' },
  { id: 'violet', start: '#c084fc', end: '#7c3aed', solid: '#8b5cf6' },
  { id: 'rose', start: '#fb7185', end: '#e11d48', solid: '#f43f5e' }
];

function buildSmoothPath(coords: Array<{ x: number; y: number }>) {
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

function CourseBarChart({ courses }: { courses: StudentCourseSummary[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const items =
    courses.length > 0
      ? courses.slice(0, 6).map((c) => ({ label: c.title, value: c.progress }))
      : [{ label: 'No courses yet', value: 0 }];

  const width = 460;
  const height = 236;
  const padLeft = 38;
  const padRight = 14;
  const padBottom = 42;
  const padTop = 26;
  const chartW = width - padLeft - padRight;
  const chartH = height - padBottom - padTop;
  const slotWidth = chartW / Math.max(1, items.length);
  const barWidth = Math.min(46, Math.max(22, slotWidth * 0.52));

  const activeItem = hoveredIdx !== null ? items[hoveredIdx] : null;

  return (
    <div className="position-relative">
      {activeItem ? (
        <div className="chart-tooltip">
          <span className="fw-semibold text-strong">{activeItem.label}</span>
          <span className="chart-tooltip__val tabular">{activeItem.value}%</span>
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-100"
        style={{ maxHeight: 240 }}
        role="img"
        aria-label="Course progress bar chart"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          {CHART_PALETTE.map((tone) => (
            <linearGradient key={tone.id} id={`barGrad-${tone.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={tone.start} />
              <stop offset="100%" stopColor={tone.end} />
            </linearGradient>
          ))}
          <filter id="barGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#5b4de8" floodOpacity="0.22" />
          </filter>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padTop + chartH - (tick / 100) * chartH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--border)"
                strokeDasharray={tick === 0 ? undefined : '4 4'}
              />
              <text x={padLeft - 8} y={y + 3.5} textAnchor="end" fontSize={10.5} fill="var(--muted)">
                {tick}%
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const clamped = Math.max(0, Math.min(100, item.value));
          const barH = Math.max(clamped > 0 ? 6 : 2, (clamped / 100) * chartH);
          const x = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
          const y = padTop + chartH - barH;
          const tone = CHART_PALETTE[idx % CHART_PALETTE.length];
          const isHovered = hoveredIdx === idx;
          const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
          const shortLabelLimit = items.length <= 2 ? 28 : items.length <= 4 ? 18 : 13;
          const shortLabel =
            item.label.length > shortLabelLimit
              ? `${item.label.slice(0, shortLabelLimit - 1)}…`
              : item.label;

          return (
            <g
              key={`${item.label}-${idx}`}
              style={{
                opacity: isDimmed ? 0.42 : 1,
                transition: 'opacity 0.18s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={() => setHoveredIdx(idx)}
            >
              {/* Full-height subtle track */}
              <rect
                x={x}
                y={padTop}
                width={barWidth}
                height={chartH}
                rx={10}
                fill="var(--surface-2)"
                stroke="var(--border)"
                strokeWidth={0.75}
              />
              {/* Gradient value bar */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barH}
                rx={10}
                fill={`url(#barGrad-${tone.id})`}
                filter={isHovered ? 'url(#barGlow)' : undefined}
              />
              <text
                x={x + barWidth / 2}
                y={Math.max(14, y - 7)}
                textAnchor="middle"
                fontSize={11}
                fontWeight={700}
                fill={isHovered ? tone.solid : 'var(--text-strong)'}
              >
                {item.value}%
              </text>
              <text
                x={x + barWidth / 2}
                y={height - 15}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={isHovered ? 600 : 500}
                fill={isHovered ? 'var(--text-strong)' : 'var(--muted)'}
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function StudyLineChart({ points }: { points: LearningHistoryPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const data = points.length > 0 ? points : [{ label: 'Now', value: 0 }];
  const width = 460;
  const height = 236;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 38;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const rawMax = Math.max(...data.map((p) => p.value), 8);
  const maxVal = Math.max(8, Math.ceil(rawMax / 4) * 4);

  const coords = data.map((p, i) => {
    const x = padLeft + (data.length === 1 ? chartW / 2 : (i / (data.length - 1)) * chartW);
    const y = padTop + chartH - (p.value / maxVal) * chartH;
    return { x, y, label: p.label, value: p.value };
  });

  const linePath = buildSmoothPath(coords);
  const areaPath =
    coords.length > 0
      ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${padTop + chartH} L${coords[0].x.toFixed(1)},${padTop + chartH} Z`
      : '';

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="position-relative">
      {activePoint ? (
        <div className="chart-tooltip">
          <span className="fw-semibold text-strong">{activePoint.label}</span>
          <span className="chart-tooltip__val tabular">{activePoint.value}h</span>
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-100"
        style={{ maxHeight: 240 }}
        role="img"
        aria-label="Weekly study hours line chart"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="studyAreaGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#5b4de8" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#0ea5e9" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id="studyStrokeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5b4de8" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
          <filter id="lineGlow" x="-10%" y="-20%" width="120%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#5b4de8" floodOpacity="0.28" />
          </filter>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padTop + chartH - ratio * chartH;
          const val = Math.round(ratio * maxVal);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--border)"
                strokeDasharray={ratio === 0 ? undefined : '4 4'}
              />
              <text x={padLeft - 8} y={y + 3.5} textAnchor="end" fontSize={10.5} fill="var(--muted)">
                {val}h
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#studyAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="url(#studyStrokeGrad)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#lineGlow)"
        />

        {activePoint ? (
          <line
            x1={activePoint.x}
            y1={padTop}
            x2={activePoint.x}
            y2={padTop + chartH}
            stroke="var(--primary)"
            strokeWidth={1.25}
            strokeDasharray="3 3"
            opacity={0.6}
          />
        ) : null}

        {coords.map((c, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g key={c.label} style={{ cursor: 'pointer' }} onMouseEnter={() => setHoveredIdx(idx)}>
              {/* Invisible hit zone for easy hovering */}
              <rect x={c.x - 18} y={padTop} width={36} height={chartH + 24} fill="transparent" />
              {isHovered ? <circle cx={c.x} cy={c.y} r={10} fill="var(--primary)" opacity={0.16} /> : null}
              <circle
                cx={c.x}
                cy={c.y}
                r={isHovered ? 5.5 : 4.2}
                fill="var(--surface)"
                stroke={isHovered ? '#0ea5e9' : '#5b4de8'}
                strokeWidth={2.5}
              />
              <text
                x={c.x}
                y={c.y - 11}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fill={isHovered ? 'var(--primary)' : 'var(--text-strong)'}
              >
                {c.value}h
              </text>
              <text
                x={c.x}
                y={height - 13}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={isHovered ? 600 : 500}
                fill={isHovered ? 'var(--text-strong)' : 'var(--muted)'}
              >
                {c.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function ActivityPieChart({
  slices
}: {
  slices: Array<{ label: string; value: number; color: string; gradStart: string; gradEnd: string }>;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const rawTotal = slices.reduce((sum, s) => sum + s.value, 0);
  const total = rawTotal || 1;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : null;
  const activePct = activeSlice ? Math.round((activeSlice.value / total) * 100) : null;

  return (
    <div className="d-flex flex-column flex-md-row align-items-center gap-4">
      <div className="position-relative flex-shrink-0">
        <svg
          width={184}
          height={184}
          viewBox="0 0 184 184"
          role="img"
          aria-label="Activity breakdown pie chart"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            {slices.map((slice, idx) => (
              <linearGradient key={slice.label} id={`donutGrad-${idx}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={slice.gradStart} />
                <stop offset="100%" stopColor={slice.gradEnd} />
              </linearGradient>
            ))}
          </defs>

          {/* Background ring track */}
          <circle cx={92} cy={92} r={radius} fill="none" stroke="var(--surface-2)" strokeWidth={26} />

          <g transform="rotate(-90 92 92)">
            {slices.map((slice, idx) => {
              if (slice.value <= 0) return null;
              const pct = slice.value / total;
              const gap = slices.filter((s) => s.value > 0).length > 1 ? 3 : 0;
              const dash = Math.max(0, pct * circumference - gap);
              const offset = -accumulated * circumference;
              accumulated += pct;
              const isHovered = hoveredIdx === idx;
              const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;

              return (
                <circle
                  key={slice.label}
                  cx={92}
                  cy={92}
                  r={radius}
                  fill="none"
                  stroke={`url(#donutGrad-${idx})`}
                  strokeWidth={isHovered ? 31 : 25}
                  strokeLinecap="butt"
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  style={{
                    opacity: isDimmed ? 0.35 : 1,
                    transition: 'stroke-width 0.18s ease, opacity 0.18s ease',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                />
              );
            })}
          </g>

          <text x={92} y={88} textAnchor="middle" fontSize={22} fontWeight={800} fill="var(--text-strong)">
            {activeSlice ? `${activePct}%` : rawTotal}
          </text>
          <text x={92} y={107} textAnchor="middle" fontSize={10.5} fontWeight={500} fill="var(--muted)">
            {activeSlice ? activeSlice.label.split(' ')[0] : 'Activities'}
          </text>
        </svg>
      </div>

      <div className="d-grid gap-2 flex-grow-1 w-100">
        {slices.map((slice, idx) => {
          const pct = Math.round((slice.value / total) * 100);
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={slice.label}
              className={`chart-legend-row ${isHovered ? 'is-active' : ''}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                <span className="d-inline-flex align-items-center gap-2 small fw-medium text-strong">
                  <span
                    className="rounded-circle d-inline-block flex-shrink-0"
                    style={{ width: 10, height: 10, backgroundColor: slice.color }}
                  />
                  <span>{slice.label}</span>
                </span>
                <span className="small fw-semibold tabular text-strong">
                  {slice.value} <span className="text-muted fw-normal">({pct}%)</span>
                </span>
              </div>
              <div className="chart-legend-track">
                <div
                  className="chart-legend-fill"
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${slice.gradStart}, ${slice.gradEnd})`
                  }}
                />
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

  const avgProgress =
    courses.length > 0
      ? Math.round(courses.reduce((sum, c) => sum + c.progress, 0) / courses.length)
      : 0;
  const totalStudyHours = history.reduce((sum, p) => sum + p.value, 0);
  const totalActivities = courses.length + lessonsCount + assessmentsDone + attendanceCount;

  const pieSlices = [
    {
      label: 'Enrolled courses',
      value: Math.max(courses.length, 0),
      color: CHART_PALETTE[0].solid,
      gradStart: CHART_PALETTE[0].start,
      gradEnd: CHART_PALETTE[0].end
    },
    {
      label: 'Lessons available',
      value: Math.max(lessonsCount, 0),
      color: CHART_PALETTE[2].solid,
      gradStart: CHART_PALETTE[2].start,
      gradEnd: CHART_PALETTE[2].end
    },
    {
      label: 'Assessments completed',
      value: Math.max(assessmentsDone, 0),
      color: CHART_PALETTE[3].solid,
      gradStart: CHART_PALETTE[3].start,
      gradEnd: CHART_PALETTE[3].end
    },
    {
      label: 'Attendance check-ins',
      value: Math.max(attendanceCount, 0),
      color: CHART_PALETTE[4].solid,
      gradStart: CHART_PALETTE[4].start,
      gradEnd: CHART_PALETTE[4].end
    }
  ];

  return (
    <div className="row g-4 mb-4">
      <div className="col-lg-6">
        <Card className="h-100 chart-card">
          <CardHeader>
            <div className="d-flex align-items-start justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="sq sq--sm sq--indigo">
                  <BarChart3 size={15} />
                </span>
                <div>
                  <CardTitle className="mb-0">Course Progress</CardTitle>
                  <CardDescription className="mb-0">Completion across enrolled courses</CardDescription>
                </div>
              </div>
              <span className="chart-kpi-pill tabular">Avg {avgProgress}%</span>
            </div>
          </CardHeader>
          <div className="card-body pt-0">
            <CourseBarChart courses={courses} />
          </div>
        </Card>
      </div>

      <div className="col-lg-6">
        <Card className="h-100 chart-card">
          <CardHeader>
            <div className="d-flex align-items-start justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="sq sq--sm sq--blue">
                  <TrendingUp size={15} />
                </span>
                <div>
                  <CardTitle className="mb-0">Study Hours Trend</CardTitle>
                  <CardDescription className="mb-0">Weekly study time progression</CardDescription>
                </div>
              </div>
              <span className="chart-kpi-pill tabular">{totalStudyHours}h total</span>
            </div>
          </CardHeader>
          <div className="card-body pt-0">
            <StudyLineChart points={history} />
          </div>
        </Card>
      </div>

      <div className="col-12">
        <Card className="chart-card">
          <CardHeader>
            <div className="d-flex align-items-start justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="sq sq--sm sq--teal">
                  <PieIcon size={15} />
                </span>
                <div>
                  <CardTitle className="mb-0">Activity Distribution</CardTitle>
                  <CardDescription className="mb-0">
                    Interactive breakdown of courses, lessons, assessments, and attendance
                  </CardDescription>
                </div>
              </div>
              <span className="chart-kpi-pill tabular">{totalActivities} total</span>
            </div>
          </CardHeader>
          <div className="card-body pt-0">
            <ActivityPieChart slices={pieSlices} />
          </div>
        </Card>
      </div>
    </div>
  );
}
