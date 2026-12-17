import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';
import type { VrWorldProject } from '@/features/vr/vr-types';

interface VrWorldRow {
  id: string;
  user_id: string;
  author_name: string;
  name: string;
  description: string | null;
  environment: string;
  data_json: string;
  is_published: number;
  submitted_for_grade: number;
  grade_score: number | null;
  instructor_remarks: string | null;
  graded_by: string | null;
  created_at: string;
  updated_at: string;
}

function serializeWorld(row: VrWorldRow) {
  let project: VrWorldProject | null = null;
  try {
    project = JSON.parse(row.data_json) as VrWorldProject;
  } catch {
    project = null;
  }
  return {
    id: row.id,
    user_id: row.user_id,
    author_name: row.author_name,
    name: row.name,
    description: row.description ?? '',
    environment: row.environment,
    project,
    is_published: Boolean(row.is_published),
    submitted_for_grade: Boolean(row.submitted_for_grade),
    grade_score: row.grade_score,
    instructor_remarks: row.instructor_remarks ?? '',
    graded_by: row.graded_by,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

function getDisplayName(db: ReturnType<typeof getSqliteDb>, userId: string, fallbackEmail?: string): string {
  const profile = db
    .prepare('SELECT display_name, first_name, last_name FROM profiles WHERE user_id = ?')
    .get(userId) as { display_name?: string | null; first_name?: string; last_name?: string } | undefined;
  if (profile?.display_name?.trim()) return profile.display_name.trim();
  const full = `${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim();
  if (full) return full;
  return fallbackEmail?.split('@')[0] || 'Student Creator';
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const worldId = url.searchParams.get('id')?.trim();
  const scope = url.searchParams.get('scope') ?? 'mine'; // 'mine' | 'gallery'
  const db = getSqliteDb();

  // Publicly fetch a single published world by ID (for shareable /vr/[id] QR links)
  if (worldId) {
    try {
      const row = db
        .prepare('SELECT * FROM vr_worlds WHERE id = ?')
        .get(worldId) as VrWorldRow | undefined;
      if (!row) {
        return NextResponse.json({ message: 'VR world not found.' }, { status: 404 });
      }
      if (!row.is_published) {
        const auth = await requireApiAuth();
        if (auth.error) return auth.error;
        const isOwner = row.user_id === auth.user.id;
        const isStaff = auth.role === 'instructor' || auth.role === 'administrator';
        if (!isOwner && !isStaff) {
          return NextResponse.json({ message: 'This VR world is private.' }, { status: 403 });
        }
      }
      return NextResponse.json(serializeWorld(row));
    } catch {
      return NextResponse.json({ message: 'Failed to load VR world.' }, { status: 500 });
    }
  }

  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  try {
    let rows: VrWorldRow[];
    if (scope === 'gallery') {
      if (auth.role === 'instructor' || auth.role === 'administrator') {
        rows = db
          .prepare(
            `SELECT * FROM vr_worlds
             WHERE is_published = 1 OR submitted_for_grade = 1 OR user_id = ?
             ORDER BY submitted_for_grade DESC, updated_at DESC
             LIMIT 60`
          )
          .all(auth.user.id) as VrWorldRow[];
      } else {
        rows = db
          .prepare(
            `SELECT * FROM vr_worlds
             WHERE is_published = 1 OR user_id = ?
             ORDER BY updated_at DESC
             LIMIT 60`
          )
          .all(auth.user.id) as VrWorldRow[];
      }
    } else {
      rows = db
        .prepare('SELECT * FROM vr_worlds WHERE user_id = ? ORDER BY updated_at DESC LIMIT 40')
        .all(auth.user.id) as VrWorldRow[];
    }

    return NextResponse.json({
      role: auth.role,
      userId: auth.user.id,
      worlds: rows.map(serializeWorld)
    });
  } catch {
    return NextResponse.json({ message: 'Unable to load VR worlds.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    id?: string;
    project?: VrWorldProject;
    is_published?: boolean;
    submitted_for_grade?: boolean;
  }>(request);
  if (parsed.error) return parsed.error;

  const proj = parsed.data.project;
  if (!proj || typeof proj.name !== 'string' || !Array.isArray(proj.objects)) {
    return NextResponse.json({ message: 'Valid VR world project payload is required.' }, { status: 400 });
  }

  const serializedJson = JSON.stringify(proj);
  if (serializedJson.length > 500_000) {
    return NextResponse.json({ message: 'VR world payload is too large (max 500 KB).' }, { status: 413 });
  }

  const db = getSqliteDb();
  const now = new Date().toISOString();
  const authorName = getDisplayName(db, auth.user.id, auth.user.email);
  const incomingId = parsed.data.id?.trim() || proj.id?.trim();

  try {
    const existing = incomingId
      ? (db.prepare('SELECT * FROM vr_worlds WHERE id = ?').get(incomingId) as VrWorldRow | undefined)
      : undefined;

    if (existing && existing.user_id !== auth.user.id && auth.role !== 'administrator') {
      // Fork / remix into a new ID owned by the current user
      const newId = `vr-${crypto.randomUUID().slice(0, 12)}`;
      const forkedProj = { ...proj, id: newId, author: authorName, updatedAt: now };
      const isPub = parsed.data.is_published ? 1 : 0;
      const isSub = parsed.data.submitted_for_grade ? 1 : 0;
      db.prepare(
        `INSERT INTO vr_worlds (
          id, user_id, author_name, name, description, environment, data_json,
          is_published, submitted_for_grade, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        newId,
        auth.user.id,
        authorName,
        proj.name.trim().slice(0, 100) || 'Untitled VR World',
        (proj.description ?? '').slice(0, 400),
        proj.environment || 'cyber-neon',
        JSON.stringify(forkedProj),
        isPub,
        isSub,
        now,
        now
      );
      const created = db.prepare('SELECT * FROM vr_worlds WHERE id = ?').get(newId) as VrWorldRow;
      return NextResponse.json(serializeWorld(created), { status: 201 });
    }

    if (existing) {
      const nextPub =
        parsed.data.is_published !== undefined ? (parsed.data.is_published ? 1 : 0) : existing.is_published;
      const nextSub =
        parsed.data.submitted_for_grade !== undefined
          ? parsed.data.submitted_for_grade
            ? 1
            : 0
          : existing.submitted_for_grade;
      const preservedAuthor = existing.user_id === auth.user.id ? authorName : existing.author_name;
      const updatedProj = { ...proj, id: existing.id, author: preservedAuthor, updatedAt: now };

      db.prepare(
        `UPDATE vr_worlds
         SET name = ?, description = ?, environment = ?, data_json = ?,
             is_published = ?, submitted_for_grade = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        proj.name.trim().slice(0, 100) || 'Untitled VR World',
        (proj.description ?? '').slice(0, 400),
        proj.environment || 'cyber-neon',
        JSON.stringify(updatedProj),
        nextPub,
        nextSub,
        now,
        existing.id
      );

      const updated = db.prepare('SELECT * FROM vr_worlds WHERE id = ?').get(existing.id) as VrWorldRow;
      return NextResponse.json(serializeWorld(updated));
    }

    const newId = `vr-${crypto.randomUUID().slice(0, 12)}`;
    const savedProj = { ...proj, id: newId, author: authorName, updatedAt: now };
    const isPub = parsed.data.is_published ? 1 : 0;
    const isSub = parsed.data.submitted_for_grade ? 1 : 0;

    db.prepare(
      `INSERT INTO vr_worlds (
        id, user_id, author_name, name, description, environment, data_json,
        is_published, submitted_for_grade, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newId,
      auth.user.id,
      authorName,
      proj.name.trim().slice(0, 100) || 'Untitled VR World',
      (proj.description ?? '').slice(0, 400),
      proj.environment || 'cyber-neon',
      JSON.stringify(savedProj),
      isPub,
      isSub,
      now,
      now
    );

    const created = db.prepare('SELECT * FROM vr_worlds WHERE id = ?').get(newId) as VrWorldRow;
    return NextResponse.json(serializeWorld(created), { status: 201 });
  } catch {
    return NextResponse.json({ message: 'Unable to save VR world.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    id?: string;
    grade_score?: number | null;
    instructor_remarks?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const id = parsed.data.id?.trim();
  if (!id) {
    return NextResponse.json({ message: 'VR world id is required.' }, { status: 400 });
  }

  const rawScore = parsed.data.grade_score;
  let score: number | null = null;
  if (rawScore !== null && rawScore !== undefined) {
    if (typeof rawScore !== 'number' || !Number.isFinite(rawScore) || rawScore < 0 || rawScore > 100) {
      return NextResponse.json({ message: 'grade_score must be a number between 0 and 100.' }, { status: 400 });
    }
    score = rawScore;
  }

  const remarks = (parsed.data.instructor_remarks ?? '').trim().slice(0, 1000);
  const db = getSqliteDb();
  const now = new Date().toISOString();

  try {
    const existing = db.prepare('SELECT id FROM vr_worlds WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json({ message: 'VR world not found.' }, { status: 404 });
    }

    db.prepare(
      `UPDATE vr_worlds
       SET grade_score = ?, instructor_remarks = ?, graded_by = ?, updated_at = ?
       WHERE id = ?`
    ).run(score, remarks, auth.user.id, now, id);

    const updated = db.prepare('SELECT * FROM vr_worlds WHERE id = ?').get(id) as VrWorldRow;
    return NextResponse.json(serializeWorld(updated));
  } catch {
    return NextResponse.json({ message: 'Unable to save grade.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id')?.trim();
  if (!id) {
    return NextResponse.json({ message: 'id query parameter is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  try {
    const existing = db.prepare('SELECT user_id FROM vr_worlds WHERE id = ?').get(id) as
      | { user_id: string }
      | undefined;
    if (!existing) {
      return NextResponse.json({ message: 'VR world not found.' }, { status: 404 });
    }
    if (existing.user_id !== auth.user.id && auth.role !== 'administrator') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    db.prepare('DELETE FROM vr_worlds WHERE id = ?').run(id);
    return NextResponse.json({ deleted: true, id });
  } catch {
    return NextResponse.json({ message: 'Unable to delete VR world.' }, { status: 500 });
  }
}
