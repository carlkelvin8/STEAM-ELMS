import { NextResponse } from 'next/server';
import { parseJsonBody } from '@/lib/apiAuth';
import { getSqliteDb, verifyPassword } from '@/lib/sqliteDb';
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
  type SessionPayload
} from '@/lib/sessionToken';
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  getClientIp,
  recordFailedLogin
} from '@/lib/rateLimit';
import { logActivity } from '@/lib/activityLogger';

export async function POST(request: Request) {
  const parsed = await parseJsonBody<{ email?: string; password?: string }>(request);
  if (parsed.error) return parsed.error;

  const email = parsed.data.email?.trim().toLowerCase();
  const password = parsed.data.password ?? '';

  if (!email || !password) {
    return NextResponse.json({ message: 'Email and password are required.' }, { status: 400 });
  }

  const clientIp = getClientIp(request);
  const rateCheck = checkLoginRateLimit(clientIp, email);
  if (!rateCheck.allowed) {
    const minutes = Math.max(1, Math.ceil(rateCheck.retryAfterSeconds / 60));
    logActivity({
      userId: null,
      actorEmail: email,
      action: 'signin_rate_limited',
      entityType: 'auth',
      entityId: clientIp,
      detail: `Blocked sign-in attempt after too many failures (retry in ${rateCheck.retryAfterSeconds}s)`
    });
    return NextResponse.json(
      {
        message: `Too many failed sign-in attempts. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateCheck.retryAfterSeconds)
        }
      }
    );
  }

  const db = getSqliteDb();
  const userRow = db
    .prepare('SELECT id, email, password_hash, user_metadata FROM app_users WHERE LOWER(email) = LOWER(?)')
    .get(email) as
    | { id: string; email: string; password_hash: string; user_metadata: string | null }
    | undefined;

  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    recordFailedLogin(clientIp, email);
    return NextResponse.json({ message: 'Invalid email or password.' }, { status: 401 });
  }

  clearLoginRateLimit(clientIp, email);

  const profileRow = db
    .prepare('SELECT first_name, last_name, role FROM profiles WHERE user_id = ?')
    .get(userRow.id) as { first_name: string; last_name: string; role: string } | undefined;

  let meta: Record<string, unknown> = {};
  if (userRow.user_metadata) {
    try {
      meta = JSON.parse(userRow.user_metadata) as Record<string, unknown>;
    } catch {
      meta = {};
    }
  }

  const rawRole = profileRow?.role ?? (meta.role as string | undefined) ?? 'student';
  const role: SessionPayload['role'] =
    rawRole === 'administrator' || rawRole === 'instructor' ? rawRole : 'student';
  const firstName = profileRow?.first_name ?? (meta.first_name as string | undefined) ?? '';
  const lastName = profileRow?.last_name ?? (meta.last_name as string | undefined) ?? '';

  db.prepare('UPDATE app_users SET last_seen_at = ? WHERE id = ?').run(new Date().toISOString(), userRow.id);
  logActivity({
    userId: userRow.id,
    actorEmail: userRow.email,
    action: 'signin',
    entityType: 'auth',
    entityId: userRow.id,
    detail: `Signed in as ${role}`
  });

  const payload: SessionPayload = {
    userId: userRow.id,
    email: userRow.email,
    role,
    firstName,
    lastName,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  };

  const token = await signSessionToken(payload);

  const user = {
    id: userRow.id,
    email: userRow.email,
    user_metadata: {
      first_name: firstName,
      last_name: lastName,
      role
    }
  };

  const session = {
    access_token: 'http-only-session',
    token_type: 'bearer',
    user
  };

  const response = NextResponse.json({ user, session });
  response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(7 * 24 * 60 * 60));

  return response;
}
