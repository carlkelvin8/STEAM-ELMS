import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb, hashPassword } from '@/lib/sqliteDb';
import { getSessionCookieOptions, SESSION_COOKIE_NAME, signSessionToken } from '@/lib/sessionToken';

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const db = getSqliteDb();
  const profile = db
    .prepare(
      `SELECT first_name, last_name, display_name, role, biography, avatar_url, skills, timezone, created_at
       FROM profiles
       WHERE user_id = ?`
    )
    .get(auth.user.id) as
    | {
        first_name: string;
        last_name: string;
        display_name: string | null;
        role: string;
        biography: string | null;
        avatar_url: string | null;
        skills: string | null;
        timezone: string | null;
        created_at: string | null;
      }
    | undefined;

  let skills: string[] = [];
  if (profile?.skills) {
    try {
      const parsed = JSON.parse(profile.skills);
      if (Array.isArray(parsed)) skills = parsed.filter((s): s is string => typeof s === 'string');
    } catch {
      skills = [];
    }
  }

  const vrCount = (
    db.prepare('SELECT COUNT(*) as c FROM vr_worlds WHERE user_id = ?').get(auth.user.id) as
      | { c: number }
      | undefined
  )?.c ?? 0;
  const modelCount = (
    db.prepare('SELECT COUNT(*) as c FROM custom_3d_models WHERE user_id = ?').get(auth.user.id) as
      | { c: number }
      | undefined
  )?.c ?? 0;
  const enrollCount = (
    db.prepare('SELECT COUNT(*) as c FROM enrollments WHERE user_id = ?').get(auth.user.id) as
      | { c: number }
      | undefined
  )?.c ?? 0;

  return NextResponse.json({
    email: auth.user.email,
    firstName: profile?.first_name ?? '',
    lastName: profile?.last_name ?? '',
    displayName: profile?.display_name ?? '',
    role: profile?.role ?? auth.role,
    biography: profile?.biography ?? '',
    avatarUrl: profile?.avatar_url ?? null,
    skills,
    timezone: profile?.timezone ?? 'Australia/Sydney',
    createdAt: profile?.created_at ?? null,
    stats: {
      enrollments: enrollCount,
      vrWorlds: vrCount,
      customModels: modelCount
    }
  });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    firstName?: string;
    lastName?: string;
    biography?: string;
    avatarUrl?: string | null;
    skills?: string[];
    timezone?: string;
    newPassword?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const firstName = parsed.data.firstName?.trim();
  const lastName = parsed.data.lastName?.trim();
  const biography = (parsed.data.biography?.trim() ?? '').slice(0, 1000);
  const avatarUrl = parsed.data.avatarUrl;
  const skillsJson = Array.isArray(parsed.data.skills)
    ? JSON.stringify(parsed.data.skills.slice(0, 12).map((s) => String(s).slice(0, 40)))
    : undefined;
  const timezone = parsed.data.timezone?.trim().slice(0, 60);
  const newPassword = parsed.data.newPassword?.trim();

  if (!firstName || !lastName) {
    return NextResponse.json({ message: 'First and last name are required.' }, { status: 400 });
  }
  if (avatarUrl !== undefined && avatarUrl !== null) {
    if (
      typeof avatarUrl !== 'string' ||
      (avatarUrl.length > 0 &&
        ((!avatarUrl.startsWith('/uploads/') && !/^https?:\/\//i.test(avatarUrl)) ||
          avatarUrl.includes('..')))
    ) {
      return NextResponse.json({ message: 'Invalid avatar URL.' }, { status: 400 });
    }
  }
  if (newPassword && newPassword.length < 8) {
    return NextResponse.json(
      { message: 'New password must be at least 8 characters long.' },
      { status: 400 }
    );
  }

  const db = getSqliteDb();
  const now = new Date().toISOString();
  const displayName = `${firstName} ${lastName}`;

  if (avatarUrl !== undefined) {
    db.prepare(
      `UPDATE profiles
       SET first_name = ?, last_name = ?, display_name = ?, biography = ?, avatar_url = ?,
           skills = COALESCE(?, skills), timezone = COALESCE(?, timezone), updated_at = ?
       WHERE user_id = ?`
    ).run(firstName, lastName, displayName, biography, avatarUrl, skillsJson ?? null, timezone ?? null, now, auth.user.id);
  } else {
    db.prepare(
      `UPDATE profiles
       SET first_name = ?, last_name = ?, display_name = ?, biography = ?,
           skills = COALESCE(?, skills), timezone = COALESCE(?, timezone), updated_at = ?
       WHERE user_id = ?`
    ).run(firstName, lastName, displayName, biography, skillsJson ?? null, timezone ?? null, now, auth.user.id);
  }

  const meta = JSON.stringify({ first_name: firstName, last_name: lastName, role: auth.role });
  if (newPassword) {
    db.prepare(`UPDATE app_users SET password_hash = ?, user_metadata = ? WHERE id = ?`).run(
      hashPassword(newPassword),
      meta,
      auth.user.id
    );
  } else {
    db.prepare(`UPDATE app_users SET user_metadata = ? WHERE id = ?`).run(meta, auth.user.id);
  }

  const token = await signSessionToken({
    userId: auth.user.id,
    email: auth.user.email ?? '',
    role: auth.role,
    firstName,
    lastName,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  });

  const response = NextResponse.json({
    email: auth.user.email,
    firstName,
    lastName,
    displayName,
    biography
  });
  response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(7 * 24 * 60 * 60));

  return response;
}
