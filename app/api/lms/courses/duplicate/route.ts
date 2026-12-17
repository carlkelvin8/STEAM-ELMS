import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function POST(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{ id?: string }>(request);
  if (parsed.error) return parsed.error;

  const sourceId = parsed.data.id?.trim();
  if (!sourceId) {
    return NextResponse.json({ message: 'Course id is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  const sourceCourse = db
    .prepare(
      `SELECT id, title, summary, description, level, status, metadata, created_by
       FROM courses WHERE id = ?`
    )
    .get(sourceId) as
    | {
        id: string;
        title: string;
        summary: string | null;
        description: string | null;
        level: string;
        status: string;
        metadata: string | null;
        created_by: string;
      }
    | undefined;

  if (!sourceCourse) {
    return NextResponse.json({ message: 'Course not found.' }, { status: 404 });
  }
  if (auth.role !== 'administrator' && sourceCourse.created_by !== auth.user.id) {
    return NextResponse.json({ message: 'Forbidden: you do not own this course.' }, { status: 403 });
  }

  const now = new Date().toISOString();
  const newCourseId = crypto.randomUUID();
  const newTitle = `${sourceCourse.title} (Copy)`;
  const baseSlug =
    newTitle
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/^-+|-+$/g, '') || 'course';
  const newSlug = `${baseSlug}-${Date.now().toString(36)}-${newCourseId.slice(0, 6)}`;

  const modules = db
    .prepare(
      `SELECT id, title, summary, position, metadata
       FROM modules WHERE course_id = ? ORDER BY position ASC`
    )
    .all(sourceId) as Array<{
    id: string;
    title: string;
    summary: string | null;
    position: number;
    metadata: string | null;
  }>;

  try {
    db.exec('BEGIN');
    db.prepare(
      `INSERT INTO courses (id, title, slug, summary, description, level, status, metadata, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?)`
    ).run(
      newCourseId,
      newTitle,
      newSlug,
      sourceCourse.summary ?? '',
      sourceCourse.description ?? '',
      sourceCourse.level ?? 'beginner',
      sourceCourse.metadata ?? '{}',
      auth.user.id,
      now,
      now
    );

    const insertModule = db.prepare(
      `INSERT INTO modules (id, course_id, title, summary, position, metadata, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const selectLessons = db.prepare(
      `SELECT title, summary, duration_minutes, published, content, position
       FROM lessons WHERE module_id = ? ORDER BY position ASC`
    );
    const insertLesson = db.prepare(
      `INSERT INTO lessons (id, module_id, title, summary, duration_minutes, published, content, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    let copiedModules = 0;
    let copiedLessons = 0;

    for (const mod of modules) {
      const newModId = crypto.randomUUID();
      insertModule.run(newModId, newCourseId, mod.title, mod.summary ?? '', mod.position, mod.metadata ?? null, now, now);
      copiedModules += 1;

      const lessons = selectLessons.all(mod.id) as Array<{
        title: string;
        summary: string | null;
        duration_minutes: number | null;
        published: number;
        content: string | null;
        position: number;
      }>;
      for (const lesson of lessons) {
        insertLesson.run(
          crypto.randomUUID(),
          newModId,
          lesson.title,
          lesson.summary ?? '',
          lesson.duration_minutes ?? 15,
          lesson.published ? 1 : 0,
          lesson.content ?? '{}',
          lesson.position,
          now,
          now
        );
        copiedLessons += 1;
      }
    }

    db.exec('COMMIT');

    const created = db
      .prepare(
        `SELECT id, title, slug, summary, description, level, status, metadata, created_at, updated_at, created_by
         FROM courses WHERE id = ?`
      )
      .get(newCourseId);

    return NextResponse.json(
      {
        course: created,
        copiedModules,
        copiedLessons
      },
      { status: 201 }
    );
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {}
    return NextResponse.json(
      { message: (err as Error)?.message ?? 'Unable to duplicate course.' },
      { status: 500 }
    );
  }
}
