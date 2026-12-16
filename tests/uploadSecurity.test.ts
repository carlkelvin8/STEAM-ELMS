import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  canAccessPrivateUpload,
  isInlineSafeExt,
  resolvePrivateUploadPath,
  validateUploadedFile
} from '../lib/uploadSecurity.ts';

const ALLOWED = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.docx', '.txt', '.csv', '.zip']);

describe('uploadSecurity', () => {
  it('accepts valid files matching extension, MIME type, and magic bytes', () => {
    const pdfBuf = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n');
    const pdfRes = validateUploadedFile('syllabus.pdf', 'application/pdf', pdfBuf, ALLOWED);
    assert.equal(pdfRes.valid, true);
    assert.equal(pdfRes.contentType, 'application/pdf');

    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const pngRes = validateUploadedFile('diagram.png', 'image/png', pngBuf, ALLOWED);
    assert.equal(pngRes.valid, true);

    const zipBuf = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
    const docxRes = validateUploadedFile(
      'report.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      zipBuf,
      ALLOWED
    );
    assert.equal(docxRes.valid, true);

    const txtBuf = Buffer.from('Hello STEAM learner\nLine 2\n');
    const txtRes = validateUploadedFile('notes.txt', 'text/plain', txtBuf, ALLOWED);
    assert.equal(txtRes.valid, true);
  });

  it('rejects spoofed extensions, mismatched MIME types, and binary payloads disguised as text', () => {
    const htmlAsPdf = Buffer.from('<html><script>alert(1)</script></html>');
    const res1 = validateUploadedFile('evil.pdf', 'application/pdf', htmlAsPdf, ALLOWED);
    assert.equal(res1.valid, false);
    assert.match(res1.reason ?? '', /signature/i);

    const pdfBuf = Buffer.from('%PDF-1.7\n');
    const res2 = validateUploadedFile('doc.pdf', 'image/png', pdfBuf, ALLOWED);
    assert.equal(res2.valid, false);
    assert.match(res2.reason ?? '', /mime/i);

    const binaryAsTxt = Buffer.from([0x4d, 0x5a, 0x00, 0x00, 0x90]);
    const res3 = validateUploadedFile('payload.txt', 'text/plain', binaryAsTxt, ALLOWED);
    assert.equal(res3.valid, false);

    const exeRes = validateUploadedFile('malware.exe', 'application/octet-stream', binaryAsTxt, ALLOWED);
    assert.equal(exeRes.valid, false);
  });

  it('blocks path traversal and resolves valid private upload paths', () => {
    const root = path.resolve('storage', 'uploads');

    assert.equal(resolvePrivateUploadPath([], root), null);
    assert.equal(resolvePrivateUploadPath(['..', 'package.json'], root), null);
    assert.equal(resolvePrivateUploadPath(['general', '..', 'secret.txt'], root), null);
    assert.equal(resolvePrivateUploadPath(['general', 'a/b.pdf'], root), null);
    assert.equal(resolvePrivateUploadPath(['general', 'a\\b.pdf'], root), null);
    assert.equal(resolvePrivateUploadPath(['general', 'file\0.pdf'], root), null);

    const ok = resolvePrivateUploadPath(['mod-1', '123-notes.pdf'], root);
    assert.equal(ok, path.join(root, 'mod-1', '123-notes.pdf'));
  });

  it('enforces row-level access on private assignment uploads', () => {
    assert.equal(canAccessPrivateUpload(['mod-1', 'slides.pdf'], 'student-1', 'student'), true);
    assert.equal(
      canAccessPrivateUpload(['assignments', 'student-1', 'hw.pdf'], 'student-1', 'student'),
      true
    );
    assert.equal(
      canAccessPrivateUpload(['assignments', 'student-2', 'hw.pdf'], 'student-1', 'student'),
      false
    );
    assert.equal(
      canAccessPrivateUpload(['assignments', 'student-2', 'hw.pdf'], 'instructor-1', 'instructor'),
      true
    );
    assert.equal(
      canAccessPrivateUpload(['assignments', 'student-2', 'hw.pdf'], 'admin-1', 'administrator'),
      true
    );
  });

  it('marks only safe media/PDF extensions for inline display', () => {
    assert.equal(isInlineSafeExt('.pdf'), true);
    assert.equal(isInlineSafeExt('.png'), true);
    assert.equal(isInlineSafeExt('.zip'), false);
    assert.equal(isInlineSafeExt('.docx'), false);
  });
});
