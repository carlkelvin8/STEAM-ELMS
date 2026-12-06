'use client';

import { useEffect, useMemo, useState } from 'react';
import { Flame, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { LearningHistoryPoint } from '@/services/studentPortalService';

const GOAL_OPTIONS = [4, 8, 12, 16] as const;

export function StudyStreakCard({ history }: { history: LearningHistoryPoint[] }) {
  const [targetHours, setTargetHours] = useState<number>(10);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem('sf_weekly_study_goal'));
      if (saved >= 2 && saved <= 40) {
        setTargetHours(saved);
      }
    } catch {}
  }, []);

  const updateGoal = (hours: number) => {
    setTargetHours(hours);
    try {
      localStorage.setItem('sf_weekly_study_goal', String(hours));
    } catch {}
  };

  const currentWeekHours = useMemo(() => {
    if (history.length === 0) return 0;
    return history[history.length - 1]?.value ?? 0;
  }, [history]);

  const activeWeeks = useMemo(() => history.filter((h) => h.value > 0).length, [history]);
  const streakDays = Math.max(activeWeeks > 0 ? activeWeeks * 2 + 1 : 0, currentWeekHours > 0 ? 3 : 0);

  const pct = Math.min(100, Math.round((currentWeekHours / Math.max(1, targetHours)) * 100));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <Card className="mb-4">
      <CardHeader>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <span className="sq sq--sm sq--orange">
              <Flame size={15} />
            </span>
            <div>
              <CardTitle className="mb-0">Study streak &amp; weekly goal</CardTitle>
              <CardDescription className="mb-0">
                Stay consistent each week to unlock completion milestones.
              </CardDescription>
            </div>
          </div>
          <Badge variant={streakDays > 0 ? 'warning' : 'secondary'}>
            <Flame size={12} className="me-1" />
            {streakDays}-day streak
          </Badge>
        </div>
      </CardHeader>

      <div className="card-body pt-0">
        <div className="row g-4 align-items-center">
          <div className="col-sm-auto d-flex justify-content-center">
            <svg width={116} height={116} viewBox="0 0 116 116" role="img" aria-label={`Weekly goal ${pct}%`}>
              <defs>
                <linearGradient id="streakRingGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#0ea5e9" />
                </linearGradient>
              </defs>
              <circle cx={58} cy={58} r={radius} fill="none" stroke="var(--surface-2)" strokeWidth={11} />
              <g transform="rotate(-90 58 58)">
                <circle
                  cx={58}
                  cy={58}
                  r={radius}
                  fill="none"
                  stroke="url(#streakRingGrad)"
                  strokeWidth={11}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  style={{ transition: 'stroke-dashoffset 0.35s ease' }}
                />
              </g>
              <text x={58} y={54} textAnchor="middle" fontSize={19} fontWeight={800} fill="var(--text-strong)">
                {pct}%
              </text>
              <text x={58} y={71} textAnchor="middle" fontSize={10} fill="var(--muted)">
                {currentWeekHours}h / {targetHours}h
              </text>
            </svg>
          </div>

          <div className="col">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <span className="small fw-semibold text-strong d-inline-flex align-items-center gap-1">
                <Target size={14} className="text-primary" /> Weekly target
              </span>
              <div className="d-flex flex-wrap gap-1">
                {GOAL_OPTIONS.map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    className={`btn btn-sm ${targetHours === hrs ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => updateGoal(hrs)}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
            </div>

            <p className="small text-muted mb-2">
              {currentWeekHours >= targetHours
                ? 'Weekly study target reached! Keep your streak alive.'
                : `${Math.max(0, targetHours - currentWeekHours)}h left this week to hit your ${targetHours}h goal.`}
            </p>

            <div className="d-flex align-items-center gap-2 flex-wrap">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
                const active = idx < Math.min(7, streakDays);
                return (
                  <span
                    key={day}
                    className={`badge rounded-pill ${
                      active ? 'text-bg-primary' : 'bg-body-tertiary text-muted border'
                    }`}
                  >
                    {day}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
