import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { logActivity } from '@/lib/activityLogger';
import { getSqliteDb, hashPassword } from '@/lib/sqliteDb';
import type { CsvUserRole } from '@/lib/csvUserImport';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const auth = await requireApiAuth(['administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    users?: Array<{
      firstName?: string;
      lastName?: string;
      email?: string;
      role?: string;
    }>;
    defaultPassword?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const incoming = parsed.data.users;
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return NextResponse.json({ message: 'Provide at least one user row to import.' }, { status: 400 });
  }
  if (incoming.length > 500) {
    return NextResponse.json({ message: 'Maximum 500 users can be imported per batch.' }, { status: 400 });
  }

  const rawPassword = parsed.data.defaultPassword?.trim() || 'Password123!';
  if (rawPassword.length < 8) {
    return NextResponse.json({ message: 'Default password must be at least 8 characters.' }, { status: 400 });
  }

  try {
    const db = getSqliteDb();
    const existingRows = db.prepare('SELECT email FROM app_users').all() as Array<{ email: string }>;
    const existingEmails = new Set(existingRows.map((row) => row.email.toLowerCase()));

    const passwordHash = hashPassword(rawPassword);
    const now = new Date().toISOString();
    const createdUsers: Array<{
      id: string;
      name: string;
      firstName: string;
      lastName: string;
      email: string;
      role: CsvUserRole;
      status: 'active';
      lastLogin: string;
    }> = [];
    const skippedEmails: string[] = [];

    db.exec('BEGIN');
    try {
      const insertAppUser = db.prepare(
        `INSERT INTO app_users (id, email, password_hash, user_metadata, created_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      const insertProfile = db.prepare(
        `INSERT INTO profiles (id, user_id, first_name, last_name, display_name, role, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );

      for (const item of incoming) {
        const firstName = item.firstName?.trim() ?? '';
        const lastName = item.lastName?.trim() ?? '';
        const email = item.email?.trim().toLowerCase() ?? '';
        const rawRole = item.role?.trim().toLowerCase();
        const safeRole: CsvUserRole =
          rawRole === 'administrator' || rawRole === 'instructor' ? rawRole : 'student';

        if (!firstName || !lastName || !EMAIL_PATTERN.test(email)) {
          if (email) skippedEmails.push(email);
          continue;
        }
        if (existingEmails.has(email)) {
          skippedEmails.push(email);
          continue;
        }

        existingEmails.add(email);
        const userId = crypto.randomUUID();
        const displayName = `${firstName} ${lastName}`;

        insertAppUser.run(
          userId,
          email,
          passwordHash,
          JSON.stringify({
            first_name: firstName,
            last_name: lastName,
            role: safeRole
          }),
          now,
          now
        );

        insertProfile.run(
          crypto.randomUUID(),
          userId,
          firstName,
          lastName,
          displayName,
          safeRole,
          now,
          now
        );

        createdUsers.push({
          id: userId,
          name: displayName,
          firstName,
          lastName,
          email,
          role: safeRole,
          status: 'active',
          lastLogin: now
        });
      }

      db.exec('COMMIT');
    } catch (txError) {
      db.exec('ROLLBACK');
      throw txError;
    }

    logActivity({
      userId: auth.user.id,
      actorEmail: auth.user.email ?? '',
      action: 'user_created',
      entityType: 'app_users',
      detail: `Bulk imported ${createdUsers.length} user(s) via CSV (${skippedEmails.length} skipped)`
    });

    return NextResponse.json(
      {
        createdCount: createdUsers.length,
        skippedCount: skippedEmails.length,
        skippedEmails,
        createdUsers
      },
      { status: createdUsers.length > 0 ? 201 : 200 }
    );
  } catch {
    return NextResponse.json({ message: 'Unable to complete bulk user import.' }, { status: 500 });
  }
}
