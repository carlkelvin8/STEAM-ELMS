export const SESSION_COOKIE_NAME = 'sf_lms_session';

export function getSessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge
  };
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: 'student' | 'instructor' | 'administrator';
  firstName: string;
  lastName: string;
  exp: number;
}

const DEFAULT_SECRET = 'steam-ccw-lms-local-sqlite-dev-secret-key';

function getSecret(): string {
  const secret = process.env.LOCAL_AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('LOCAL_AUTH_SECRET or SUPABASE_SERVICE_ROLE_KEY must be set in production.');
  }
  return DEFAULT_SECRET;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const enc = new TextEncoder();
  const dataBytes = enc.encode(JSON.stringify(payload));
  const dataPart = toBase64Url(dataBytes);
  const key = await getHmacKey();
  const sigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(dataPart));
  const sigPart = toBase64Url(new Uint8Array(sigBuffer));
  return `${dataPart}.${sigPart}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [dataPart, sigPart] = parts;
  if (!dataPart || !sigPart) return null;

  try {
    const key = await getHmacKey();
    const enc = new TextEncoder();
    const sigBytes = fromBase64Url(sigPart);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      enc.encode(dataPart)
    );
    if (!valid) return null;

    const payloadBytes = fromBase64Url(dataPart);
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as SessionPayload;
    if (!payload?.userId || !payload?.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
