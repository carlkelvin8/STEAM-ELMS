'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarCheck, Download, Lock, LockOpen, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Course } from '@/database/schema';
import type { AttendanceStatus } from '@/lib/attendance';
import {
  AttendanceSessionItem,
  createAttendanceSession,
  deleteAttendanceSession,
  fetchAttendanceData,
  markStudentAttendance,
  toggleAttendanceSession
} from '@/services/attendanceService';
import { fetchCourses } from '@/services/lmsService';
import { downloadCsv } from '@/utils/csvExport';

const statusOptions: AttendanceStatus[] = ['present', 'late', 'absent', 'excused'];

const statusBadgeVariant: Record<AttendanceStatus, 'success' | 'warning' | 'secondary'> = {
  present: 'success',
  late: 'warning',
  absent: 'secondary',
  excused: 'secondary'
};

export function InstructorAttendance({ userId }: { userId: string }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<AttendanceSessionItem[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [courseList, sessionList] = await Promise.all([
        fetchCourses(userId),
        fetchAttendanceData()
      ]);
      setCourses(courseList);
      if (courseList.length > 0) {
        setCourseId((prev) => prev || courseList[0].id);
      }
      setSessions(sessionList);
      if (sessionList.length > 0) {
        setSelectedSessionId((prev) =>
          prev && sessionList.some((s) => s.id === prev) ? prev : sessionList[0].id
        );
      }
    } catch {
      setSessions([]);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const activeSession = sessions.find((s) => s.id === selectedSessionId) ?? null;

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!courseId || !title.trim()) return;
    setSaving(true);
    setMessage(null);
    try {
      const created = await createAttendanceSession({
        course_id: courseId,
        title: title.trim(),
        session_date: sessionDate
      });
      setTitle('');
      setMessage(`Session "${created.title}" created. Join code: ${created.join_code}`);
      await load();
      setSelectedSessionId(created.id);
    } catch (err) {
      setMessage((err as Error)?.message ?? 'Unable to create session.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (session: AttendanceSessionItem) => {
    try {
      const next = session.status === 'open' ? 'closed' : 'open';
      await toggleAttendanceSession(session.id, next);
      await load();
    } catch (err) {
      setMessage((err as Error)?.message ?? 'Unable to update session status.');
    }
  };

  const handleDelete = async (session: AttendanceSessionItem) => {
    try {
      await deleteAttendanceSession(session.id);
      setMessage(`Session "${session.title}" deleted.`);
      await load();
    } catch (err) {
      setMessage((err as Error)?.message ?? 'Unable to delete session.');
    }
  };

  const handleMark = async (sessionId: string, studentUserId: string, status: AttendanceStatus) => {
    try {
      await markStudentAttendance({
        session_id: sessionId,
        user_id: studentUserId,
        status
      });
      await load();
    } catch (err) {
      setMessage((err as Error)?.message ?? 'Unable to update attendance status.');
    }
  };

  return (
    <div className="d-grid gap-4 mb-5">
      {message ? (
        <div className="alert alert-info d-flex align-items-center justify-content-between mb-0">
          <span>{message}</span>
          <Button variant="ghost" size="sm" onClick={() => setMessage(null)}>
            Dismiss
          </Button>
        </div>
      ) : null}

      <div className="row g-4">
        <div className="col-lg-5">
          <Card className="h-100">
            <CardHeader>
              <div className="d-flex align-items-center gap-2">
                <CalendarCheck size={18} className="text-primary" />
                <CardTitle className="mb-0">New attendance session</CardTitle>
              </div>
              <CardDescription>
                Open a roll-call session and share the generated check-in code with students.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleCreate} className="card-body pt-0 d-grid gap-3">
              <label className="small text-muted">
                Course
                <Select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                  {courses.length === 0 ? (
                    <option value="">No courses available</option>
                  ) : (
                    courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))
                  )}
                </Select>
              </label>
              <label className="small text-muted">
                Session title
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Week 2 — Prototyping Lab"
                  required
                />
              </label>
              <label className="small text-muted">
                Date
                <Input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  required
                />
              </label>
              <div className="d-flex justify-content-end">
                <Button type="submit" disabled={saving || !courseId || !title.trim()}>
                  {saving ? 'Opening…' : 'Open session'}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="col-lg-7">
          <Card className="h-100">
            <CardHeader className="d-flex flex-row flex-wrap align-items-center justify-content-between gap-2">
              <div>
                <CardTitle>Attendance sessions</CardTitle>
                <CardDescription>Select a session to mark student attendance or close check-in.</CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={sessions.every((s) => s.records.length === 0)}
                onClick={() => {
                  const allRows = sessions.flatMap((s) =>
                    s.records.map((r) => ({
                      sessionTitle: s.title,
                      courseTitle: s.course_title,
                      sessionDate: s.session_date,
                      joinCode: s.join_code,
                      studentName: r.student_name,
                      studentEmail: r.student_email,
                      status: r.status,
                      checkedInAt: r.checked_in_at
                    }))
                  );
                  downloadCsv(`attendance-all-${new Date().toISOString().slice(0, 10)}.csv`, allRows, [
                    { header: 'Course', accessor: (r) => r.courseTitle },
                    { header: 'Session', accessor: (r) => r.sessionTitle },
                    { header: 'Date', accessor: (r) => r.sessionDate },
                    { header: 'Join Code', accessor: (r) => r.joinCode },
                    { header: 'Student', accessor: (r) => r.studentName },
                    { header: 'Email', accessor: (r) => r.studentEmail },
                    { header: 'Status', accessor: (r) => r.status },
                    { header: 'Checked In At', accessor: (r) => r.checkedInAt }
                  ]);
                }}
              >
                <Download size={14} className="me-1" /> Export All CSV
              </Button>
            </CardHeader>
            <div className="card-body pt-0 d-grid gap-2">
              {sessions.length === 0 ? (
                <p className="small text-muted mb-0">No attendance sessions created yet.</p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s.id}
                    className={`rounded-3 border p-3 d-flex flex-wrap align-items-center justify-content-between gap-2 ${
                      s.id === selectedSessionId ? 'border-primary' : ''
                    }`}
                  >
                    <button
                      type="button"
                      className="btn btn-link p-0 text-start text-decoration-none"
                      onClick={() => setSelectedSessionId(s.id)}
                    >
                      <span className="fw-semibold d-block">{s.title}</span>
                      <span className="small text-muted">
                        {s.course_title} · {s.session_date} · {s.records.length} marked
                      </span>
                    </button>
                    <div className="d-flex align-items-center gap-2">
                      <Badge variant="secondary">Code: {s.join_code}</Badge>
                      <Badge variant={s.status === 'open' ? 'success' : 'secondary'}>
                        {s.status}
                      </Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={s.status === 'open' ? 'Close session' : 'Open session'}
                        onClick={() => handleToggle(s)}
                      >
                        {s.status === 'open' ? <Lock size={14} /> : <LockOpen size={14} />}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${s.title}`}
                        onClick={() => handleDelete(s)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      {activeSession ? (
        <Card>
          <CardHeader className="d-flex flex-row align-items-center justify-content-between gap-2">
            <div>
              <CardTitle>Roll call — {activeSession.title}</CardTitle>
              <CardDescription>
                Share code <strong>{activeSession.join_code}</strong> or mark enrolled students directly.
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="secondary"
              disabled={activeSession.records.length === 0}
              onClick={() =>
                downloadCsv(`attendance-${activeSession.session_date}.csv`, activeSession.records, [
                  { header: 'Student', accessor: (r) => r.student_name },
                  { header: 'Email', accessor: (r) => r.student_email },
                  { header: 'Status', accessor: (r) => r.status },
                  { header: 'Checked in at', accessor: (r) => r.checked_in_at }
                ])
              }
            >
              <Download size={14} className="me-1" /> Export CSV
            </Button>
          </CardHeader>
          <div className="table-responsive px-3 pb-3">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Current status</TableHead>
                  <TableHead className="text-end">Mark attendance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeSession.enrolled_students.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center small text-muted">
                      No students enrolled in {activeSession.course_title} yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  activeSession.enrolled_students.map((student) => {
                    const rec = activeSession.records.find((r) => r.user_id === student.user_id);
                    return (
                      <TableRow key={student.user_id}>
                        <TableCell className="fw-semibold">{student.name}</TableCell>
                        <TableCell>{student.email}</TableCell>
                        <TableCell>
                          {rec ? (
                            <Badge variant={statusBadgeVariant[rec.status]}>{rec.status}</Badge>
                          ) : (
                            <Badge variant="secondary">unmarked</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-end">
                          <div className="d-inline-flex flex-wrap gap-1">
                            {statusOptions.map((st) => (
                              <Button
                                key={st}
                                type="button"
                                size="sm"
                                variant={rec?.status === st ? 'default' : 'ghost'}
                                onClick={() => handleMark(activeSession.id, student.user_id, st)}
                              >
                                {st}
                              </Button>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
