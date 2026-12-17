import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { parseJsonBody } from '@/lib/apiAuth';
import { logActivity } from '@/lib/activityLogger';
import {
  consumePasswordResetToken,
  createPasswordResetToken,
  sendResetEmail
} from '@/lib/passwordReset';
import { checkAuthActionRateLimit, getClientIp } from '@/lib/rateLimit';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/sessionToken';
import { getSqliteDb, hashPassword } from '@/lib/sqliteDb';

export async function POST(request: Request) {
  const parsed = await parseJsonBody<{ email?: string; password?: string; token?: string }>(request);
  if (parsed.error) return parsed.error;

  const { email, password, token: resetToken } = parsed.data;

  // Flow 1: Complete password reset using single-use email token
  if (resetToken && password) {
    try {
      const outcome = consumePasswordResetToken(resetToken, password);
      if (!outcome.ok) {
        return NextResponse.json({ message: outcome.reason }, { status: 400 });
      }
      logActivity({
        userId: outcome.userId,
        actorEmail: outcome.email,
        action: 'password_reset_completed',
        entityType: 'auth',
        entityId: outcome.userId,
        detail: 'Password reset completed via recovery token'
      });
      return NextResponse.json({ message: 'Password updated successfully.' });
    } catch {
      return NextResponse.json({ message: 'Unable to update password.' }, { status: 500 });
    }
  }

  // Flow 2: Update password while already signed in
  if (password) {
    if (password.length < 8) {
      return NextResponse.json({ message: 'Password must be at least 8 characters long.' }, { status: 400 });
    }
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifySessionToken(sessionToken);
    if (!session) {
      return NextResponse.json({ message: 'Sign in first or use a valid reset link to update your password.' }, { status: 401 });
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

  // Flow 3: Request password reset email
  const normalizedEmail = email?.trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return NextResponse.json({ message: 'A valid email address is required.' }, { status: 400 });
  }

  const clientIp = getClientIp(request);
  const ipRate = checkAuthActionRateLimit('reset_ip', clientIp, 10);
  const emailRate = checkAuthActionRateLimit('reset_email', normalizedEmail, 5);
  if (!ipRate.allowed || !emailRate.allowed) {
    const retryAfter = Math.max(ipRate.retryAfterSeconds, emailRate.retryAfterSeconds, 60);
    return NextResponse.json(
      { message: 'Too many password reset requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    );
  }

  const genericMessage = 'If an account exists for that email, a password reset link has been sent.';

  try {
    const db = getSqliteDb();
    const userRow = db
      .prepare(
        `SELECT u.id, u.email, p.first_name
         FROM app_users u
         LEFT JOIN profiles p ON p.user_id = u.id
         WHERE LOWER(u.email) = LOWER(?)`
      )
      .get(normalizedEmail) as { id: string; email: string; first_name?: string | null } | undefined;

    if (!userRow) {
      return NextResponse.json({ message: genericMessage });
    }

    const { token } = createPasswordResetToken(userRow.id);
    const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '');
    const origin =
      configuredSiteUrl ||
      (process.env.NODE_ENV === 'production'
        ? 'http://localhost:3000'
        : new URL(request.url).origin);
    const resetUrl = `${origin}/reset-password?type=recovery&token=${encodeURIComponent(token)}`;

    const delivery = await sendResetEmail({
      to: userRow.email,
      resetUrl,
      firstName: userRow.first_name ?? undefined
    });

    logActivity({
      userId: userRow.id,
      actorEmail: userRow.email,
      action: 'password_reset_requested',
      entityType: 'auth',
      entityId: userRow.id,
      detail: `Password reset link issued via ${delivery.provider}`
    });

    return NextResponse.json({
      message: genericMessage,
      ...(process.env.NODE_ENV !== 'production' && delivery.provider === 'console'
        ? { devResetUrl: resetUrl }
        : {})
    });
  } catch (err) {
    console.error('Password reset request failed:', err);
    return NextResponse.json(
      { message: 'Unable to send password reset email right now. Please try again later.' },
      { status: 500 }
    );
  }
}
