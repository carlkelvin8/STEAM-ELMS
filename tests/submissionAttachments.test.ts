import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractAttachmentsAndText } from '../lib/submissionAttachments.ts';

describe('extractAttachmentsAndText', () => {
  it('separates written prose and uploaded PDF/image attachments', () => {
    const raw = [
      'Here is my robotics prototype report.',
      'Attachment: /uploads/student/123-lab-report.pdf',
      'Attachment: /uploads/student/456-circuit.png'
    ].join('\n');

    const parsed = extractAttachmentsAndText(raw);
    assert.equal(parsed.text, 'Here is my robotics prototype report.');
    assert.equal(parsed.attachments.length, 2);
    assert.equal(parsed.attachments[0].kind, 'pdf');
    assert.equal(parsed.attachments[0].fileName, '123-lab-report.pdf');
    assert.equal(parsed.attachments[1].kind, 'image');
    assert.equal(parsed.attachments[1].url, '/uploads/student/456-circuit.png');
  });

  it('ignores non-upload attachment URLs and handles booleans/arrays', () => {
    assert.deepEqual(extractAttachmentsAndText(true), { text: 'True', attachments: [] });
    assert.deepEqual(extractAttachmentsAndText(['A', 'B']), { text: 'A, B', attachments: [] });
    const untrusted = extractAttachmentsAndText('Attachment: https://evil.example/file.pdf');
    assert.equal(untrusted.attachments.length, 0);
  });
});
