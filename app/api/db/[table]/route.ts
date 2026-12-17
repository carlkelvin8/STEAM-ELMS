import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { checkAnalyticsRateLimit, getClientIp } from '@/lib/rateLimit';
import { createSqliteClient } from '@/lib/sqliteClientAdapter';
import { getSqliteDb } from '@/lib/sqliteDb';

const MAX_ANALYTICS_ROWS_PER_REQUEST = 10;
const MAX_ANALYTICS_PAYLOAD_BYTES = 8 * 1024;
const EDITABLE_PROFILE_FIELDS = new Set([
  'first_name',
  'last_name',
  'display_name',
  'timezone',
  'locale',
  'biography',
  'avatar_url',
  'skills'
]);
const STUDENT_EDITABLE_ENROLLMENT_FIELDS = new Set(['progress', 'status', 'completed_at']);
const STUDENT_INSERTABLE_ENROLLMENT_FIELDS = new Set(['course_id', 'enrolled_at']);
const SQL_IDENT_RE = /^[a-zA-Z0-9_]+$/;

const ALLOWED_TABLES = new Set([
  'institutions',
  'profiles',
  'courses',
  'modules',
  'lessons',
  'assessments',
  'questions',
  'enrollments',
  'progress_tracking',
  'attempts',
  'answers',
  'analytics_events'
]);

const CONTENT_TABLES = new Set(['courses', 'modules', 'lessons', 'assessments', 'questions']);

function hasOnlyAllowedKeys(obj: Record<string, unknown>, allowed: Set<string>): boolean {
  const keys = Object.keys(obj);
  return keys.length > 0 && keys.every((key) => allowed.has(key.toLowerCase()));
}

