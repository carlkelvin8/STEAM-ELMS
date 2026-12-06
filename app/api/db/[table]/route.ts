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

  // Require auth for mutations (except analytics_events) and private reads
  const isPublicRead = action === 'select' && table === 'courses';
  const isAnalyticsInsert = action === 'insert' && table === 'analytics_events';
  if (!isPublicRead && !isAnalyticsInsert) {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;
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

  if (orderBy?.col) {
    query = query.order(orderBy.col, { ascending: orderBy.ascending ?? true });
  }
  if (typeof limitVal === 'number') {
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
