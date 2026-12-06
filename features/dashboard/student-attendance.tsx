'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarCheck, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { computeAttendanceSummary } from '@/lib/attendance';
import {
  AttendanceSessionItem,
  checkInWithCode,
  fetchAttendanceData
} from '@/services/attendanceService';

export function StudentAttendance() {
  const [sessions, setSessions] = useState<AttendanceSessionItem[]>([]);
  const [joinCode, setJoinCode] = useState('');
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
    load();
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
    handleCheckIn(joinCode);
  };

  const markedRecords = sessions
    .map((s) => s.my_record)
    .filter((r): r is NonNullable<typeof r> => Boolean(r));
  const summary = computeAttendanceSummary(markedRecords);

  return (
    <div className="d-grid gap-4 mb-5">
      {message ? <div className="alert alert-success mb-0">{message}</div> : null}
      {error ? <div className="alert alert-danger mb-0">{error}</div> : null}

      <div className="row g-4">
        <div className="col-lg-6">
          <Card className="h-100">
            <CardHeader>
              <div className="d-flex align-items-center gap-2">
                <CalendarCheck size={18} className="text-primary" />
                <CardTitle className="mb-0">Quick check-in</CardTitle>
              </div>
              <CardDescription>
                Enter the 6-character attendance code shared by your instructor.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleFormSubmit} className="card-body pt-0 d-flex gap-2 align-items-center">
              <Input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. A7K9M2)"
                aria-label="Attendance join code"
              />
              <Button type="submit" disabled={submitting || !joinCode.trim()}>
                {submitting ? 'Checking in…' : 'Check in'}
              </Button>
            </form>
          </Card>
        </div>

        <div className="col-lg-6">
          <Card className="h-100">
            <CardHeader>
              <CardTitle>Attendance summary</CardTitle>
              <CardDescription>Your live attendance standing across enrolled courses.</CardDescription>
            </CardHeader>
            <div className="card-body pt-0 row g-2">
              <div className="col-4">
                <div className="rounded-3 border p-2 text-center">
                  <p className="small text-muted mb-0">Rate</p>
                  <p className="h5 fw-bold mb-0">{summary.rate}%</p>
                </div>
              </div>
              <div className="col-4">
                <div className="rounded-3 border p-2 text-center">
                  <p className="small text-muted mb-0">Present / Late</p>
                  <p className="h5 fw-bold mb-0">{summary.present + summary.late}</p>
                </div>
              </div>
              <div className="col-4">
                <div className="rounded-3 border p-2 text-center">
                  <p className="small text-muted mb-0">Absent</p>
                  <p className="h5 fw-bold mb-0">{summary.absent}</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Class attendance sessions</CardTitle>
          <CardDescription>Open sessions and your recorded attendance history.</CardDescription>
        </CardHeader>
        <div className="table-responsive px-3 pb-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Session</TableHead>
                <TableHead>Your status</TableHead>
                <TableHead className="text-end">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center small text-muted">
                    Loading attendance sessions…
                  </TableCell>
                </TableRow>
              ) : sessions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center small text-muted">
                    No attendance sessions available for your enrolled courses yet.
                  </TableCell>
                </TableRow>
              ) : (
                sessions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>{s.session_date}</TableCell>
                    <TableCell>{s.course_title}</TableCell>
                    <TableCell className="fw-semibold">{s.title}</TableCell>
                    <TableCell>
                      {s.my_record ? (
                        <Badge
                          variant={
                            s.my_record.status === 'present'
                              ? 'success'
                              : s.my_record.status === 'late'
                                ? 'warning'
                                : 'secondary'
                          }
                        >
                          {s.my_record.status}
                        </Badge>
                      ) : (
                        <Badge variant="secondary">not checked in</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-end">
                      {s.my_record ? (
                        <span className="small text-success d-inline-flex align-items-center gap-1">
                          <CheckCircle2 size={14} /> Recorded
                        </span>
                      ) : s.status === 'open' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={submitting}
                          onClick={() => handleCheckIn(s.join_code)}
                        >
                          Check in now
                        </Button>
                      ) : (
                        <span className="small text-muted">Closed</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
