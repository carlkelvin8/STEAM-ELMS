import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { assertCourseOwner, parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';

const VALID_ROLES = new Set(['all', 'student', 'instructor']);
const VALID_PRIORITIES = new Set(['normal', 'important', 'urgent']);

type AnnouncementRow = {
  id: string;
  course_id: string | null;
  course_title: string | null;
  author_id: string;
  author_name: string;
  title: string;
  body: string;
  target_role: 'all' | 'student' | 'instructor';
  priority: 'normal' | 'important' | 'urgent';
  pinned: number | boolean;
  created_at: string;
};

function mapRow(row: AnnouncementRow) {
  return {
    ...row,
    pinned: Boolean(row.pinned)
  };
}

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const db = getSqliteDb();
  const whereClause =
    auth.role === 'student' ? `WHERE a.target_role IN ('all', 'student')` : '';

  const rows = db
    .prepare(
      `SELECT
         a.id,
         a.course_id,
         c.title AS course_title,
         a.author_id,
         a.author_name,
         a.title,
         a.body,
         a.target_role,
         a.priority,
         a.pinned,
         a.created_at
       FROM announcements a
       LEFT JOIN courses c ON c.id = a.course_id
       ${whereClause}
       ORDER BY a.pinned DESC, a.created_at DESC
       LIMIT 50`
    )
    .all() as AnnouncementRow[];

  return NextResponse.json(rows.map(mapRow));
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    course_id?: string | null;
    title?: string;
    body?: string;
    target_role?: 'all' | 'student' | 'instructor';
    priority?: 'normal' | 'important' | 'urgent';
    pinned?: boolean;
  }>(request);
  if (parsed.error) return parsed.error;

  const title = parsed.data.title?.trim();
  const body = parsed.data.body?.trim();
  if (!title || !body) {
    return NextResponse.json({ message: 'Title and message body are required.' }, { status: 400 });
  }

  const targetRole =
    parsed.data.target_role && VALID_ROLES.has(parsed.data.target_role)
      ? parsed.data.target_role
      : 'all';
  const priority =
    parsed.data.priority && VALID_PRIORITIES.has(parsed.data.priority)
      ? parsed.data.priority
      : 'normal';
  const pinned = parsed.data.pinned ? 1 : 0;
  const courseId = parsed.data.course_id?.trim() || null;

  const first = String(auth.user.user_metadata?.first_name ?? '').trim();
  const last = String(auth.user.user_metadata?.last_name ?? '').trim();
  const authorName = `${first} ${last}`.trim() || auth.user.email || 'Instructor';
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  try {
    const db = getSqliteDb();
    let courseTitle: string | null = null;
    if (courseId) {
      const ownerError = assertCourseOwner(courseId, auth.role, auth.user.id);
      if (ownerError) return ownerError;
      const course = db.prepare('SELECT title FROM courses WHERE id = ?').get(courseId) as
        | { title: string }
        | undefined;
      courseTitle = course?.title ?? null;
    }

    db.prepare(
      `INSERT INTO announcements (id, course_id, author_id, author_name, title, body, target_role, priority, pinned, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, courseId, auth.user.id, authorName, title, body, targetRole, priority, pinned, now);

    return NextResponse.json(
      {
        id,
        course_id: courseId,
        course_title: courseTitle,
        author_id: auth.user.id,
        author_name: authorName,
        title,
        body,
        target_role: targetRole,
        priority,
        pinned: Boolean(pinned),
        created_at: now
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ message: 'Unable to publish announcement.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    id?: string;
    course_id?: string | null;
    title?: string;
    body?: string;
    target_role?: 'all' | 'student' | 'instructor';
    priority?: 'normal' | 'important' | 'urgent';
    pinned?: boolean;
  }>(request);
  if (parsed.error) return parsed.error;

  const id = parsed.data.id?.trim();
  if (!id) {
    return NextResponse.json({ message: 'Announcement id is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id) as AnnouncementRow | undefined;
  if (!existing) {
    return NextResponse.json({ message: 'Announcement not found.' }, { status: 404 });
  }
  if (auth.role !== 'administrator' && existing.author_id !== auth.user.id) {
    return NextResponse.json({ message: 'You can only update your own announcements.' }, { status: 403 });
  }

  const title = parsed.data.title !== undefined ? parsed.data.title.trim() : existing.title;
  const body = parsed.data.body !== undefined ? parsed.data.body.trim() : existing.body;
  if (!title || !body) {
    return NextResponse.json({ message: 'Title and message body cannot be empty.' }, { status: 400 });
  }

  const targetRole =
    parsed.data.target_role && VALID_ROLES.has(parsed.data.target_role)
      ? parsed.data.target_role
      : existing.target_role;
  const priority =
    parsed.data.priority && VALID_PRIORITIES.has(parsed.data.priority)
      ? parsed.data.priority
      : existing.priority;
  const pinned = parsed.data.pinned !== undefined ? (parsed.data.pinned ? 1 : 0) : existing.pinned ? 1 : 0;
  const courseId =
    parsed.data.course_id !== undefined ? parsed.data.course_id?.trim() || null : existing.course_id;

  if (courseId && courseId !== existing.course_id) {
    const ownerError = assertCourseOwner(courseId, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  }

  try {
    db.prepare(
      `UPDATE announcements
       SET course_id = ?, title = ?, body = ?, target_role = ?, priority = ?, pinned = ?
       WHERE id = ?`
    ).run(courseId, title, body, targetRole, priority, pinned, id);
  } catch {
    return NextResponse.json({ message: 'Unable to update announcement.' }, { status: 400 });
  }

  const updated = db
    .prepare(
      `SELECT
         a.id,
         a.course_id,
         c.title AS course_title,
         a.author_id,
         a.author_name,
         a.title,
         a.body,
         a.target_role,
         a.priority,
         a.pinned,
         a.created_at
       FROM announcements a
       LEFT JOIN courses c ON c.id = a.course_id
       WHERE a.id = ?`
    )
    .get(id) as AnnouncementRow;

  return NextResponse.json(mapRow(updated));
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'Announcement id is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  const result = (
    auth.role === 'administrator'
      ? db.prepare('DELETE FROM announcements WHERE id = ?').run(id)
      : db.prepare('DELETE FROM announcements WHERE id = ? AND author_id = ?').run(id, auth.user.id)
  ) as { changes?: number };

  if (!result.changes) {
    return NextResponse.json({ message: 'Announcement not found or unauthorized.' }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id });
}
