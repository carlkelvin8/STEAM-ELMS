import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';
import { validateUploadedFile } from '@/lib/uploadSecurity';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_AVATAR_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const ALLOWED_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif'
};

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ message: 'Invalid upload payload.' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ message: 'Image file is required.' }, { status: 400 });
  }

  const ext = ALLOWED_MIME[file.type.toLowerCase()];
  if (!ext) {
    return NextResponse.json(
      { message: 'Only PNG, JPG, WEBP, or GIF images are allowed.' },
      { status: 400 }
    );
  }

  if (file.size > MAX_AVATAR_BYTES) {
    return NextResponse.json({ message: 'Image must be 5 MB or smaller.' }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const rawName = file.name && path.extname(file.name) ? file.name : `avatar.${ext}`;
  const validation = validateUploadedFile(
    rawName,
    file.type,
    buffer,
    ALLOWED_AVATAR_EXTENSIONS
  );
  if (!validation.valid) {
    return NextResponse.json(
      { message: validation.reason || 'Invalid image file.' },
      { status: 400 }
    );
  }

  const safeUserId = auth.user.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const fileName = `${safeUserId}-${Date.now()}.${ext}`;
  const publicUrl = `/uploads/avatars/${fileName}`;
  const targetDir = path.join(process.cwd(), 'public', 'uploads', 'avatars');
  const targetPath = path.join(targetDir, fileName);

  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(targetPath, buffer);

  const db = getSqliteDb();
  db.prepare('UPDATE profiles SET avatar_url = ?, updated_at = ? WHERE user_id = ?').run(
    publicUrl,
    new Date().toISOString(),
    auth.user.id
  );

  return NextResponse.json({ avatarUrl: publicUrl }, { status: 201 });
}
