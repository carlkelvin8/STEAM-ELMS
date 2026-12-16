'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Flame, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { LearningHistoryPoint } from '@/services/studentPortalService';

const GOAL_OPTIONS = [4, 8, 10, 12, 16] as const;

export function StudyStreakCard({
  history,
  className = 'mb-4'
}: {
  history: LearningHistoryPoint[];
  className?: string;
}) {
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
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <Card className={`border-0 shadow-sm ${className}`}>
      <CardHeader className="px-4 pt-4 pb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <span className="sq sq--sm sq--orange">
              <Flame size={15} />
            </span>
            <div>
              <CardTitle className="mb-0">Study Streak &amp; Weekly Goal</CardTitle>
              <CardDescription className="mb-0">
                Stay consistent each week to unlock completion milestones.
              </CardDescription>
            </div>
          </div>
          <Badge variant={streakDays > 0 ? 'warning' : 'secondary'}>
            <Flame size={12} />
            {streakDays}-day streak
          </Badge>
        </div>
      </CardHeader>

      <div className="card-body pt-0 px-4 pb-4 d-flex flex-column justify-content-between gap-4">
        <div className="d-flex flex-column flex-sm-row align-items-center gap-4">
          {/* Crisp Radial Ring */}
          <div className="flex-shrink-0 d-flex justify-content-center">
            <svg width={124} height={124} viewBox="0 0 124 124" role="img" aria-label={`Weekly goal ${pct}%`}>
              <defs>
                <linearGradient id="streakRingGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
              <circle cx={62} cy={62} r={radius} fill="none" stroke="var(--surface-2, #e2e8f0)" strokeWidth={11} />
              <g transform="rotate(-90 62 62)">
                <circle
                  cx={62}
                  cy={62}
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
              <text x={62} y={58} textAnchor="middle" fontSize={22} fontWeight={800} fill="var(--text-strong)">
                {pct}%
              </text>
              <text x={62} y={76} textAnchor="middle" fontSize={11} fill="var(--muted)">
                {currentWeekHours}h / {targetHours}h
              </text>
            </svg>
          </div>

          {/* Goal Controls + Status */}
          <div className="flex-grow-1 w-100 d-flex flex-column gap-3">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <span className="small fw-semibold text-strong d-inline-flex align-items-center gap-1">
                <Target size={14} className="text-primary" /> Weekly target
              </span>
              <div className="d-inline-flex p-1 rounded-pill bg-body-tertiary border">
                {GOAL_OPTIONS.map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    className={`btn btn-sm rounded-pill border-0 px-2 py-1 fw-semibold ${
                      targetHours === hrs ? 'bg-body text-primary shadow-sm' : 'bg-transparent text-muted'
                    }`}
                    style={{ fontSize: '0.72rem', minWidth: 34 }}
                    onClick={() => updateGoal(hrs)}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3 bg-body-tertiary border px-3 py-2 small text-muted">
              {currentWeekHours >= targetHours ? (
                <span className="fw-semibold text-success">
                  Weekly study target reached! Keep your streak alive.
                </span>
              ) : (
                <>
                  <strong className="text-strong">{Math.max(0, targetHours - currentWeekHours)}h left</strong> this
                  week to hit your {targetHours}h study goal.
                </>
              )}
            </div>

            {/* Full-Width 7-Day Streak Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                gap: '0.5rem'
              }}
            >
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
                const active = idx < Math.min(7, streakDays);
                return (
                  <div
                    key={day}
                    className="rounded-3 py-2 px-1 d-flex flex-column align-items-center gap-1"
                    style={{
                      background: active ? 'rgba(37, 99, 235, 0.08)' : 'var(--surface-2, #f8fafc)',
                      border: active ? '1px solid rgba(37, 99, 235, 0.25)' : '1px solid var(--border, #e2e8f0)'
                    }}
                  >
                    <span
                      className={active ? 'fw-semibold text-primary' : 'text-muted'}
                      style={{ fontSize: '0.68rem' }}
                    >
                      {day}
                    </span>
                    <span
                      className="rounded-circle d-inline-flex align-items-center justify-content-center"
                      style={{
                        width: 22,
                        height: 22,
                        background: active ? '#2563eb' : 'transparent',
                        border: active ? 'none' : '1.5px dashed var(--border, #cbd5e1)',
                        color: '#ffffff'
                      }}
                    >
                      {active ? <Check size={12} strokeWidth={2.8} /> : null}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
