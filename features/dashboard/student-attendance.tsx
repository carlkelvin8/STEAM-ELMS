'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  CalendarCheck,
  CheckCircle2,
  Clock,
  KeyRound,
  Radio,
  RefreshCw,
  ShieldCheck,
  XCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ProgressRing } from '@/components/ui/progress-ring';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { computeAttendanceSummary } from '@/lib/attendance';
import {
  AttendanceSessionItem,
  checkInWithCode,
  fetchAttendanceData
} from '@/services/attendanceService';

type SessionFilter = 'all' | 'open' | 'recorded';

export function StudentAttendance() {
  const [sessions, setSessions] = useState<AttendanceSessionItem[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [filter, setFilter] = useState<SessionFilter>('all');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSessions(await fetchAttendanceData());
    } catch {
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCheckIn = async (codeToUse: string) => {
    if (!codeToUse.trim()) return;
    setSubmitting(true);
    setMessage(null);
    setError(null);
    try {
      const res = await checkInWithCode(codeToUse.trim());
      setJoinCode('');
      setMessage(`Checked in to "${res.session_title}" as ${res.status}!`);
      await load();
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to check in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    void handleCheckIn(joinCode);
  };

  const markedRecords = useMemo(
    () =>
      sessions
        .map((s) => s.my_record)
        .filter((r): r is NonNullable<typeof r> => Boolean(r)),
    [sessions]
  );

  const summary = useMemo(() => computeAttendanceSummary(markedRecords), [markedRecords]);
  const openCount = useMemo(
    () => sessions.filter((s) => s.status === 'open' && !s.my_record).length,
    [sessions]
  );

  const visibleSessions = useMemo(() => {
    if (filter === 'open') return sessions.filter((s) => s.status === 'open');
    if (filter === 'recorded') return sessions.filter((s) => Boolean(s.my_record));
    return sessions;
  }, [filter, sessions]);

  const standingTone =
    summary.rate >= 90 ? 'success' : summary.rate >= 75 ? 'warning' : 'primary';
  const standingLabel =
    summary.rate >= 90
      ? 'Excellent Standing'
      : summary.rate >= 75
        ? 'Good Standing'
        : 'Needs Attention';

  return (
    <div className="d-grid gap-4 mb-5">
      {message ? (
        <div className="alert alert-success d-flex align-items-center gap-2 mb-0">
          <CheckCircle2 size={17} /> {message}
        </div>
      ) : null}
      {error ? <div className="alert alert-danger mb-0">{error}</div> : null}

      <div className="row g-4">
        {/* QUICK CHECK-IN CARD */}
        <div className="col-lg-6">
          <Card className="h-100 border-0 shadow-sm">
            <CardHeader>
              <div className="d-flex align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span className="sq sq--sm sq--blue">
                    <KeyRound size={15} />
                  </span>
                  <div>
                    <CardTitle className="mb-0">Quick Check-In</CardTitle>
                    <CardDescription className="mb-0">
                      Enter the 6-character code shared by your instructor.
                    </CardDescription>
                  </div>
                </div>
                {openCount > 0 ? (
                  <Badge variant="success" className="d-inline-flex align-items-center gap-1">
                    <Radio size={11} /> {openCount} Open
                  </Badge>
                ) : null}
              </div>
            </CardHeader>

            <form onSubmit={handleFormSubmit} className="card-body pt-0 d-flex flex-column gap-3">
              <div className="d-flex flex-column flex-sm-row gap-2 align-items-stretch align-items-sm-center">
                <Input
                  value={joinCode}
                  maxLength={10}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                  placeholder="A7K9M2"
                  aria-label="Attendance join code"
                  style={{
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    fontWeight: 700,
                    letterSpacing: '0.16em',
                    fontSize: '1.05rem',
                    height: 44
                  }}
                />
                <Button
                  type="submit"
                  disabled={submitting || !joinCode.trim()}
                  className="flex-shrink-0 px-4"
                  style={{ height: 44, whiteSpace: 'nowrap' }}
                >
                  <CalendarCheck size={16} className="me-1" />
                  {submitting ? 'Checking in…' : 'Check in'}
                </Button>
              </div>
              <div className="small text-muted d-flex align-items-center gap-2">
                <ShieldCheck size={14} className="text-primary flex-shrink-0" />
                <span>Attendance is timestamped and synced directly to your course record.</span>
              </div>
            </form>
          </Card>
        </div>

        {/* ATTENDANCE SUMMARY CARD WITH RADIAL GAUGE */}
        <div className="col-lg-6">
          <Card className="h-100 border-0 shadow-sm">
            <CardHeader>
              <div className="d-flex align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span className="sq sq--sm sq--emerald">
                    <Award size={15} />
                  </span>
                  <div>
                    <CardTitle className="mb-0">Attendance Standing</CardTitle>
                    <CardDescription className="mb-0">
                      Your live attendance performance across enrolled courses.
                    </CardDescription>
                  </div>
                </div>
                <Badge variant={standingTone === 'success' ? 'success' : standingTone === 'warning' ? 'warning' : 'secondary'}>
                  {standingLabel}
                </Badge>
              </div>
            </CardHeader>

            <div className="card-body pt-0 d-flex flex-column flex-sm-row align-items-center gap-4">
              {/* Visual Radial Ring */}
              <div
                className="position-relative d-inline-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: 136, height: 136 }}
              >
                <ProgressRing
                  value={summary.rate}
                  size={136}
                  stroke={12}
                  tone={standingTone}
                  showLabel={false}
                />
                <div className="position-absolute text-center">
                  <div className="fw-bold text-strong tabular" style={{ fontSize: '1.65rem', lineHeight: 1.05 }}>
                    {summary.rate}%
                  </div>
                  <div className="text-muted text-uppercase mt-1" style={{ fontSize: '0.72rem', letterSpacing: '0.08em', fontWeight: 600 }}>
                    Rate
                  </div>
                </div>
              </div>

              {/* Proportion Bar + Color-Tinted Breakdown */}
              <div className="flex-grow-1 w-100 d-flex flex-column gap-3">
                {(() => {
                  const total = Math.max(summary.present + summary.late + summary.absent, 0);
                  const totalRecorded = summary.total;
                  const presentPct = total ? Math.round((summary.present / total) * 100) : 0;
                  const latePct = total ? Math.round((summary.late / total) * 100) : 0;
                  const absentPct = total ? Math.max(0, 100 - presentPct - latePct) : 0;

                  return (
                    <>
                      <div>
                        <div className="d-flex align-items-center justify-content-between small mb-1">
                          <span className="fw-semibold text-strong">
                            {totalRecorded} {totalRecorded === 1 ? 'session' : 'sessions'} recorded
                            {summary.excused > 0 ? ` (${summary.excused} excused)` : ''}
                          </span>
                          <span className="text-muted" style={{ fontSize: '0.74rem' }}>
                            Goal: 90%+
                          </span>
                        </div>
                        <div
                          className="d-flex overflow-hidden rounded-pill bg-body-tertiary border"
                          style={{ height: 9 }}
                        >
                          {total > 0 ? (
                            <>
                              {presentPct > 0 && (
                                <div
                                  style={{ width: `${presentPct}%`, background: '#10b981', transition: 'width 0.3s ease' }}
                                  title={`Present: ${summary.present} (${presentPct}%)`}
                                />
                              )}
                              {latePct > 0 && (
                                <div
                                  style={{ width: `${latePct}%`, background: '#f59e0b', transition: 'width 0.3s ease' }}
                                  title={`Late: ${summary.late} (${latePct}%)`}
                                />
                              )}
                              {absentPct > 0 && (
                                <div
                                  style={{ width: `${absentPct}%`, background: '#ef4444', transition: 'width 0.3s ease' }}
                                  title={`Absent: ${summary.absent} (${absentPct}%)`}
                                />
                              )}
                            </>
                          ) : null}
                        </div>
                      </div>

                      <div className="row g-2">
                        <div className="col-4">
                          <div
                            className="rounded-3 px-3 py-2 h-100"
                            style={{
                              background: 'rgba(16, 185, 129, 0.08)',
                              border: '1px solid rgba(16, 185, 129, 0.2)'
                            }}
                          >
                            <div className="d-flex align-items-center gap-1 fw-semibold" style={{ fontSize: '0.73rem', color: '#059669' }}>
                              <CheckCircle2 size={12} /> Present
                            </div>
                            <div className="d-flex align-items-baseline justify-content-between mt-1">
                              <span className="h5 fw-bold text-strong mb-0 tabular">{summary.present}</span>
                              <span className="text-muted tabular" style={{ fontSize: '0.7rem' }}>{presentPct}%</span>
                            </div>
                          </div>
                        </div>
                        <div className="col-4">
                          <div
                            className="rounded-3 px-3 py-2 h-100"
                            style={{
                              background: 'rgba(245, 158, 11, 0.09)',
                              border: '1px solid rgba(245, 158, 11, 0.22)'
                            }}
                          >
                            <div className="d-flex align-items-center gap-1 fw-semibold" style={{ fontSize: '0.73rem', color: '#d97706' }}>
                              <Clock size={12} /> Late
                            </div>
                            <div className="d-flex align-items-baseline justify-content-between mt-1">
                              <span className="h5 fw-bold text-strong mb-0 tabular">{summary.late}</span>
                              <span className="text-muted tabular" style={{ fontSize: '0.7rem' }}>{latePct}%</span>
                            </div>
                          </div>
                        </div>
                        <div className="col-4">
                          <div
                            className="rounded-3 px-3 py-2 h-100"
                            style={{
                              background: 'rgba(239, 68, 68, 0.08)',
                              border: '1px solid rgba(239, 68, 68, 0.2)'
                            }}
                          >
                            <div className="d-flex align-items-center gap-1 fw-semibold" style={{ fontSize: '0.73rem', color: '#dc2626' }}>
                              <XCircle size={12} /> Absent
                            </div>
                            <div className="d-flex align-items-baseline justify-content-between mt-1">
                              <span className="h5 fw-bold text-strong mb-0 tabular">{summary.absent}</span>
                              <span className="text-muted tabular" style={{ fontSize: '0.7rem' }}>{absentPct}%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* CLASS ATTENDANCE SESSIONS */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div>
              <CardTitle className="mb-0">Class Attendance Sessions</CardTitle>
              <CardDescription className="mb-0">
                Open sessions and your recorded attendance history.
              </CardDescription>
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div className="d-flex gap-1">
                {(
                  [
                    { id: 'all', label: `All (${sessions.length})` },
                    { id: 'open', label: `Open (${sessions.filter((s) => s.status === 'open').length})` },
                    { id: 'recorded', label: `Recorded (${markedRecords.length})` }
                  ] as const
                ).map((tab) => (
                  <Button
                    key={tab.id}
                    type="button"
                    size="sm"
                    variant={filter === tab.id ? 'default' : 'secondary'}
                    onClick={() => setFilter(tab.id)}
                  >
                    {tab.label}
                  </Button>
                ))}
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => void load()}
                aria-label="Refresh sessions"
              >
                <RefreshCw size={14} />
              </Button>
            </div>
          </div>
        </CardHeader>

        <div className="card-body pt-0">
          {loading ? (
            <div className="py-5 text-center small text-muted">Loading attendance sessions…</div>
          ) : visibleSessions.length === 0 ? (
            <div className="rounded-4 border border-dashed py-5 px-3 text-center d-flex flex-column align-items-center gap-2">
              <span className="sq sq--md sq--blue mb-1">
                <CalendarCheck size={20} />
              </span>
              <div className="fw-semibold text-strong">No attendance sessions here yet</div>
              <p className="small text-muted mb-0" style={{ maxWidth: 420 }}>
                When your instructor opens a live attendance session for your enrolled courses, it will appear right here—or enter their 6-character code above to check in instantly.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Session</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-end">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleSessions.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="tabular text-muted small">{s.session_date}</TableCell>
                      <TableCell className="small">{s.course_title}</TableCell>
                      <TableCell className="fw-semibold">{s.title}</TableCell>
                      <TableCell>
                        {s.my_record ? (
                          <Badge
                            variant={
                              s.my_record.status === 'present'
                                ? 'success'
                                : s.my_record.status === 'late'
                                  ? 'warning'
                                  : 'danger'
                            }
                            className="text-capitalize"
                          >
                            {s.my_record.status}
                          </Badge>
                        ) : s.status === 'open' ? (
                          <Badge variant="default">Open — Not Checked In</Badge>
                        ) : (
                          <Badge variant="secondary">Missed / Closed</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-end">
                        {s.my_record ? (
                          <span className="small text-success fw-semibold d-inline-flex align-items-center gap-1">
                            <CheckCircle2 size={14} /> Recorded
                          </span>
                        ) : s.status === 'open' ? (
                          <Button
                            size="sm"
                            disabled={submitting}
                            onClick={() => void handleCheckIn(s.join_code)}
                            style={{ whiteSpace: 'nowrap' }}
                          >
                            Check in now
                          </Button>
                        ) : (
                          <span className="small text-muted">Closed</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
