import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const lessonId = url.searchParams.get('lesson_id');

  const db = getSqliteDb();
  try {
    const rows = lessonId
      ? db
          .prepare(
            `SELECT id, user_id, lesson_id, bookmarked, notes, updated_at
             FROM lesson_notes WHERE user_id = ? AND lesson_id = ?`
          )
          .all(auth.user.id, lessonId)
      : db
          .prepare(
            `SELECT id, user_id, lesson_id, bookmarked, notes, updated_at
             FROM lesson_notes WHERE user_id = ? ORDER BY updated_at DESC`
          )
          .all(auth.user.id);

    const mapped = (rows as Array<{
      id: string;
      user_id: string;
      lesson_id: string;
      bookmarked: number;
      notes: string;
      updated_at: string;
    }>).map((r) => ({
      ...r,
      bookmarked: Boolean(r.bookmarked)
    }));

    return NextResponse.json(mapped);
  } catch {
    return NextResponse.json({ message: 'Unable to load lesson notes.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    lesson_id?: string;
    bookmarked?: boolean;
    notes?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const lessonId = parsed.data.lesson_id?.trim();
  if (!lessonId) {
    return NextResponse.json({ message: 'lesson_id is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  const now = new Date().toISOString();

  try {
    const existing = db
      .prepare('SELECT id, bookmarked, notes FROM lesson_notes WHERE user_id = ? AND lesson_id = ?')
      .get(auth.user.id, lessonId) as
      | { id: string; bookmarked: number; notes: string }
      | undefined;

    const nextBookmarked =
      parsed.data.bookmarked !== undefined
        ? parsed.data.bookmarked
          ? 1
          : 0
        : existing
          ? existing.bookmarked
          : 0;
    const nextNotes =
      parsed.data.notes !== undefined
        ? parsed.data.notes.slice(0, 5000)
        : existing
          ? existing.notes
          : '';

    const id = existing?.id ?? crypto.randomUUID();

    if (existing) {
      db.prepare(
        `UPDATE lesson_notes SET bookmarked = ?, notes = ?, updated_at = ? WHERE id = ?`
      ).run(nextBookmarked, nextNotes, now, id);
    } else {
      db.prepare(
        `INSERT INTO lesson_notes (id, user_id, lesson_id, bookmarked, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(id, auth.user.id, lessonId, nextBookmarked, nextNotes, now);
    }

    return NextResponse.json({
      id,
      user_id: auth.user.id,
      lesson_id: lessonId,
      bookmarked: Boolean(nextBookmarked),
      notes: nextNotes,
      updated_at: now
    });
  } catch {
    return NextResponse.json({ message: 'Unable to save lesson note.' }, { status: 500 });
  }
}
