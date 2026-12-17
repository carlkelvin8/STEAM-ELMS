import path from 'node:path';

export interface FileValidationResult {
  valid: boolean;
  reason?: string;
  contentType?: string;
}

const EXT_TO_MIME: Record<string, string[]> = {
  '.pdf': ['application/pdf'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg', 'image/jpg'],
  '.jpeg': ['image/jpeg', 'image/jpg'],
  '.webp': ['image/webp'],
  '.gif': ['image/gif'],
  '.mp4': ['video/mp4'],
  '.webm': ['video/webm', 'audio/webm'],
  '.txt': ['text/plain'],
  '.csv': ['text/csv', 'application/csv', 'text/plain', 'application/vnd.ms-excel'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  '.xls': ['application/vnd.ms-excel'],
  '.xlsx': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  '.zip': ['application/zip', 'application/x-zip-compressed']
};

const INLINE_SAFE_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.mp4',
  '.webm'
]);

function startsWithBytes(buf: Buffer, bytes: number[], offset = 0): boolean {
  if (buf.length < offset + bytes.length) return false;
  for (let i = 0; i < bytes.length; i += 1) {
    if (buf[offset + i] !== bytes[i]) return false;
  }
  return true;
}

function matchesMagicBytes(ext: string, buf: Buffer): boolean {
  if (buf.length === 0) return false;

  switch (ext) {
    case '.pdf':
      return startsWithBytes(buf, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
    case '.png':
      return startsWithBytes(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case '.jpg':
    case '.jpeg':
      return startsWithBytes(buf, [0xff, 0xd8, 0xff]);
    case '.gif':
      return (
        startsWithBytes(buf, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) || // GIF87a
        startsWithBytes(buf, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]) // GIF89a
      );
    case '.webp':
      return (
        startsWithBytes(buf, [0x52, 0x49, 0x46, 0x46], 0) && // RIFF
        startsWithBytes(buf, [0x57, 0x45, 0x42, 0x50], 8) // WEBP
      );
    case '.mp4':
      return startsWithBytes(buf, [0x66, 0x74, 0x79, 0x70], 4); // ftyp
    case '.webm':
      return startsWithBytes(buf, [0x1a, 0x45, 0xdf, 0xa3]); // EBML
    case '.zip':
    case '.docx':
    case '.pptx':
    case '.xlsx':
      return (
        startsWithBytes(buf, [0x50, 0x4b, 0x03, 0x04]) ||
        startsWithBytes(buf, [0x50, 0x4b, 0x05, 0x06]) ||
        startsWithBytes(buf, [0x50, 0x4b, 0x07, 0x08])
      );
    case '.doc':
    case '.ppt':
    case '.xls':
      return startsWithBytes(buf, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]); // OLE2
    case '.txt':
    case '.csv': {
      const sampleLen = Math.min(buf.length, 4096);
      for (let i = 0; i < sampleLen; i += 1) {
        if (buf[i] === 0x00) return false;
      }
      return true;
    }
    default:
      return false;
  }
}

export function getContentTypeForExt(ext: string): string {
  const normalized = ext.toLowerCase();
  return EXT_TO_MIME[normalized]?.[0] ?? 'application/octet-stream';
}

export function isInlineSafeExt(ext: string): boolean {
  return INLINE_SAFE_EXTENSIONS.has(ext.toLowerCase());
}

/**
 * Validates that a file's extension, declared MIME type (if present), and raw magic bytes agree.
 */
export function validateUploadedFile(
  fileName: string,
  mimeType: string | undefined,
  buffer: Buffer,
  allowedExtensions: Set<string>
): FileValidationResult {
  const ext = path.extname(fileName).toLowerCase();
  if (!ext || !allowedExtensions.has(ext)) {
    return { valid: false, reason: `Unsupported file type (${ext || 'unknown'}).` };
  }

  if (buffer.length === 0) {
    return { valid: false, reason: 'Uploaded file is empty.' };
  }

  const normalizedMime = (mimeType ?? '').split(';')[0].trim().toLowerCase();
  const expectedMimes = EXT_TO_MIME[ext] ?? [];
  if (
    normalizedMime &&
    normalizedMime !== 'application/octet-stream' &&
    expectedMimes.length > 0 &&
    !expectedMimes.includes(normalizedMime)
  ) {
    return {
      valid: false,
      reason: `File MIME type (${normalizedMime}) does not match extension (${ext}).`
    };
  }

  if (!matchesMagicBytes(ext, buffer)) {
    return {
      valid: false,
      reason: `File content signature does not match declared type (${ext}).`
    };
  }

  return { valid: true, contentType: getContentTypeForExt(ext) };
}

export function getPrivateUploadsRoot(): string {
  const configured = process.env.PRIVATE_UPLOAD_DIR;
  if (configured) {
    return path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
  }
  return path.join(process.cwd(), 'storage', 'uploads');
}

/**
 * Resolves URL segments to a safe path inside the private uploads root.
 * Returns null if any segment attempts path traversal or escapes the root.
 */
export function resolvePrivateUploadPath(segments: string[], rootDir = getPrivateUploadsRoot()): string | null {
  if (!Array.isArray(segments) || segments.length === 0) return null;

  for (const segment of segments) {
    if (
      !segment ||
      segment === '.' ||
      segment === '..' ||
      segment.includes('\0') ||
      segment.includes('/') ||
      segment.includes('\\')
    ) {
      return null;
    }
  }

  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, ...segments);
  if (!resolvedTarget.startsWith(resolvedRoot + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

/**
 * Enforces row-level access for private uploads:
 * - Assignment submissions (/assignments/<ownerUserId>/<file>): owner student, instructor, or admin only.
 * - Lesson/course materials: any authenticated user.
 */
export function canAccessPrivateUpload(
  segments: string[],
  userId: string,
  role: 'student' | 'instructor' | 'administrator'
): boolean {
  if (segments.length < 2) return false;
  if (segments[0].toLowerCase() === 'assignments') {
    if (role === 'instructor' || role === 'administrator') return true;
    const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
    return Boolean(safeUserId) && segments[1].toLowerCase() === safeUserId.toLowerCase();
  }
  return true;
}
