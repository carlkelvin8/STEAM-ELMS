import { NextResponse } from 'next/server';
import { getSqliteDb } from '@/lib/sqliteDb';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startedAt = Date.now();
  const useSqlite =
    process.env.USE_SQLITE === 'true' ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (useSqlite) {
    try {
      const db = getSqliteDb();
      const row = db.prepare('SELECT 1 AS ok').get() as { ok?: number } | undefined;
      if (row?.ok !== 1) {
        throw new Error('SQLite health probe returned unexpected result.');
      }
    } catch {
      return NextResponse.json(
        {
          status: 'degraded',
          service: 'steam-ccw-lms',
          database: 'sqlite',
          message: 'Database connectivity check failed.',
          timestamp: new Date().toISOString()
        },
        {
          status: 503,
          headers: { 'Cache-Control': 'no-store' }
        }
      );
    }
  }

  return NextResponse.json(
    {
      status: 'ok',
      service: 'steam-ccw-lms',
      database: useSqlite ? 'sqlite' : 'supabase',
      latencyMs: Date.now() - startedAt,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' }
    }
  );
}
