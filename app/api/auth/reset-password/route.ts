import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { parseJsonBody } from '@/lib/apiAuth';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/sessionToken';
import { getSqliteDb, hashPassword } from '@/lib/sqliteDb';

export async function POST(request: Request) {
  const parsed = await parseJsonBody<{ email?: string; password?: string }>(request);
  if (parsed.error) return parsed.error;

  const { email, password } = parsed.data;

  if (password) {
    if (password.length < 8) {
      return NextResponse.json({ message: 'Password must be at least 8 characters long.' }, { status: 400 });
    }
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifySessionToken(token);
    if (!session) {
      return NextResponse.json({ message: 'Sign in first to update your password locally.' }, { status: 401 });
    }
    try {
      const db = getSqliteDb();
      const result = db
        .prepare('UPDATE app_users SET password_hash = ? WHERE id = ?')
        .run(hashPassword(password), session.userId);
      const changes = Number((result as { changes?: number | bigint }).changes ?? 0);
      if (changes === 0) {
        return NextResponse.json({ message: 'Account not found.' }, { status: 404 });
      }
      return NextResponse.json({ message: 'Password updated.' });
    } catch {
      return NextResponse.json({ message: 'Unable to update password.' }, { status: 500 });
    }
  }

  if (!email) {
    return NextResponse.json({ message: 'Email is required.' }, { status: 400 });
  }

  return NextResponse.json({
    message: 'Local SQLite mode: password reset link logged. Use your existing credentials or update while signed in.'
  });
}
