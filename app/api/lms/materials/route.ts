import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const lessonId = url.searchParams.get('lesson_id');
  if (!lessonId) {
    return NextResponse.json({ message: 'lesson_id is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT id, lesson_id, title, material_type, source_url, created_at
       FROM learning_materials
       WHERE lesson_id = ?
       ORDER BY created_at ASC`
    )
    .all(lessonId);

  return NextResponse.json(rows);
}

const ALLOWED_MATERIAL_TYPES = new Set(['video', 'document', 'presentation', 'link', 'resource']);

function isSafeMaterialUrl(url: string) {
  return url.startsWith('/uploads/') || /^https?:\/\//i.test(url);
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    lesson_id?: string;
    title?: string;
    material_type?: 'video' | 'document' | 'presentation' | 'link' | 'resource';
    source_url?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const lessonId = parsed.data.lesson_id?.trim();
  const title = parsed.data.title?.trim();
  const sourceUrl = parsed.data.source_url?.trim();
  const materialType = parsed.data.material_type ?? 'document';

  if (!lessonId || !title || !sourceUrl) {
    return NextResponse.json(
      { message: 'lesson_id, title, and source_url are required.' },
      { status: 400 }
    );
  }
  if (!ALLOWED_MATERIAL_TYPES.has(materialType)) {
    return NextResponse.json({ message: 'Invalid material type.' }, { status: 400 });
  }
  if (!isSafeMaterialUrl(sourceUrl)) {
    return NextResponse.json(
      { message: 'Material URL must start with http(s):// or /uploads/.' },
      { status: 400 }
    );
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const db = getSqliteDb();

  try {
    db.prepare(
      `INSERT INTO learning_materials (id, lesson_id, title, material_type, source_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, lessonId, title, materialType, sourceUrl, now);
  } catch {
    return NextResponse.json({ message: 'Unable to attach material to that lesson.' }, { status: 400 });
  }

  return NextResponse.json(
    { id, lesson_id: lessonId, title, material_type: materialType, source_url: sourceUrl, created_at: now },
    { status: 201 }
  );
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'Material id is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  db.prepare('DELETE FROM learning_materials WHERE id = ?').run(id);
  return NextResponse.json({ deleted: true, id });
}
