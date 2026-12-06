import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { createSqliteClient } from '@/lib/sqliteClientAdapter';

const ALLOWED_TABLES = new Set([
  'institutions',
  'profiles',
  'courses',
  'modules',
  'lessons',
  'assessments',
  'questions',
  'enrollments',
  'attempts',
  'answers',
  'analytics_events'
]);

const CONTENT_TABLES = new Set(['courses', 'modules', 'lessons', 'assessments', 'questions']);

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

  const isPublicRead = action === 'select' && table === 'courses';
  const isAnalyticsInsert = action === 'insert' && table === 'analytics_events';
  const auth = !isPublicRead && !isAnalyticsInsert ? await requireApiAuth() : null;
  if (auth?.error) return auth.error;

  const role = auth?.role ?? 'student';
  const userId = auth?.user?.id ?? '';
  const isMutation = action === 'insert' || action === 'update' || action === 'delete';

  // Role-based table & action enforcement
  if (table === 'analytics_events' && action === 'select' && role !== 'administrator') {
    return NextResponse.json({ message: 'Forbidden: administrator access required.' }, { status: 403 });
  }
  if (table === 'institutions' && isMutation && role !== 'administrator') {
    return NextResponse.json({ message: 'Forbidden: administrator access required.' }, { status: 403 });
  }
  if (CONTENT_TABLES.has(table) && isMutation && role !== 'instructor' && role !== 'administrator') {
    return NextResponse.json({ message: 'Forbidden: instructor or administrator access required.' }, { status: 403 });
  }
  if (table === 'questions' && action === 'select' && role === 'student') {
    return NextResponse.json({ message: 'Forbidden: students cannot query raw question answers.' }, { status: 403 });
  }
  if (table === 'profiles' && isMutation && role !== 'administrator') {
    if (action === 'delete' || action === 'insert') {
      return NextResponse.json({ message: 'Forbidden.' }, { status: 403 });
    }
    if (values && 'role' in values) {
      return NextResponse.json({ message: 'Forbidden: cannot modify role.' }, { status: 403 });
    }
  }
  if ((table === 'attempts' || table === 'answers') && (action === 'update' || action === 'delete') && role === 'student') {
    return NextResponse.json({ message: 'Forbidden: students cannot modify graded attempts.' }, { status: 403 });
  }

  const client = createSqliteClient();
  let query = client.from(table);

  if (action === 'select') {
    query = query.select(columns ?? '*');
  } else if (action === 'insert') {
    query = query.insert(rows ?? []);
  } else if (action === 'update') {
    query = query.update(values ?? {});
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

  // Row-level scoping for unauthenticated reads and student sessions
  if (!auth && table === 'courses') {
    query = query.eq('status', 'published');
  } else if (auth && role === 'student') {
    if (table === 'profiles') {
      query = query.eq('id', userId);
    } else if (table === 'enrollments' || table === 'attempts') {
      query = query.eq('user_id', userId);
    } else if (table === 'courses' || table === 'assessments') {
      query = query.eq('status', 'published');
    } else if (table === 'lessons') {
      query = query.eq('published', true);
    }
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

  return NextResponse.json(result);
}
