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
  '.gif',
  '.mp4',
  '.webm',
  '.txt',
  '.csv',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.xls',
  '.xlsx'
]);

export async function POST(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ message: 'Invalid multipart upload.' }, { status: 400 });
  }

  const file = formData.get('file');
  const rawModuleId = String(formData.get('moduleId') ?? 'general').replace(/[^a-zA-Z0-9_-]/g, '');
  const moduleId = rawModuleId && rawModuleId.toLowerCase() !== 'assignments' ? rawModuleId : 'general';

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
      { message: validation.reason || 'Invalid uploaded file.' },
      { status: 400 }
    );
  }

  const safeFileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const targetPath = resolvePrivateUploadPath([moduleId, safeFileName], getPrivateUploadsRoot());
  if (!targetPath) {
    return NextResponse.json({ message: 'Invalid upload destination.' }, { status: 400 });
  }

  const apiUrl = `/api/lms/uploads/${encodeURIComponent(moduleId)}/${encodeURIComponent(safeFileName)}`;

  try {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, buffer);
  } catch {
    return NextResponse.json({ message: 'Failed to store uploaded file.' }, { status: 500 });
  }

  return NextResponse.json({ path: apiUrl, publicUrl: apiUrl }, { status: 201 });
}
