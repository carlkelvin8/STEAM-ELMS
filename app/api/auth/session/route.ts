import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/sessionToken';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);

  if (!payload) {
    return NextResponse.json({ session: null });
  }

  try {
    const db = getSqliteDb();
    const row = db
      .prepare(
        `SELECT u.id, u.email, p.first_name, p.last_name, p.role
         FROM app_users u
         JOIN profiles p ON p.user_id = u.id
         WHERE u.id = ?`
      )
      .get(payload.userId) as
      | { id: string; email: string; first_name: string; last_name: string; role: string }
      | undefined;

    if (!row) {
      return NextResponse.json({ session: null });
    }

    const role =
      row.role === 'administrator' || row.role === 'instructor' ? row.role : 'student';

    return NextResponse.json({
      session: {
        access_token: 'http-only-session',
        token_type: 'bearer',
        user: {
          id: row.id,
          email: row.email,
          user_metadata: {
            first_name: row.first_name,
            last_name: row.last_name,
            role
          }
        }
      }
    });
  } catch {
    return NextResponse.json({ session: null });
  }
}
