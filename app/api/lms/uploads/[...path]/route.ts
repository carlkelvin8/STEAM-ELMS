import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/apiAuth';
import {
  canAccessPrivateUpload,
  getContentTypeForExt,
  getPrivateUploadsRoot,
  isInlineSafeExt,
  resolvePrivateUploadPath
} from '@/lib/uploadSecurity';

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { path: rawSegments } = await context.params;
  const segments = (rawSegments ?? []).map((seg) => {
    try {
      return decodeURIComponent(seg);
    } catch {
      return seg;
    }
  });

  const targetPath = resolvePrivateUploadPath(segments, getPrivateUploadsRoot());
  if (!targetPath) {
    return NextResponse.json({ message: 'Invalid file path.' }, { status: 400 });
  }

  if (!canAccessPrivateUpload(segments, auth.user.id, auth.role)) {
    return NextResponse.json({ message: 'Forbidden: you do not have access to this file.' }, { status: 403 });
  }

  let data: Buffer;
  try {
    data = await fs.readFile(targetPath);
  } catch {
    return NextResponse.json({ message: 'File not found.' }, { status: 404 });
  }

  const fileName = path.basename(targetPath);
  const ext = path.extname(fileName).toLowerCase();
  const contentType = getContentTypeForExt(ext);
  const disposition = isInlineSafeExt(ext)
    ? `inline; filename="${fileName.replace(/"/g, '')}"`
    : `attachment; filename="${fileName.replace(/"/g, '')}"`;

  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(data.length),
      'Content-Disposition': disposition,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=3600'
    }
  });
}
