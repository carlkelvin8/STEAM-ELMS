export type CsvUserRole = 'student' | 'instructor' | 'administrator';

export type ValidCsvUser = {
  firstName: string;
  lastName: string;
  email: string;
  role: CsvUserRole;
};

export type CsvUserPreviewRow = ValidCsvUser & {
  rowNumber: number;
  valid: boolean;
  error: string | null;
};

export type CsvUserParseResult = {
  rows: CsvUserPreviewRow[];
  validUsers: ValidCsvUser[];
  errorCount: number;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = new Set<CsvUserRole>(['student', 'instructor', 'administrator']);

function splitCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  fields.push(current.trim());
  return fields;
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[\s_-]+/g, '');
}

/**
 * Parses and validates a CSV roster with columns:
 * firstName, lastName, email, role (optional, defaults to 'student').
 */
export function parseBulkUsersCsv(csvText: string): CsvUserParseResult {
  const cleaned = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return { rows: [], validUsers: [], errorCount: 0 };
  }

  const rawLines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (rawLines.length === 0) {
    return { rows: [], validUsers: [], errorCount: 0 };
  }

  const firstRowCols = splitCsvLine(rawLines[0]);
  const normalizedHeaders = firstRowCols.map(normalizeHeader);
  const hasHeader =
    normalizedHeaders.includes('email') &&
    (normalizedHeaders.includes('firstname') || normalizedHeaders.includes('lastname'));

  const firstNameIdx = hasHeader ? normalizedHeaders.indexOf('firstname') : 0;
  const lastNameIdx = hasHeader ? normalizedHeaders.indexOf('lastname') : 1;
  const emailIdx = hasHeader ? normalizedHeaders.indexOf('email') : 2;
  const roleIdx = hasHeader ? normalizedHeaders.indexOf('role') : 3;

  const dataLines = hasHeader ? rawLines.slice(1) : rawLines;
  const seenEmails = new Set<string>();
  const rows: CsvUserPreviewRow[] = [];
  const validUsers: ValidCsvUser[] = [];
  let errorCount = 0;

  dataLines.forEach((line, index) => {
    const cols = splitCsvLine(line);
    const rowNumber = hasHeader ? index + 2 : index + 1;
    const firstName = (firstNameIdx >= 0 ? cols[firstNameIdx] : '')?.trim() ?? '';
    const lastName = (lastNameIdx >= 0 ? cols[lastNameIdx] : '')?.trim() ?? '';
    const email = (emailIdx >= 0 ? cols[emailIdx] : '')?.trim().toLowerCase() ?? '';
    const rawRole = (roleIdx >= 0 ? cols[roleIdx] : '')?.trim().toLowerCase() ?? '';

    const errors: string[] = [];
    if (!firstName) errors.push('Missing firstName');
    if (!lastName) errors.push('Missing lastName');
    if (!email || !EMAIL_PATTERN.test(email)) {
      errors.push('Invalid email');
    } else if (seenEmails.has(email)) {
      errors.push('Duplicate email in CSV');
    }

    const resolvedRole = (rawRole || 'student') as CsvUserRole;
    if (rawRole && !ALLOWED_ROLES.has(resolvedRole)) {
      errors.push(`Invalid role "${rawRole}"`);
    }

    if (email && EMAIL_PATTERN.test(email)) {
      seenEmails.add(email);
    }

    const valid = errors.length === 0;
    if (!valid) {
      errorCount += 1;
    } else {
      validUsers.push({
        firstName,
        lastName,
        email,
        role: resolvedRole
      });
    }

    rows.push({
      rowNumber,
      firstName,
      lastName,
      email,
      role: ALLOWED_ROLES.has(resolvedRole) ? resolvedRole : 'student',
      valid,
      error: valid ? null : errors.join(', ')
    });
  });

  return { rows, validUsers, errorCount };
}
