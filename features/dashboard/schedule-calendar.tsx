'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Megaphone
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getWeekDays, normalizeDateKey, ScheduleEvent, ScheduleEventKind, toDateKey } from '@/lib/schedule';
import { fetchAnnouncements } from '@/services/announcementService';
import { fetchAttendanceData } from '@/services/attendanceService';

const WEEKDAY_FMT = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const MONTH_DAY_FMT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

export function ScheduleCalendar({ role }: { role: 'student' | 'instructor' | 'administrator' }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [filterKind, setFilterKind] = useState<'all' | ScheduleEventKind>('all');
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isStaff = role === 'instructor' || role === 'administrator';

  const loadSchedule = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [assessments, sessions, announcements] = await Promise.all([
        fetch('/api/lms/assessments').then((r) => (r.ok ? r.json() : [])),
        fetchAttendanceData().catch(() => []),
        fetchAnnouncements().catch(() => [])
      ]);

      const nextEvents: ScheduleEvent[] = [];

      if (Array.isArray(assessments)) {
        for (const a of assessments as Array<{
          id: string;
          title: string;
          assessment_type?: string;
          due_date?: string | null;
          published?: boolean;
          status?: string;
        }>) {
          const dateKey = normalizeDateKey(a.due_date);
          if (!dateKey) continue;
          nextEvents.push({
            id: `assess-${a.id}`,
            kind: 'assessment',
            title: a.title,
            subtitle: `${a.assessment_type ?? 'quiz'} due`,
            dateKey,
            badge: a.published || a.status === 'published' ? 'Due' : 'Draft',
            tone: 'indigo',
            href: isStaff ? '/instructor/assessments' : '/dashboard/assessments'
          });
        }
      }

      for (const s of sessions) {
        const dateKey = normalizeDateKey(s.session_date);
        if (!dateKey) continue;
        nextEvents.push({
          id: `att-${s.id}`,
          kind: 'attendance',
          title: s.title,
          subtitle: `${s.course_title} · Code ${s.join_code}`,
          dateKey,
          badge: s.status === 'open' ? 'Open' : 'Closed',
          tone: 'teal',
          href: isStaff ? '/instructor/attendance' : '/dashboard/attendance'
        });
      }

      for (const ann of announcements) {
        if (!ann.pinned && ann.priority !== 'urgent' && ann.priority !== 'important') continue;
        const dateKey = normalizeDateKey(ann.created_at);
        if (!dateKey) continue;
        nextEvents.push({
          id: `ann-${ann.id}`,
          kind: 'announcement',
          title: ann.title,
          subtitle: `By ${ann.author_name}`,
          dateKey,
          badge: ann.priority === 'urgent' ? 'Urgent' : ann.pinned ? 'Pinned' : 'Important',
          tone: ann.priority === 'urgent' ? 'rose' : 'amber',
          href: isStaff ? '/instructor/announcements' : '/dashboard/announcements'
        });
      }

      setEvents(nextEvents);
    } catch {
      setError('Unable to load schedule items right now.');
    } finally {
      setLoading(false);
    }
  }, [isStaff]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const weekDays = useMemo(() => getWeekDays(weekOffset), [weekOffset]);
  const todayKey = useMemo(() => toDateKey(new Date()), []);

  const filteredEvents = useMemo(
    () => (filterKind === 'all' ? events : events.filter((e) => e.kind === filterKind)),
    [events, filterKind]
  );

  const upcomingEvents = useMemo(
    () =>
      filteredEvents
        .filter((e) => e.dateKey >= todayKey)
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
        .slice(0, 8),
    [filteredEvents, todayKey]
  );

  const weekRangeLabel = `${MONTH_DAY_FMT.format(weekDays[0])} – ${MONTH_DAY_FMT.format(weekDays[6])}`;

  const kindIcon = (kind: ScheduleEventKind) => {
    if (kind === 'assessment') return ClipboardCheck;
    if (kind === 'attendance') return CalendarCheck;
    return Megaphone;
  };

  return (
    <div className="d-grid gap-4">
      {error ? (
        <div className="alert alert-danger mb-0" role="alert">
          {error}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div className="d-flex align-items-center gap-2">
              <span className="sq sq--sm sq--indigo">
                <Calendar size={15} />
              </span>
              <div>
                <CardTitle className="mb-0">Weekly schedule</CardTitle>
                <CardDescription className="mb-0">{weekRangeLabel}</CardDescription>
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              <div className="d-flex gap-1">
                {(['all', 'assessment', 'attendance', 'announcement'] as const).map((kind) => (
                  <Button
                    key={kind}
                    type="button"
                    size="sm"
                    variant={filterKind === kind ? 'default' : 'secondary'}
                    onClick={() => setFilterKind(kind)}
                  >
                    {kind === 'all'
                      ? 'All'
                      : kind === 'assessment'
                        ? 'Quizzes'
                        : kind === 'attendance'
                          ? 'Attendance'
                          : 'Notices'}
                  </Button>
                ))}
              </div>

              <div className="d-flex align-items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  aria-label="Previous week"
                  onClick={() => setWeekOffset((w) => w - 1)}
                >
                  <ChevronLeft size={15} />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setWeekOffset(0)}
                  disabled={weekOffset === 0}
                >
                  Today
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  aria-label="Next week"
                  onClick={() => setWeekOffset((w) => w + 1)}
                >
                  <ChevronRight size={15} />
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>

        <div className="card-body pt-0">
          {loading ? (
            <p className="small text-muted mb-0">Loading weekly schedule…</p>
          ) : (
            <div className="row g-2">
              {weekDays.map((day) => {
                const key = toDateKey(day);
                const isToday = key === todayKey;
                const dayEvents = filteredEvents.filter((e) => e.dateKey === key);

                return (
                  <div key={key} className="col-12 col-md-6 col-xl">
                    <div
                      className={`rounded-3 border p-3 h-100 d-flex flex-column gap-2 ${
                        isToday ? 'border-primary bg-body-tertiary' : ''
                      }`}
                    >
                      <div className="d-flex align-items-center justify-content-between">
                        <span className="small fw-bold text-strong">{WEEKDAY_FMT.format(day)}</span>
                        <span className={`small tabular ${isToday ? 'text-primary fw-bold' : 'text-muted'}`}>
                          {MONTH_DAY_FMT.format(day)}
                        </span>
                      </div>

                      {dayEvents.length === 0 ? (
                        <p className="small text-muted mb-0 opacity-75">No scheduled items</p>
                      ) : (
                        <div className="d-grid gap-2">
                          {dayEvents.map((ev) => {
                            const Icon = kindIcon(ev.kind);
                            return (
                              <Link
                                key={ev.id}
                                href={ev.href}
                                className="rounded-2 border p-2 text-decoration-none d-block bg-body"
                              >
                                <div className="d-flex align-items-center justify-content-between gap-1 mb-1">
                                  <span className="d-inline-flex align-items-center gap-1 small fw-semibold text-strong text-truncate">
                                    <Icon size={12} className="text-primary flex-shrink-0" />
                                    <span className="text-truncate">{ev.title}</span>
                                  </span>
                                  <Badge
                                    variant={
                                      ev.tone === 'rose'
                                        ? 'danger'
                                        : ev.tone === 'amber'
                                          ? 'warning'
                                          : ev.tone === 'teal'
                                            ? 'success'
                                            : 'secondary'
                                    }
                                  >
                                    {ev.badge}
                                  </Badge>
                                </div>
                                <span className="d-block text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
                                  {ev.subtitle}
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="mb-0">Upcoming deadlines &amp; open sessions</CardTitle>
          <CardDescription>Next scheduled items from today forward.</CardDescription>
        </CardHeader>
        <div className="card-body pt-0">
          {upcomingEvents.length === 0 ? (
            <p className="small text-muted mb-0">No upcoming deadlines or open sessions scheduled.</p>
          ) : (
            <div className="d-grid gap-2">
              {upcomingEvents.map((ev) => {
                const Icon = kindIcon(ev.kind);
                return (
                  <Link
                    key={ev.id}
                    href={ev.href}
                    className="rounded-3 border p-3 d-flex align-items-center justify-content-between gap-3 text-decoration-none"
                  >
                    <div className="d-flex align-items-center gap-3 min-w-0">
                      <span className="sq sq--sm sq--indigo flex-shrink-0">
                        <Icon size={14} />
                      </span>
                      <div className="min-w-0">
                        <p className="fw-semibold text-strong mb-0 text-truncate">{ev.title}</p>
                        <p className="small text-muted mb-0 text-truncate">{ev.subtitle}</p>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2 flex-shrink-0">
                      <span className="small text-muted tabular">{ev.dateKey}</span>
                      <Badge variant="secondary">{ev.badge}</Badge>
                      <ArrowRight size={14} className="text-muted" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