function normalizeRecordKeys(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k.toLowerCase()] = v;
  }
  return out;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ table: string }> }
) {
  const { table } = await context.params;
  if (!ALLOWED_TABLES.has(table)) {
    return NextResponse.json({ message: 'Table not allowed.' }, { status: 400 });
  }

  const parsed = await parseJsonBody<{
    action: 'select' | 'insert' | 'update' | 'delete';
    columns?: string;
    rows?: Record<string, unknown> | Record<string, unknown>[];
    values?: Record<string, unknown>;
    filters?: Array<{ type: 'eq' | 'contains'; col: string; val: unknown }>;
    orderBy?: { col: string; ascending?: boolean } | null;
    limitVal?: number | null;
    singleMode?: 'none' | 'single' | 'maybeSingle';
  }>(request);
  if (parsed.error) return parsed.error;

  const { action, columns, rows, values, filters, orderBy, limitVal, singleMode } = parsed.data;

  // Validate identifiers early so malformed inputs return 400 instead of throwing 500
  if (columns && columns.trim() !== '*') {
    const colList = columns.split(',').map((c) => c.trim());
    if (colList.some((c) => !SQL_IDENT_RE.test(c))) {
      return NextResponse.json({ message: 'Invalid column name.' }, { status: 400 });
    }
  }
  if (orderBy?.col && !SQL_IDENT_RE.test(orderBy.col)) {
    return NextResponse.json({ message: 'Invalid order column.' }, { status: 400 });
  }
  if (filters !== undefined) {
    if (!Array.isArray(filters)) {
      return NextResponse.json({ message: 'Invalid filters payload.' }, { status: 400 });
    }
    for (const f of filters) {
      if (!f || typeof f !== 'object' || typeof f.col !== 'string' || !SQL_IDENT_RE.test(f.col)) {
        return NextResponse.json({ message: 'Invalid filter specification.' }, { status: 400 });
      }
    }
  }

  const isPublicRead = action === 'select' && table === 'courses';
  const isAnalyticsInsert = action === 'insert' && table === 'analytics_events';
  const auth = !isPublicRead && !isAnalyticsInsert ? await requireApiAuth() : null;
  if (auth?.error) return auth.error;

  const role = auth?.role ?? 'student';
  const userId = auth?.user?.id ?? '';
  const isMutation = action === 'insert' || action === 'update' || action === 'delete';

  // Role-based table & action enforcement
  if (table === 'analytics_events' && !isAnalyticsInsert && role !== 'administrator') {
    return NextResponse.json({ message: 'Forbidden: administrator access required.' }, { status: 403 });
  }
  if (isAnalyticsInsert) {
    const rowList = Array.isArray(rows) ? rows : rows ? [rows] : [];
    if (rowList.length === 0) {
      return NextResponse.json({ message: 'At least one analytics event is required.' }, { status: 400 });
    }
    if (rowList.length > MAX_ANALYTICS_ROWS_PER_REQUEST) {
      return NextResponse.json(
        { message: `Too many analytics events in one request (max ${MAX_ANALYTICS_ROWS_PER_REQUEST}).` },
        { status: 413 }
      );
    }
    const serializedSize = Buffer.byteLength(JSON.stringify(rowList), 'utf8');
    if (serializedSize > MAX_ANALYTICS_PAYLOAD_BYTES) {
      return NextResponse.json(
        { message: 'Analytics payload exceeds 8 KB limit.' },
        { status: 413 }
      );
    }
    const rate = checkAnalyticsRateLimit(getClientIp(request), rowList.length);
    if (!rate.allowed) {
      return NextResponse.json(
        { message: 'Analytics rate limit exceeded. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }
  }
  if (table === 'institutions' && isMutation && role !== 'administrator') {
    return NextResponse.json({ message: 'Forbidden: administrator access required.' }, { status: 403 });
  }
  // Content tables must be mutated via ownership-checked /api/lms/* routes (or by administrators)
  if (CONTENT_TABLES.has(table) && isMutation && role !== 'administrator') {
    return NextResponse.json(
      { message: 'Forbidden: use dedicated /api/lms endpoints for content mutations.' },
      { status: 403 }
    );
  }
  if (table === 'questions' && action === 'select' && role === 'student') {
    return NextResponse.json({ message: 'Forbidden: students cannot query raw question answers.' }, { status: 403 });
  }
  if (table === 'answers' && role === 'student') {
    return NextResponse.json({ message: 'Forbidden: students cannot query or modify raw answers.' }, { status: 403 });
  }
  if (table === 'attempts' && isMutation && role !== 'administrator') {
    return NextResponse.json(
      { message: 'Forbidden: use /api/lms/attempts to submit or grade attempts.' },
      { status: 403 }
    );
  }
  if (table === 'answers' && isMutation && role !== 'administrator') {
    return NextResponse.json({ message: 'Forbidden: administrator access required.' }, { status: 403 });
  }
  if (table === 'profiles' && isMutation && role !== 'administrator') {
    if (action === 'delete' || action === 'insert') {
      return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });
    }
    if (!values || typeof values !== 'object' || !hasOnlyAllowedKeys(values, EDITABLE_PROFILE_FIELDS)) {
      return NextResponse.json(
        { message: 'Forbidden: cannot modify protected profile fields.' },
        { status: 403 }
      );
    }
  }

  let effectiveRows = rows;
  let effectiveValues = values;

  if (table === 'profiles' && action === 'update' && values && role !== 'administrator') {
    effectiveValues = normalizeRecordKeys(values);
  }

  // Enforce strict student rules on enrollments & progress_tracking
  if (table === 'enrollments' && isMutation && role !== 'administrator') {
    if (action === 'delete') {
      return NextResponse.json({ message: 'Forbidden: cannot delete enrollments directly.' }, { status: 403 });
    }
    if (action === 'insert') {
      if (role !== 'student') {
        return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });
      }
      const rowList = Array.isArray(rows) ? rows : rows ? [rows] : [];
      if (rowList.length !== 1 || !rowList[0] || typeof rowList[0] !== 'object') {
        return NextResponse.json({ message: 'Single enrollment record required.' }, { status: 400 });
      }
      const normalized = normalizeRecordKeys(rowList[0]);
      const courseId = typeof normalized.course_id === 'string' ? normalized.course_id.trim() : '';
      if (!courseId) {
        return NextResponse.json({ message: 'course_id is required.' }, { status: 400 });
      }
      const db = getSqliteDb();
      const courseRow = db
        .prepare(`SELECT id, status FROM courses WHERE id = ?`)
        .get(courseId) as { id: string; status: string } | undefined;
      if (!courseRow || courseRow.status !== 'published') {
        return NextResponse.json({ message: 'Course is not available for enrollment.' }, { status: 404 });
      }
      const sanitizedInsert: Record<string, unknown> = {
        user_id: userId,
        course_id: courseId,
        status: 'active',
        progress: 0,
        enrolled_at:
          typeof normalized.enrolled_at === 'string' && STUDENT_INSERTABLE_ENROLLMENT_FIELDS.has('enrolled_at')
            ? normalized.enrolled_at
            : new Date().toISOString()
      };
      effectiveRows = sanitizedInsert;
    } else if (action === 'update') {
      if (role !== 'student') {
        return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });
      }
      if (!values || typeof values !== 'object' || !hasOnlyAllowedKeys(values, STUDENT_EDITABLE_ENROLLMENT_FIELDS)) {
        return NextResponse.json(
          { message: 'Forbidden: cannot modify protected enrollment fields.' },
          { status: 403 }
        );
      }
      const normalized = normalizeRecordKeys(values);
      if (normalized.progress !== undefined) {
        const p = Number(normalized.progress);
        if (!Number.isFinite(p) || p < 0 || p > 100) {
          return NextResponse.json({ message: 'Invalid progress value.' }, { status: 400 });
        }
        normalized.progress = Math.round(p);
      }
      if (normalized.status !== undefined && normalized.status !== 'active' && normalized.status !== 'completed') {
        return NextResponse.json({ message: 'Invalid enrollment status.' }, { status: 400 });
      }
      effectiveValues = normalized;
    }
  }

  if (table === 'progress_tracking' && auth && role === 'student') {
    const db = getSqliteDb();
    const myEnrollments = db
      .prepare('SELECT id FROM enrollments WHERE user_id = ?')
      .all(userId) as Array<{ id: string }>;
    const myEnrollmentIds = new Set(myEnrollments.map((e) => e.id));

    if (action === 'delete') {
      return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });
    }
    if (action === 'insert') {
      const rowList = Array.isArray(rows) ? rows : rows ? [rows] : [];
      if (rowList.length === 0 || rowList.length > 20) {
        return NextResponse.json({ message: 'Invalid progress_tracking payload.' }, { status: 400 });
      }
      const sanitizedRows: Record<string, unknown>[] = [];
      for (const rawRow of rowList) {
        if (!rawRow || typeof rawRow !== 'object') {
          return NextResponse.json({ message: 'Invalid progress_tracking row.' }, { status: 400 });
        }
        const normalized = normalizeRecordKeys(rawRow);
        const enrollmentId = typeof normalized.enrollment_id === 'string' ? normalized.enrollment_id : '';
        const lessonId = typeof normalized.lesson_id === 'string' ? normalized.lesson_id : '';
        if (!enrollmentId || !lessonId || !myEnrollmentIds.has(enrollmentId)) {
          return NextResponse.json({ message: 'Forbidden: invalid enrollment for progress tracking.' }, { status: 403 });
        }
        sanitizedRows.push({
          enrollment_id: enrollmentId,
          lesson_id: lessonId,
          completed: Boolean(normalized.completed),
          completed_at: Boolean(normalized.completed) ? new Date().toISOString() : null
        });
      }
      effectiveRows = sanitizedRows;
    } else if (action === 'update') {
      if (!values || typeof values !== 'object') {
        return NextResponse.json({ message: 'Invalid progress_tracking update.' }, { status: 400 });
      }
      const enrollmentFilter = Array.isArray(filters)
        ? filters.find((f) => f.type === 'eq' && f.col.toLowerCase() === 'enrollment_id')
        : undefined;
      if (!enrollmentFilter || typeof enrollmentFilter.val !== 'string' || !myEnrollmentIds.has(enrollmentFilter.val)) {
        return NextResponse.json({ message: 'Forbidden: enrollment_id filter required.' }, { status: 403 });
      }
      const normalized = normalizeRecordKeys(values);
      effectiveValues = {
        completed: Boolean(normalized.completed),
        completed_at: Boolean(normalized.completed) ? new Date().toISOString() : null
      };
    } else if (action === 'select') {
      if (myEnrollmentIds.size === 0) {
        return NextResponse.json({ data: singleMode === 'maybeSingle' ? null : [], error: null });
      }
    }
  }

  // Prevent unscoped DELETE without filters for non-admins
  if (action === 'delete' && role !== 'administrator' && (!Array.isArray(filters) || filters.length === 0)) {
    return NextResponse.json({ message: 'Forbidden: unscoped delete is not permitted.' }, { status: 403 });
  }

  const client = createSqliteClient();
  let query = client.from(table);

  if (action === 'select') {
    query = query.select(columns ?? '*');
  } else if (action === 'insert') {
    query = query.insert(effectiveRows ?? []);
  } else if (action === 'update') {
    query = query.update(effectiveValues ?? {});
  } else if (action === 'delete') {
    query = query.delete();
  } else {
    return NextResponse.json({ message: 'Unsupported action.' }, { status: 400 });
  }

  if (Array.isArray(filters)) {
    for (const f of filters) {
      if (f.type === 'eq') {
        query = query.eq(f.col, f.val);
      } else if (f.type === 'contains' && f.val && typeof f.val === 'object') {
        query = query.contains(f.col, f.val as Record<string, unknown>);
      }
    }
  }

  // Row-level scoping for unauthenticated reads, student sessions, and non-admin profile updates
  if (!auth && table === 'courses') {
    query = query.eq('status', 'published');
  } else if (auth && role === 'student') {
    if (table === 'profiles') {
      query = query.eq('user_id', userId);
    } else if (table === 'enrollments' || table === 'attempts') {
      query = query.eq('user_id', userId);
    } else if (table === 'courses' || table === 'assessments') {
      query = query.eq('status', 'published');
    } else if (table === 'lessons') {
      query = query.eq('published', true);
    }
  } else if (auth && role === 'instructor' && table === 'profiles' && action === 'update') {
    query = query.eq('user_id', userId);
  }

  if (orderBy?.col) {
    query = query.order(orderBy.col, { ascending: orderBy.ascending ?? true });
  }
  if (typeof limitVal === 'number') {
    if (!Number.isInteger(limitVal) || limitVal < 1 || limitVal > 500) {
      return NextResponse.json({ message: 'Invalid limit value.' }, { status: 400 });
    }
    query = query.limit(limitVal);
  }
  if (singleMode === 'single') {
    query = query.single();
  } else if (singleMode === 'maybeSingle') {
    query = query.maybeSingle();
  }

  const result = await query;
  if (result.error) {
    return NextResponse.json({ message: result.error.message }, { status: 400 });
  }

  // Filter student progress_tracking select results to only their own enrollments
  if (table === 'progress_tracking' && action === 'select' && auth && role === 'student' && Array.isArray(result.data)) {
    const db = getSqliteDb();
    const myIds = new Set(
      (db.prepare('SELECT id FROM enrollments WHERE user_id = ?').all(userId) as Array<{ id: string }>).map(
        (e) => e.id
      )
    );
    return NextResponse.json({
      ...result,
      data: (result.data as Array<{ enrollment_id?: string }>).filter(
        (row) => typeof row.enrollment_id === 'string' && myIds.has(row.enrollment_id)
      )
    });
  }

  // Filter student modules select results to published courses only
  if (table === 'modules' && action === 'select' && auth && role === 'student' && Array.isArray(result.data)) {
    const db = getSqliteDb();
    const pubIds = new Set(
      (db.prepare(`SELECT id FROM courses WHERE status = 'published'`).all() as Array<{ id: string }>).map(
        (c) => c.id
      )
    );
    return NextResponse.json({
      ...result,
      data: (result.data as Array<{ course_id?: string }>).filter(
        (row) => typeof row.course_id === 'string' && pubIds.has(row.course_id)
      )
    });
  }

  return NextResponse.json(result);
}
