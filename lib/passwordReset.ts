import crypto from 'node:crypto';
import { getSqliteDb, hashPassword } from './sqliteDb.ts';

export const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

function ensureResetTokensTable() {
  const db = getSqliteDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
  `);
  return db;
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

/**
 * Generates a single-use, 30-minute password reset token and stores only its SHA-256 hash.
 */
export function createPasswordResetToken(
  userId: string,
  nowMs = Date.now()
): { token: string; expiresAt: string } {
  const db = ensureResetTokensTable();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  const createdAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + RESET_TOKEN_TTL_MS).toISOString();

  // Invalidate any previous unused tokens for this user
  db.prepare('DELETE FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL').run(userId);

  db.prepare(
    `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, created_at)
     VALUES (?, ?, ?, ?, NULL, ?)`
  ).run(crypto.randomUUID(), userId, tokenHash, expiresAt, createdAt);

  return { token: rawToken, expiresAt };
}

export type ConsumeResetResult =
  | { ok: true; userId: string; email: string }
  | { ok: false; reason: string };

/**
 * Verifies a raw reset token, updates the user's password hash, and marks the token as consumed.
 */
export function consumePasswordResetToken(
  rawToken: string,
  newPassword: string,
  nowMs = Date.now()
): ConsumeResetResult {
  const trimmed = rawToken.trim();
  if (!trimmed || trimmed.length < 32) {
    return { ok: false, reason: 'Invalid or expired password reset link.' };
  }
  if (newPassword.length < 8) {
    return { ok: false, reason: 'Password must be at least 8 characters long.' };
  }

  const db = ensureResetTokensTable();
  const tokenHash = hashResetToken(trimmed);
  const row = db
    .prepare(
      `SELECT t.id, t.user_id, t.expires_at, t.used_at, u.email
       FROM password_reset_tokens t
       JOIN app_users u ON u.id = t.user_id
       WHERE t.token_hash = ?`
    )
    .get(tokenHash) as
    | { id: string; user_id: string; expires_at: string; used_at: string | null; email: string }
    | undefined;

  if (!row || row.used_at) {
    return { ok: false, reason: 'Invalid or already used password reset link.' };
  }

  if (nowMs > new Date(row.expires_at).getTime()) {
    return { ok: false, reason: 'This password reset link has expired. Please request a new one.' };
  }

  const usedAt = new Date(nowMs).toISOString();
  const nextHash = hashPassword(newPassword);

  db.exec('BEGIN');
  try {
    const consumeRes = db
      .prepare('UPDATE password_reset_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL')
      .run(usedAt, row.id) as { changes?: number | bigint };
    if (Number(consumeRes.changes ?? 0) === 0) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'Invalid or already used password reset link.' };
    }
    db.prepare('UPDATE app_users SET password_hash = ? WHERE id = ?').run(nextHash, row.user_id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { ok: true, userId: row.user_id, email: row.email };
}

export interface SendResetEmailResult {
  delivered: boolean;
  provider: 'resend' | 'console';
}

/**
 * Sends a password reset email via Resend API when RESEND_API_KEY is configured,
 * or logs the reset link cleanly in local development.
 */
export async function sendResetEmail(params: {
  to: string;
  resetUrl: string;
  firstName?: string;
}): Promise<SendResetEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || 'STEAM-CCW Learning Platform <onboarding@resend.dev>';

  if (!apiKey) {
    console.info(`[STEAM-CCW Password Reset] Link for ${params.to}: ${params.resetUrl}`);
    return { delivered: false, provider: 'console' };
  }

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  const safeGreetingHtml = params.firstName ? `Hi ${escapeHtml(params.firstName)},` : 'Hello,';
  const safeResetUrlHtml = escapeHtml(params.resetUrl);
  const greeting = params.firstName ? `Hi ${params.firstName},` : 'Hello,';
  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #0f172a;">
      <h2 style="margin: 0 0 12px; font-size: 20px;">Reset your STEAM-CCW password</h2>
      <p style="margin: 0 0 16px; line-height: 1.5; color: #334155;">${safeGreetingHtml}</p>
      <p style="margin: 0 0 20px; line-height: 1.5; color: #334155;">
        We received a request to reset your password. Click the button below within 30 minutes to choose a new password:
      </p>
      <p style="margin: 0 0 24px;">
        <a href="${safeResetUrlHtml}" style="display: inline-block; background: #4f46e5; color: #ffffff; text-decoration: none; font-weight: 600; padding: 12px 20px; border-radius: 8px;">
          Reset Password
        </a>
      </p>
      <p style="margin: 0; font-size: 13px; color: #64748b;">
        If you didn't request this, you can safely ignore this email.
      </p>
    </div>
  `.trim();

  const text = `${greeting}\n\nReset your STEAM-CCW password within 30 minutes:\n${params.resetUrl}\n\nIf you didn't request this, ignore this email.`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: 'Reset your STEAM-CCW Learning Platform password',
      html,
      text
    })
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Email delivery failed (${res.status}): ${body.slice(0, 160)}`);
  }

  return { delivered: true, provider: 'resend' };
}
