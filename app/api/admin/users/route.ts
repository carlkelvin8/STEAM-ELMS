import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb, hashPassword } from '@/lib/sqliteDb';

export async function GET() {
  const auth = await requireApiAuth(['administrator']);
  if (auth.error) return auth.error;

  try {
    const db = getSqliteDb();
    const rows = db
      .prepare(
        `SELECT
           p.id AS profile_id,
           u.id AS user_id,
           u.email,
           p.first_name,
           p.last_name,
           p.display_name,
           p.role,
           p.avatar_url,
           u.last_seen_at,
           u.created_at
         FROM app_users u
         LEFT JOIN profiles p ON p.user_id = u.id
         ORDER BY u.created_at DESC`
      )
      .all() as Array<{
      profile_id: string | null;
      user_id: string;
      email: string;
      first_name: string | null;
      last_name: string | null;
      display_name: string | null;
      role: string | null;
      avatar_url: string | null;
      last_seen_at: string | null;
      created_at: string;
    }>;

    return NextResponse.json(
      rows.map((row) => ({
        id: row.user_id,
        name:
          row.display_name ||
          `${row.first_name ?? ''} ${row.last_name ?? ''}`.trim() ||
          row.email,
        firstName: row.first_name ?? '',
        lastName: row.last_name ?? '',
        email: row.email,
        avatarUrl: row.avatar_url ?? null,
        role:
          row.role === 'administrator' || row.role === 'instructor'
            ? row.role
            : 'student',
        status: 'active' as const,
        lastLogin: row.last_seen_at ?? row.created_at
      }))
    );
  } catch {
    return NextResponse.json({ message: 'Unable to load user directory.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(['administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    email?: string;
    firstName?: string;
    lastName?: string;
    role?: 'student' | 'instructor' | 'administrator';
    password?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const { email, firstName, lastName, role = 'student', password } = parsed.data;
  const normalizedEmail = email?.trim().toLowerCase();
  if (!normalizedEmail || !firstName?.trim() || !lastName?.trim()) {
    return NextResponse.json(
      { message: 'Email, first name, and last name are required.' },
      { status: 400 }
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return NextResponse.json({ message: 'Please enter a valid email address.' }, { status: 400 });
  }
  const trimmedPassword = password?.trim();
  if (trimmedPassword && trimmedPassword.length < 8) {
    return NextResponse.json(
      { message: 'Password must be at least 8 characters long.' },
      { status: 400 }
    );
  }

  try {
    const db = getSqliteDb();
    const existing = db
      .prepare('SELECT id FROM app_users WHERE LOWER(email) = LOWER(?)')
      .get(normalizedEmail);
    if (existing) {
      return NextResponse.json(
        { message: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const displayName = `${firstName.trim()} ${lastName.trim()}`;
    const safeRole =
      role === 'administrator' || role === 'instructor' ? role : 'student';
    const passwordHash = hashPassword(password?.trim() || 'Password123!');

    db.exec('BEGIN');
    try {
      db.prepare(
        `INSERT INTO app_users (id, email, password_hash, user_metadata, created_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        normalizedEmail,
        passwordHash,
        JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          role: safeRole
        }),
        now,
        now
      );

      db.prepare(
        `INSERT INTO profiles (id, user_id, first_name, last_name, display_name, role, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        userId,
        firstName.trim(),
        lastName.trim(),
        displayName,
        safeRole,
        now,
        now
      );

      db.exec('COMMIT');
    } catch (txError) {
      db.exec('ROLLBACK');
      throw txError;
    }

    return NextResponse.json(
      {
        id: userId,
        name: displayName,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: normalizedEmail,
        role: safeRole,
        status: 'active',
        lastLogin: now
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ message: 'Unable to create user account.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(['administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    id?: string;
    firstName?: string;
    lastName?: string;
    role?: 'student' | 'instructor' | 'administrator';
  }>(request);
  if (parsed.error) return parsed.error;

  const { id, firstName, lastName, role } = parsed.data;
  if (!id) {
    return NextResponse.json({ message: 'User id is required.' }, { status: 400 });
  }

  try {
    const db = getSqliteDb();
    const profile = db
      .prepare('SELECT first_name, last_name, role FROM profiles WHERE user_id = ?')
      .get(id) as
      | { first_name: string; last_name: string; role: string }
      | undefined;

    if (!profile) {
      return NextResponse.json({ message: 'User profile not found.' }, { status: 404 });
    }

    const nextFirst = firstName?.trim() || profile.first_name;
    const nextLast = lastName?.trim() || profile.last_name;
    const nextRole =
      role === 'administrator' || role === 'instructor' || role === 'student'
        ? role
        : profile.role;
    if (id === auth.user.id && nextRole !== 'administrator') {
      return NextResponse.json(
        { message: 'You cannot demote your own active administrator account.' },
        { status: 400 }
      );
    }
    const displayName = `${nextFirst} ${nextLast}`.trim();
    const now = new Date().toISOString();

    db.exec('BEGIN');
    try {
      db.prepare(
        `UPDATE profiles
         SET first_name = ?, last_name = ?, display_name = ?, role = ?, updated_at = ?
         WHERE user_id = ?`
      ).run(nextFirst, nextLast, displayName, nextRole, now, id);

      db.prepare(`UPDATE app_users SET user_metadata = ? WHERE id = ?`).run(
        JSON.stringify({ first_name: nextFirst, last_name: nextLast, role: nextRole }),
        id
      );

      db.exec('COMMIT');
    } catch (txError) {
      db.exec('ROLLBACK');
      throw txError;
    }

    return NextResponse.json({
      id,
      name: displayName,
      firstName: nextFirst,
      lastName: nextLast,
      role: nextRole
    });
  } catch {
    return NextResponse.json({ message: 'Unable to update user account.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(['administrator']);
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'User id is required.' }, { status: 400 });
  }
  if (id === auth.user.id) {
    return NextResponse.json(
      { message: 'You cannot delete your own active administrator account.' },
      { status: 400 }
    );
  }

  try {
    const db = getSqliteDb();
    const result = db.prepare('DELETE FROM app_users WHERE id = ?').run(id);
    const changes = Number((result as { changes?: number | bigint }).changes ?? 0);
    if (changes === 0) {
      return NextResponse.json({ message: 'User not found.' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch {
    return NextResponse.json({ message: 'Unable to delete user account.' }, { status: 500 });
  }
}
