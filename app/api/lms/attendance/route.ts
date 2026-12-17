import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { assertCourseOwner, parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { generateAttendanceCode, type AttendanceStatus } from '@/lib/attendance';
import { logActivity } from '@/lib/activityLogger';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const courseId = url.searchParams.get('course_id');
  const db = getSqliteDb();

  const sessions = (
    courseId
      ? db
          .prepare(
            `SELECT s.id, s.course_id, c.title AS course_title, s.created_by, s.title, s.session_date, s.join_code, s.status, s.created_at
             FROM attendance_sessions s
             JOIN courses c ON c.id = s.course_id
             WHERE s.course_id = ?
             ORDER BY s.session_date DESC, s.created_at DESC`
          )
          .all(courseId)
      : db
          .prepare(
            `SELECT s.id, s.course_id, c.title AS course_title, s.created_by, s.title, s.session_date, s.join_code, s.status, s.created_at
             FROM attendance_sessions s
             JOIN courses c ON c.id = s.course_id
             ORDER BY s.session_date DESC, s.created_at DESC`
          )
          .all()
  ) as Array<{
    id: string;
    course_id: string;
    course_title: string;
    created_by: string;
    title: string;
    session_date: string;
    join_code: string;
    status: 'open' | 'closed';
    created_at: string;
  }>;

  const records = db
    .prepare(
      `SELECT
         r.id,
         r.session_id,
         r.user_id,
         r.status,
         r.notes,
         r.checked_in_at,
         u.email AS student_email,
         p.display_name,
         p.first_name,
         p.last_name
       FROM attendance_records r
       JOIN app_users u ON u.id = r.user_id
       LEFT JOIN profiles p ON p.user_id = r.user_id
       ORDER BY r.checked_in_at DESC`
    )
    .all() as Array<{
    id: string;
    session_id: string;
    user_id: string;
    status: AttendanceStatus;
    notes: string | null;
    checked_in_at: string;
    student_email: string;
    display_name: string | null;
    first_name: string | null;
    last_name: string | null;
  }>;

  const enrollments = db
    .prepare(
      `SELECT
         e.course_id,
         e.user_id,
         u.email,
         p.display_name,
         p.first_name,
         p.last_name
       FROM enrollments e
       JOIN app_users u ON u.id = e.user_id
       LEFT JOIN profiles p ON p.user_id = e.user_id
       WHERE e.status != 'dropped'`
    )
    .all() as Array<{
    course_id: string;
    user_id: string;
    email: string;
    display_name: string | null;
    first_name: string | null;
    last_name: string | null;
  }>;

  const isStaff = auth.role === 'instructor' || auth.role === 'administrator';
  const myCourseIds = new Set(
    enrollments.filter((e) => e.user_id === auth.user.id).map((e) => e.course_id)
  );
  const ownedCourseIds =
    auth.role === 'instructor'
      ? new Set(
          (
            db.prepare('SELECT id FROM courses WHERE created_by = ?').all(auth.user.id) as Array<{
              id: string;
            }>
          ).map((c) => c.id)
        )
      : null;

  const filteredSessions =
    auth.role === 'administrator'
      ? sessions
      : auth.role === 'instructor'
        ? sessions.filter((s) => s.created_by === auth.user.id || ownedCourseIds?.has(s.course_id))
        : sessions.filter((s) => myCourseIds.has(s.course_id));

  const payload = filteredSessions.map((session) => {
    const sessionRecords = records
      .filter((r) => r.session_id === session.id)
      .map((r) => ({
        id: r.id,
        session_id: r.session_id,
        user_id: r.user_id,
        student_name:
          r.display_name || `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim() || r.student_email,
        student_email: r.student_email,
        status: r.status,
        notes: r.notes,
        checked_in_at: r.checked_in_at
      }));

    const enrolledStudents = enrollments
      .filter((e) => e.course_id === session.course_id)
      .map((e) => ({
        user_id: e.user_id,
        name: e.display_name || `${e.first_name ?? ''} ${e.last_name ?? ''}`.trim() || e.email,
        email: e.email
      }));

    const myRecord = sessionRecords.find((r) => r.user_id === auth.user.id) ?? null;

    return {
      ...session,
      join_code: isStaff ? session.join_code : session.status === 'open' ? session.join_code : 'CLOSED',
      records: isStaff ? sessionRecords : myRecord ? [myRecord] : [],
      enrolled_students: isStaff ? enrolledStudents : [],
      my_record: myRecord
    };
  });

  return NextResponse.json(payload);
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    course_id?: string;
    title?: string;
    session_date?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const courseId = parsed.data.course_id?.trim();
  const title = parsed.data.title?.trim();
  const sessionDate = parsed.data.session_date?.trim() || new Date().toISOString().slice(0, 10);

  if (!courseId || !title) {
    return NextResponse.json({ message: 'course_id and title are required.' }, { status: 400 });
  }

  try {
    const ownerError = assertCourseOwner(courseId, auth.role, auth.user.id);
    if (ownerError) return ownerError;

    const db = getSqliteDb();
    const id = crypto.randomUUID();
    const joinCode = generateAttendanceCode();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO attendance_sessions (id, course_id, created_by, title, session_date, join_code, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`
    ).run(id, courseId, auth.user.id, title, sessionDate, joinCode, now);

    logActivity({
      userId: auth.user.id,
      actorEmail: auth.user.email ?? '',
      action: 'attendance_session_created',
      entityType: 'attendance_session',
      entityId: id,
      detail: `Created attendance session "${title}" (${joinCode})`
    });

    const course = db.prepare('SELECT title FROM courses WHERE id = ?').get(courseId) as
      | { title: string }
      | undefined;

    return NextResponse.json(
      {
        id,
        course_id: courseId,
        course_title: course?.title ?? 'Course',
        created_by: auth.user.id,
        title,
        session_date: sessionDate,
        join_code: joinCode,
        status: 'open',
        created_at: now,
        records: [],
        enrolled_students: []
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ message: 'Unable to create attendance session.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    id?: string;
    status?: 'open' | 'closed' | AttendanceStatus;
    session_id?: string;
    user_id?: string;
    notes?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const db = getSqliteDb();

  if (parsed.data.session_id && parsed.data.user_id && parsed.data.status) {
    const allowed: AttendanceStatus[] = ['present', 'late', 'absent', 'excused'];
    const markStatus = parsed.data.status as AttendanceStatus;
    if (!allowed.includes(markStatus)) {
      return NextResponse.json({ message: 'Invalid attendance status.' }, { status: 400 });
    }

    const sessionRow = db
      .prepare('SELECT id, created_by FROM attendance_sessions WHERE id = ?')
      .get(parsed.data.session_id) as { id: string; created_by: string } | undefined;
    if (!sessionRow) {
      return NextResponse.json({ message: 'Attendance session not found.' }, { status: 404 });
    }
    if (auth.role !== 'administrator' && sessionRow.created_by !== auth.user.id) {
      return NextResponse.json({ message: 'Forbidden: you do not own this attendance session.' }, { status: 403 });
    }

    try {
      const now = new Date().toISOString();
      const existing = db
        .prepare('SELECT id FROM attendance_records WHERE session_id = ? AND user_id = ?')
        .get(parsed.data.session_id, parsed.data.user_id) as { id: string } | undefined;

      if (existing) {
        db.prepare(
          `UPDATE attendance_records SET status = ?, notes = ?, checked_in_at = ? WHERE id = ?`
        ).run(markStatus, parsed.data.notes ?? null, now, existing.id);
      } else {
        db.prepare(
          `INSERT INTO attendance_records (id, session_id, user_id, status, notes, checked_in_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(
          crypto.randomUUID(),
          parsed.data.session_id,
          parsed.data.user_id,
          markStatus,
          parsed.data.notes ?? null,
          now
        );
      }

      return NextResponse.json({ updated: true });
    } catch {
      return NextResponse.json({ message: 'Unable to update attendance record.' }, { status: 400 });
    }
  }

  if (parsed.data.id && (parsed.data.status === 'open' || parsed.data.status === 'closed')) {
    const result = (
      auth.role === 'administrator'
        ? db.prepare('UPDATE attendance_sessions SET status = ? WHERE id = ?').run(
            parsed.data.status,
            parsed.data.id
          )
        : db.prepare('UPDATE attendance_sessions SET status = ? WHERE id = ? AND created_by = ?').run(
            parsed.data.status,
            parsed.data.id,
            auth.user.id
          )
    ) as { changes?: number | bigint };
    if (Number(result.changes ?? 0) === 0) {
      return NextResponse.json({ message: 'Attendance session not found or forbidden.' }, { status: 404 });
    }
    return NextResponse.json({ id: parsed.data.id, status: parsed.data.status });
  }

  return NextResponse.json({ message: 'Invalid attendance update payload.' }, { status: 400 });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'Session id is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  const result = (
    auth.role === 'administrator'
      ? db.prepare('DELETE FROM attendance_sessions WHERE id = ?').run(id)
      : db.prepare('DELETE FROM attendance_sessions WHERE id = ? AND created_by = ?').run(
          id,
          auth.user.id
        )
  ) as { changes?: number | bigint };
  if (Number(result.changes ?? 0) === 0) {
    return NextResponse.json({ message: 'Attendance session not found or forbidden.' }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, id });
}
