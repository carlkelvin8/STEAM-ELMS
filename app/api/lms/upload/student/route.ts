import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/apiAuth';
import {
  getPrivateUploadsRoot,
  resolvePrivateUploadPath,
  validateUploadedFile
} from '@/lib/uploadSecurity';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.txt',
  '.csv',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.zip'
]);

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ message: 'Invalid multipart upload.' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ message: 'File is required.' }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ message: 'File exceeds 10 MB limit.' }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const validation = validateUploadedFile(file.name, file.type, buffer, ALLOWED_EXTENSIONS);
  if (!validation.valid) {
    return NextResponse.json(
      { message: validation.reason || 'Invalid assignment attachment.' },
      { status: 400 }
    );
  }

  const safeUser = auth.user.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const targetPath = resolvePrivateUploadPath(
    ['assignments', safeUser, safeName],
    getPrivateUploadsRoot()
  );
  if (!targetPath) {
    return NextResponse.json({ message: 'Invalid upload destination.' }, { status: 400 });
  }

  const apiUrl = `/api/lms/uploads/assignments/${encodeURIComponent(safeUser)}/${encodeURIComponent(safeName)}`;

  try {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, buffer);
  } catch {
    return NextResponse.json({ message: 'Failed to store assignment attachment.' }, { status: 500 });
  }

  return NextResponse.json(
    {
      path: apiUrl,
      publicUrl: apiUrl,
      fileName: file.name
    },
    { status: 201 }
  );
}
