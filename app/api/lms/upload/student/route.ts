import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/apiAuth';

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

  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return NextResponse.json(
      { message: `Unsupported file type (${ext || 'unknown'}).` },
      { status: 400 }
    );
  }

  const safeUser = auth.user.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const relativePath = `/uploads/assignments/${safeUser}/${safeName}`;
  const targetDir = path.join(process.cwd(), 'public', 'uploads', 'assignments', safeUser);
  const targetPath = path.join(targetDir, safeName);

  try {
    await fs.mkdir(targetDir, { recursive: true });
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(targetPath, buffer);
  } catch {
    return NextResponse.json({ message: 'Failed to store assignment attachment.' }, { status: 500 });
  }

  return NextResponse.json(
    {
      path: relativePath,
      publicUrl: relativePath,
      fileName: file.name
    },
    { status: 201 }
  );
}
