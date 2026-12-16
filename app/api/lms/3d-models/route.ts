import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';
import type { Custom3DModel, CustomModelPart } from '@/features/vr/custom-model-types';

interface CustomModelRow {
  id: string;
  user_id: string;
  author_name: string;
  name: string;
  category: string;
  parts_json: string;
  is_published: number;
  created_at: string;
  updated_at: string;
}

function serializeModel(row: CustomModelRow): Custom3DModel & { user_id: string; is_published: boolean } {
  let parts: CustomModelPart[] = [];
  try {
    parts = JSON.parse(row.parts_json) as CustomModelPart[];
  } catch {
    parts = [];
  }
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    author: row.author_name,
    category: row.category,
    parts,
    is_published: Boolean(row.is_published),
    updatedAt: row.updated_at
  };
}

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const db = getSqliteDb();
  try {
    const rows = db
      .prepare(
        `SELECT * FROM custom_3d_models
         WHERE user_id = ? OR is_published = 1
         ORDER BY updated_at DESC
         LIMIT 50`
      )
      .all(auth.user.id) as CustomModelRow[];

    return NextResponse.json({
      userId: auth.user.id,
      models: rows.map(serializeModel)
    });
  } catch {
    return NextResponse.json({ message: 'Unable to load custom 3D models.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    model?: Custom3DModel;
    is_published?: boolean;
  }>(request);
  if (parsed.error) return parsed.error;

  const model = parsed.data.model;
  if (!model || typeof model.name !== 'string' || !Array.isArray(model.parts)) {
    return NextResponse.json({ message: 'Valid custom 3D model is required.' }, { status: 400 });
  }

  const partsJson = JSON.stringify(model.parts);
  if (partsJson.length > 250_000) {
    return NextResponse.json({ message: '3D model is too large (max 250 KB).' }, { status: 413 });
  }

  const db = getSqliteDb();
  const now = new Date().toISOString();
  const profile = db
    .prepare('SELECT display_name, first_name, last_name FROM profiles WHERE user_id = ?')
    .get(auth.user.id) as { display_name?: string | null; first_name?: string; last_name?: string } | undefined;
  const authorName =
    profile?.display_name?.trim() ||
    `${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim() ||
    auth.user.email?.split('@')[0] ||
    'Student Creator';

  try {
    const existing = model.id
      ? (db.prepare('SELECT * FROM custom_3d_models WHERE id = ?').get(model.id) as
          | CustomModelRow
          | undefined)
      : undefined;

    if (existing && existing.user_id === auth.user.id) {
      const nextPub =
        parsed.data.is_published !== undefined ? (parsed.data.is_published ? 1 : 0) : existing.is_published;
      db.prepare(
        `UPDATE custom_3d_models
         SET name = ?, category = ?, parts_json = ?, is_published = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        model.name.trim().slice(0, 80) || 'My 3D Model',
        (model.category || 'Custom').slice(0, 40),
        partsJson,
        nextPub,
        now,
        existing.id
      );
      const updated = db.prepare('SELECT * FROM custom_3d_models WHERE id = ?').get(existing.id) as CustomModelRow;
      return NextResponse.json(serializeModel(updated));
    }

    const newId = `m3d-${crypto.randomUUID().slice(0, 12)}`;
    db.prepare(
      `INSERT INTO custom_3d_models (
        id, user_id, author_name, name, category, parts_json, is_published, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newId,
      auth.user.id,
      authorName,
      model.name.trim().slice(0, 80) || 'My 3D Model',
      (model.category || 'Custom').slice(0, 40),
      partsJson,
      parsed.data.is_published ? 1 : 0,
      now,
      now
    );

    const created = db.prepare('SELECT * FROM custom_3d_models WHERE id = ?').get(newId) as CustomModelRow;
    return NextResponse.json(serializeModel(created), { status: 201 });
  } catch {
    return NextResponse.json({ message: 'Unable to save custom 3D model.' }, { status: 500 });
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
    const existing = db.prepare('SELECT user_id FROM custom_3d_models WHERE id = ?').get(id) as
      | { user_id: string }
      | undefined;
    if (!existing) {
      return NextResponse.json({ message: 'Model not found.' }, { status: 404 });
    }
    if (existing.user_id !== auth.user.id && auth.role !== 'administrator') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    db.prepare('DELETE FROM custom_3d_models WHERE id = ?').run(id);
    return NextResponse.json({ deleted: true, id });
  } catch {
    return NextResponse.json({ message: 'Unable to delete model.' }, { status: 500 });
  }
}
