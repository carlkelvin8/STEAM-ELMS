export type SubmissionAttachment = {
  url: string;
  fileName: string;
  kind: 'image' | 'pdf' | 'file';
};

export type ParsedSubmissionResponse = {
  text: string;
  attachments: SubmissionAttachment[];
};

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif']);

function detectAttachmentKind(url: string): SubmissionAttachment['kind'] {
  const clean = url.split(/[?#]/)[0].toLowerCase();
  const ext = clean.split('.').pop() ?? '';
  if (ext === 'pdf') return 'pdf';
  if (IMAGE_EXTENSIONS.has(ext)) return 'image';
  return 'file';
}

function extractFileName(url: string): string {
  const clean = url.split(/[?#]/)[0];
  const segment = clean.split('/').pop() || 'attachment';
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * Splits a student answer string into written prose and uploaded /uploads/ attachments.
 */
export function extractAttachmentsAndText(rawResponse: unknown): ParsedSubmissionResponse {
  if (Array.isArray(rawResponse)) {
    return { text: rawResponse.join(', '), attachments: [] };
  }
  if (typeof rawResponse === 'boolean') {
    return { text: rawResponse ? 'True' : 'False', attachments: [] };
  }

  if (rawResponse && typeof rawResponse === 'object') {
    return { text: JSON.stringify(rawResponse), attachments: [] };
  }

  const textValue = String(rawResponse ?? '').trim();
  if (!textValue) {
    return { text: '', attachments: [] };
  }

  const lines = textValue.split(/\r?\n/);
  const textLines: string[] = [];
  const attachments: SubmissionAttachment[] = [];

  for (const line of lines) {
    const match = line.trim().match(/^Attachment:\s*(\S+)$/i);
    if (
      match &&
      (match[1].startsWith('/api/lms/uploads/') || match[1].startsWith('/uploads/')) &&
      !match[1].includes('..')
    ) {
      const url = match[1];
      attachments.push({
        url,
        fileName: extractFileName(url),
        kind: detectAttachmentKind(url)
      });
    } else {
      textLines.push(line);
    }
  }

  return {
    text: textLines.join('\n').trim(),
    attachments
  };
}
