'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Bell,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  List,
  Megaphone,
  Plus,
  Trash2
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  getMonthGridDays,
  getWeekDays,
  normalizeDateKey,
  type ScheduleEvent,
  type ScheduleEventKind,
  toDateKey
} from '@/lib/schedule';
import { fetchAnnouncements } from '@/services/announcementService';
import { fetchAttendanceData } from '@/services/attendanceService';
import '@/features/dashboard/schedule-calendar.css';

const REMINDERS_KEY = 'steam-ccw-calendar-reminders-v1';
const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_YEAR_FMT = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const FULL_DATE_FMT = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric'
});
const WEEKDAY_FMT = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const MONTH_DAY_FMT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

interface PersonalReminder {
  id: string;
  title: string;
  dateKey: string;
  time: string;
  note: string;
}

type CalendarViewMode = 'month' | 'week' | 'agenda';

export function ScheduleCalendar({ role }: { role: 'student' | 'instructor' | 'administrator' }) {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [cursorYear, setCursorYear] = useState(today.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(today.getMonth());
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [filterKind, setFilterKind] = useState<'all' | ScheduleEventKind>('all');

  const [lmsEvents, setLmsEvents] = useState<ScheduleEvent[]>([]);
  const [reminders, setReminders] = useState<PersonalReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add personal reminder form state
  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('15:30');
  const [remNote, setRemNote] = useState('');

  const isStaff = role === 'instructor' || role === 'administrator';

  useEffect(() => {
    try {
      const raw = localStorage.getItem(REMINDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersonalReminder[];
        if (Array.isArray(parsed)) setReminders(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const persistReminders = (next: PersonalReminder[]) => {
    setReminders(next);
    try {
      localStorage.setItem(REMINDERS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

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

      setLmsEvents(nextEvents);
    } catch {
      setError('Unable to load schedule items right now.');
    } finally {
      setLoading(false);
    }
  }, [isStaff]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  const allEvents = useMemo<ScheduleEvent[]>(() => {
    const reminderEvents: ScheduleEvent[] = reminders.map((r) => ({
      id: r.id,
      kind: 'reminder',
      title: r.title,
      subtitle: r.note || (r.time ? `Personal reminder · ${r.time}` : 'Personal reminder'),
      dateKey: r.dateKey,
      badge: r.time || 'Note',
      tone: 'cyan',
      time: r.time
    }));
    return [...lmsEvents, ...reminderEvents];
  }, [lmsEvents, reminders]);

  const filteredEvents = useMemo(
    () => (filterKind === 'all' ? allEvents : allEvents.filter((e) => e.kind === filterKind)),
    [allEvents, filterKind]
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>();
    for (const ev of filteredEvents) {
      const list = map.get(ev.dateKey) ?? [];
      list.push(ev);
      map.set(ev.dateKey, list);
    }
    return map;
  }, [filteredEvents]);

  const monthDays = useMemo(() => getMonthGridDays(cursorYear, cursorMonth), [cursorYear, cursorMonth]);
  const weekDays = useMemo(() => getWeekDays(weekOffset), [weekOffset]);

  const selectedDayEvents = useMemo(
    () => eventsByDate.get(selectedDateKey) ?? [],
    [eventsByDate, selectedDateKey]
  );

  const upcomingEvents = useMemo(
    () =>
      filteredEvents
        .filter((e) => e.dateKey >= todayKey)
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
        .slice(0, 12),
    [filteredEvents, todayKey]
  );

  const selectedDateObj = useMemo(() => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }, [selectedDateKey]);

  const handlePrev = () => {
    if (viewMode === 'week') {
      setWeekOffset((w) => w - 1);
      return;
    }
    if (cursorMonth === 0) {
      setCursorMonth(11);
      setCursorYear((y) => y - 1);
    } else {
      setCursorMonth((m) => m - 1);
    }
  };

  const handleNext = () => {
    if (viewMode === 'week') {
      setWeekOffset((w) => w + 1);
      return;
    }
    if (cursorMonth === 11) {
      setCursorMonth(0);
      setCursorYear((y) => y + 1);
    } else {
      setCursorMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    const now = new Date();
    setCursorYear(now.getFullYear());
    setCursorMonth(now.getMonth());
    setWeekOffset(0);
    setSelectedDateKey(toDateKey(now));
  };

  const handleAddReminder = (e: FormEvent) => {
    e.preventDefault();
    const title = remTitle.trim();
    if (!title) return;
    const item: PersonalReminder = {
      id: `rem-${Date.now().toString(36)}`,
      title: title.slice(0, 80),
      dateKey: selectedDateKey,
      time: remTime,
      note: remNote.trim().slice(0, 160)
    };
    persistReminders([...reminders, item]);
    setRemTitle('');
    setRemNote('');
  };

  const handleDeleteReminder = (id: string) => {
    persistReminders(reminders.filter((r) => r.id !== id));
  };

  const kindIcon = (kind: ScheduleEventKind) => {
    if (kind === 'assessment') return ClipboardCheck;
    if (kind === 'attendance') return CalendarCheck;
    if (kind === 'reminder') return Bell;
    return Megaphone;
  };

  const headerTitle =
    viewMode === 'week'
      ? `${MONTH_DAY_FMT.format(weekDays[0])} – ${MONTH_DAY_FMT.format(weekDays[6])}`
      : MONTH_YEAR_FMT.format(new Date(cursorYear, cursorMonth, 1));

  return (
    <div className="d-grid gap-4">
      {error ? (
        <div className="alert alert-danger mb-0" role="alert">
          {error}
        </div>
      ) : null}

      <div className="sf-cal">
        {/* MAIN REAL CALENDAR CARD */}
        <Card className="overflow-hidden">
          <CardHeader className="border-bottom">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex align-items-center gap-3">
                <div className="d-flex align-items-center gap-1">
                  <Button type="button" size="sm" variant="secondary" onClick={handlePrev} aria-label="Previous">
                    <ChevronLeft size={15} />
                  </Button>
                  <Button type="button" size="sm" variant="secondary" onClick={handleToday}>
                    Today
                  </Button>
                  <Button type="button" size="sm" variant="secondary" onClick={handleNext} aria-label="Next">
                    <ChevronRight size={15} />
                  </Button>
                </div>
                <h2 className="h5 fw-bold mb-0">{headerTitle}</h2>
              </div>

              {/* View Switcher: Month / Week / Agenda */}
              <div className="d-flex flex-wrap align-items-center gap-2">
                <div className="btn-group btn-group-sm" role="group" aria-label="Calendar view">
                  <button
                    type="button"
                    className={`btn ${viewMode === 'month' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setViewMode('month')}
                  >
                    <Calendar size={13} className="me-1" /> Month
                  </button>
                  <button
                    type="button"
                    className={`btn ${viewMode === 'week' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setViewMode('week')}
                  >
                    Week
                  </button>
                  <button
                    type="button"
                    className={`btn ${viewMode === 'agenda' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setViewMode('agenda')}
                  >
                    <List size={13} className="me-1" /> Agenda
                  </button>
                </div>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="d-flex flex-wrap align-items-center gap-1 mt-3">
              {(['all', 'assessment', 'attendance', 'announcement', 'reminder'] as const).map((kind) => (
                <Button
                  key={kind}
                  type="button"
                  size="sm"
                  variant={filterKind === kind ? 'default' : 'secondary'}
                  onClick={() => setFilterKind(kind)}
                >
                  {kind === 'all'
                    ? `All (${allEvents.length})`
                    : kind === 'assessment'
                      ? 'Quizzes'
                      : kind === 'attendance'
                        ? 'Attendance'
                        : kind === 'announcement'
                          ? 'Notices'
                          : 'My Reminders'}
                </Button>
              ))}
            </div>
          </CardHeader>

          {loading ? (
            <div className="card-body py-5 text-center text-muted small">Loading calendar…</div>
          ) : viewMode === 'month' ? (
            <div>
              <div className="sf-cal__weekdays">
                {WEEKDAY_HEADERS.map((wd) => (
                  <div key={wd} className="sf-cal__weekday">
                    {wd}
                  </div>
                ))}
              </div>
              <div className="sf-cal__month-grid">
                {monthDays.map((day) => {
                  const key = toDateKey(day);
                  const isCurrentMonth = day.getMonth() === cursorMonth;
                  const isToday = key === todayKey;
                  const isSelected = key === selectedDateKey;
                  const dayItems = eventsByDate.get(key) ?? [];

                  return (
                    <button
                      key={key}
                      type="button"
                      className={`sf-cal__cell ${!isCurrentMonth ? 'is-outside' : ''} ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => setSelectedDateKey(key)}
                    >
                      <span className={`sf-cal__day-num ${isToday ? 'is-today' : ''}`}>
                        {day.getDate()}
                      </span>
                      {dayItems.slice(0, 3).map((ev) => (
                        <span key={ev.id} className={`sf-cal__pill sf-cal__pill--${ev.tone}`}>
                          {ev.time ? `${ev.time} ` : ''}
                          {ev.title}
                        </span>
                      ))}
                      {dayItems.length > 3 && (
                        <span className="sf-cal__more">+{dayItems.length - 3} more</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : viewMode === 'week' ? (
            <div className="card-body">
              <div className="row g-2">
                {weekDays.map((day) => {
                  const key = toDateKey(day);
                  const isToday = key === todayKey;
                  const isSelected = key === selectedDateKey;
                  const dayItems = eventsByDate.get(key) ?? [];

                  return (
                    <div key={key} className="col-12 col-md-6 col-xl">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedDateKey(key)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setSelectedDateKey(key);
                        }}
                        className={`rounded-3 border p-3 h-100 d-flex flex-column gap-2 ${
                          isSelected ? 'border-primary bg-body-tertiary' : ''
                        }`}
                      >
                        <div className="d-flex align-items-center justify-content-between">
                          <span className="small fw-bold text-strong">{WEEKDAY_FMT.format(day)}</span>
                          <span className={`sf-cal__day-num ${isToday ? 'is-today' : ''}`}>
                            {day.getDate()}
                          </span>
                        </div>
                        {dayItems.length === 0 ? (
                          <span className="small text-muted opacity-75">No events</span>
                        ) : (
                          dayItems.map((ev) => (
                            <span key={ev.id} className={`sf-cal__pill sf-cal__pill--${ev.tone}`}>
                              {ev.title}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="card-body d-grid gap-2">
              {upcomingEvents.length === 0 ? (
                <p className="small text-muted mb-0 py-3 text-center">
                  No upcoming quizzes, sessions, or reminders. Click any date on the calendar to add a study reminder!
                </p>
              ) : (
                upcomingEvents.map((ev) => {
                  const Icon = kindIcon(ev.kind);
                  return (
                    <div
                      key={ev.id}
                      className="rounded-3 border p-3 d-flex align-items-center justify-content-between gap-3"
                    >
                      <div className="d-flex align-items-center gap-3 min-w-0">
                        <span className="sq sq--sm sq--indigo flex-shrink-0">
                          <Icon size={14} />
                        </span>
                        <div className="min-w-0">
                          <div className="fw-semibold text-strong text-truncate">{ev.title}</div>
                          <div className="small text-muted text-truncate">{ev.subtitle}</div>
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-2 flex-shrink-0">
                        <span className="small text-muted tabular">{ev.dateKey}</span>
                        <Badge variant="secondary">{ev.badge}</Badge>
                        {ev.href ? (
                          <Link href={ev.href} className="btn btn-sm btn-outline-secondary">
                            <ArrowRight size={13} />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </Card>

        {/* RIGHT SIDEBAR: SELECTED DAY INSPECTOR + ADD PERSONAL REMINDER */}
        <div className="d-flex flex-column gap-3">
          <Card>
            <CardHeader>
              <div className="d-flex align-items-center justify-content-between">
                <CardTitle className="h6 mb-0">
                  {selectedDateKey === todayKey ? 'Today' : WEEKDAY_FMT.format(selectedDateObj)}
                </CardTitle>
                <Badge variant="default">{selectedDayEvents.length} item(s)</Badge>
              </div>
              <CardDescription>{FULL_DATE_FMT.format(selectedDateObj)}</CardDescription>
            </CardHeader>

            <div className="card-body pt-0 d-grid gap-2">
              {selectedDayEvents.length === 0 ? (
                <div className="rounded-3 border border-dashed p-3 text-center small text-muted">
                  Nothing scheduled on this date yet. Add a study goal or VR project milestone below!
                </div>
              ) : (
                selectedDayEvents.map((ev) => {
                  const Icon = kindIcon(ev.kind);
                  return (
                    <div
                      key={ev.id}
                      className="rounded-3 border p-2 px-3 d-flex align-items-start justify-content-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="d-flex align-items-center gap-1 fw-semibold small text-strong">
                          <Icon size={13} className="text-primary flex-shrink-0" />
                          <span className="text-truncate">{ev.title}</span>
                        </div>
                        <div className="text-muted text-truncate" style={{ fontSize: '0.73rem' }}>
                          {ev.subtitle}
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        {ev.kind === 'reminder' ? (
                          <button
                            type="button"
                            className="btn btn-link btn-sm text-danger p-1"
                            onClick={() => handleDeleteReminder(ev.id)}
                            aria-label="Delete reminder"
                          >
                            <Trash2 size={13} />
                          </button>
                        ) : ev.href ? (
                          <Link href={ev.href} className="btn btn-sm btn-outline-secondary py-0 px-2">
                            Open
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="h6 mb-0 d-flex align-items-center gap-2">
                <Plus size={15} className="text-primary" /> Add Study Reminder
              </CardTitle>
              <CardDescription>
                Save a personal reminder on <strong>{selectedDateKey}</strong>.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleAddReminder} className="card-body pt-0 d-grid gap-2">
              <Input
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="e.g. Finish VR School Campus Library"
                required
              />
              <div className="d-flex align-items-center gap-2">
                <Clock size={14} className="text-muted flex-shrink-0" />
                <Input
                  type="time"
                  value={remTime}
                  onChange={(e) => setRemTime(e.target.value)}
                />
              </div>
              <Input
                value={remNote}
                onChange={(e) => setRemNote(e.target.value)}
                placeholder="Optional note..."
              />
              <Button type="submit" size="sm" className="mt-1">
                <Plus size={14} className="me-1" /> Add to Calendar
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
