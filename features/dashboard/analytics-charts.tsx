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

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];

function CourseBarChart({ courses }: { courses: StudentCourseSummary[] }) {
  const items =
    courses.length > 0
      ? courses.slice(0, 6).map((c) => ({ label: c.title, value: c.progress }))
      : [{ label: 'No courses', value: 0 }];

  const width = 420;
  const height = 210;
  const padBottom = 38;
  const padTop = 20;
  const chartHeight = height - padBottom - padTop;
  const slotWidth = width / Math.max(1, items.length);
  const barWidth = Math.min(44, slotWidth * 0.55);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-100"
      style={{ maxHeight: 220 }}
      role="img"
      aria-label="Course progress bar chart"
    >
      {[0, 25, 50, 75, 100].map((tick) => {
        const y = padTop + chartHeight - (tick / 100) * chartHeight;
        return (
          <g key={tick}>
            <line x1={28} y1={y} x2={width - 8} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
            <text x={22} y={y + 4} textAnchor="end" fontSize={10} fill="var(--muted)">
              {tick}%
            </text>
          </g>
        );
      })}
      {items.map((item, idx) => {
        const barH = (Math.max(0, Math.min(100, item.value)) / 100) * chartHeight;
        const x = 28 + idx * ((width - 36) / items.length) + ((width - 36) / items.length - barWidth) / 2;
        const y = padTop + chartHeight - barH;
        const shortLabel = item.label.length > 12 ? `${item.label.slice(0, 11)}…` : item.label;
        return (
          <g key={`${item.label}-${idx}`}>
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={Math.max(2, barH)}
              rx={6}
              fill={PIE_COLORS[idx % PIE_COLORS.length]}
            />
            <text x={x + barWidth / 2} y={y - 5} textAnchor="middle" fontSize={10} fontWeight={600} fill="var(--text-strong)">
              {item.value}%
            </text>
            <text x={x + barWidth / 2} y={height - 14} textAnchor="middle" fontSize={10} fill="var(--muted)">
              {shortLabel}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function StudyLineChart({ points }: { points: LearningHistoryPoint[] }) {
  const data = points.length > 0 ? points : [{ label: 'Now', value: 0 }];
  const width = 420;
  const height = 210;
  const padX = 36;
  const padTop = 20;
  const padBottom = 34;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;
  const maxVal = Math.max(...data.map((p) => p.value), 10);

  const coords = data.map((p, i) => {
    const x = padX + (data.length === 1 ? chartW / 2 : (i / (data.length - 1)) * chartW);
    const y = padTop + chartH - (p.value / maxVal) * chartH;
    return { x, y, label: p.label, value: p.value };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${padTop + chartH} L${coords[0].x.toFixed(1)},${padTop + chartH} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-100"
      style={{ maxHeight: 220 }}
      role="img"
      aria-label="Weekly study hours line chart"
    >
      <defs>
        <linearGradient id="studyLineGrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((ratio) => {
        const y = padTop + chartH - ratio * chartH;
        const val = Math.round(ratio * maxVal);
        return (
          <g key={ratio}>
            <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
            <text x={padX - 6} y={y + 4} textAnchor="end" fontSize={10} fill="var(--muted)">
              {val}h
            </text>
          </g>
        );
      })}
      <path d={areaPath} fill="url(#studyLineGrad)" />
      <path d={linePath} fill="none" stroke="#3b82f6" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {coords.map((c) => (
        <g key={c.label}>
          <circle cx={c.x} cy={c.y} r={4.5} fill="#ffffff" stroke="#3b82f6" strokeWidth={2.5} />
          <text x={c.x} y={c.y - 9} textAnchor="middle" fontSize={10} fontWeight={600} fill="var(--text-strong)">
            {c.value}h
          </text>
          <text x={c.x} y={height - 12} textAnchor="middle" fontSize={10} fill="var(--muted)">
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function ActivityPieChart({
  slices
}: {
  slices: Array<{ label: string; value: number; color: string }>;
}) {
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="d-flex flex-column flex-sm-row align-items-center gap-4">
      <svg
        width={156}
        height={156}
        viewBox="0 0 156 156"
        role="img"
        aria-label="Activity breakdown pie chart"
      >
        <g transform="rotate(-90 78 78)">
          {slices.map((slice) => {
            const pct = slice.value / total;
            const dash = pct * circumference;
            const offset = -accumulated * circumference;
            accumulated += pct;
            return (
              <circle
                key={slice.label}
                cx={78}
                cy={78}
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={24}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
              />
            );
          })}
        </g>
        <text x={78} y={74} textAnchor="middle" fontSize={18} fontWeight={700} fill="var(--text-strong)">
          {total}
        </text>
        <text x={78} y={92} textAnchor="middle" fontSize={10} fill="var(--muted)">
          Activities
        </text>
      </svg>

      <div className="d-grid gap-2 flex-grow-1 w-100">
        {slices.map((slice) => {
          const pct = Math.round((slice.value / total) * 100);
          return (
            <div key={slice.label} className="d-flex align-items-center justify-content-between small">
              <span className="d-inline-flex align-items-center gap-2">
                <span
                  className="rounded-circle d-inline-block"
                  style={{ width: 10, height: 10, backgroundColor: slice.color }}
                />
                <span>{slice.label}</span>
              </span>
              <span className="fw-semibold tabular">
                {slice.value} ({pct}%)
              </span>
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

  const pieSlices = [
    { label: 'Enrolled courses', value: Math.max(courses.length, 0), color: PIE_COLORS[0] },
    { label: 'Lessons available', value: Math.max(lessonsCount, 0), color: PIE_COLORS[1] },
    { label: 'Assessments completed', value: Math.max(assessmentsDone, 0), color: PIE_COLORS[2] },
    { label: 'Attendance check-ins', value: Math.max(attendanceCount, 0), color: PIE_COLORS[3] }
  ];

  return (
    <div className="row g-4 mb-4">
      <div className="col-lg-6">
        <Card className="h-100">
          <CardHeader>
            <div className="d-flex align-items-center gap-2">
              <BarChart3 size={18} className="text-primary" />
              <CardTitle className="mb-0">Course progress (Bar chart)</CardTitle>
            </div>
            <CardDescription>Completion percentage across your enrolled courses.</CardDescription>
          </CardHeader>
          <div className="card-body pt-0">
            <CourseBarChart courses={courses} />
          </div>
        </Card>
      </div>

      <div className="col-lg-6">
        <Card className="h-100">
          <CardHeader>
            <div className="d-flex align-items-center gap-2">
              <TrendingUp size={18} className="text-primary" />
              <CardTitle className="mb-0">Study hours trend (Line chart)</CardTitle>
            </div>
            <CardDescription>Weekly study hours progression over time.</CardDescription>
          </CardHeader>
          <div className="card-body pt-0">
            <StudyLineChart points={history} />
          </div>
        </Card>
      </div>

      <div className="col-12">
        <Card>
          <CardHeader>
            <div className="d-flex align-items-center gap-2">
              <PieIcon size={18} className="text-primary" />
              <CardTitle className="mb-0">Activity distribution (Pie chart)</CardTitle>
            </div>
            <CardDescription>Breakdown of courses, lessons, quizzes, and attendance check-ins.</CardDescription>
          </CardHeader>
          <div className="card-body pt-0">
            <ActivityPieChart slices={pieSlices} />
          </div>
        </Card>
      </div>
    </div>
  );
}
