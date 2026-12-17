interface RateLimitEntry {
  count: number;
  windowStart: number;
  lockedUntil?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const LOGIN_MAX_ATTEMPTS_PER_ACCOUNT = 5;
export const LOGIN_MAX_ATTEMPTS_PER_EMAIL_GLOBAL = 15;
export const LOGIN_MAX_ATTEMPTS_PER_IP = 20;
export const ANALYTICS_WINDOW_MS = 60 * 1000; // 1 minute
export const ANALYTICS_MAX_EVENTS_PER_IP = 60;
export const AUTH_ACTION_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const AUTH_ACTION_MAX_PER_IP = 10;
const MAX_STORE_ENTRIES = 5000;

const globalForRateLimit = globalThis as unknown as {
  __sfLmsLoginRateLimitStore?: Map<string, RateLimitEntry>;
};

function getStore(): Map<string, RateLimitEntry> {
  if (!globalForRateLimit.__sfLmsLoginRateLimitStore) {
    globalForRateLimit.__sfLmsLoginRateLimitStore = new Map<string, RateLimitEntry>();
  }
  return globalForRateLimit.__sfLmsLoginRateLimitStore;
}

function pruneExpired(store: Map<string, RateLimitEntry>, now: number) {
  if (store.size < MAX_STORE_ENTRIES) return;
  for (const [key, entry] of store.entries()) {
    const expired = now - entry.windowStart >= LOGIN_WINDOW_MS;
    const unlocked = !entry.lockedUntil || now >= entry.lockedUntil;
    if (expired && unlocked) {
      store.delete(key);
    }
  }
  // Evict oldest entries if store is still at capacity to bound memory under header-spoofed floods
  if (store.size >= MAX_STORE_ENTRIES) {
    const toRemove = store.size - Math.floor(MAX_STORE_ENTRIES * 0.8);
    let removed = 0;
    for (const key of store.keys()) {
      store.delete(key);
      removed += 1;
      if (removed >= toRemove) break;
    }
  }
}

function evaluateBucket(
  store: Map<string, RateLimitEntry>,
  key: string,
  maxAttempts: number,
  now: number
): RateLimitResult {
  const entry = store.get(key);
  if (!entry) {
    return { allowed: true, retryAfterSeconds: 0, remaining: maxAttempts };
  }

  if (entry.lockedUntil && now < entry.lockedUntil) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000));
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  if (now - entry.windowStart >= LOGIN_WINDOW_MS) {
    store.delete(key);
    return { allowed: true, retryAfterSeconds: 0, remaining: maxAttempts };
  }

  const remaining = Math.max(0, maxAttempts - entry.count);
  if (remaining === 0) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.windowStart + LOGIN_WINDOW_MS - now) / 1000));
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  return { allowed: true, retryAfterSeconds: 0, remaining };
}

function incrementBucket(
  store: Map<string, RateLimitEntry>,
  key: string,
  maxAttempts: number,
  now: number
) {
  const existing = store.get(key);
  if (!existing || now - existing.windowStart >= LOGIN_WINDOW_MS) {
    store.set(key, {
      count: 1,
      windowStart: now,
      lockedUntil: maxAttempts <= 1 ? now + LOGIN_WINDOW_MS : undefined
    });
    return;
  }

  const nextCount = existing.count + 1;
  store.set(key, {
    count: nextCount,
    windowStart: existing.windowStart,
    lockedUntil: nextCount >= maxAttempts ? now + LOGIN_WINDOW_MS : existing.lockedUntil
  });
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'local';
}

export function checkLoginRateLimit(ip: string, email: string, now = Date.now()): RateLimitResult {
  const store = getStore();
  const normalizedEmail = email.trim().toLowerCase();
  const accountKey = `acct:${ip}:${normalizedEmail}`;
  const emailKey = `email:${normalizedEmail}`;
  const ipKey = `ip:${ip}`;

  const accountCheck = evaluateBucket(store, accountKey, LOGIN_MAX_ATTEMPTS_PER_ACCOUNT, now);
  if (!accountCheck.allowed) return accountCheck;

  const emailCheck = evaluateBucket(store, emailKey, LOGIN_MAX_ATTEMPTS_PER_EMAIL_GLOBAL, now);
  if (!emailCheck.allowed) return emailCheck;

  const ipCheck = evaluateBucket(store, ipKey, LOGIN_MAX_ATTEMPTS_PER_IP, now);
  if (!ipCheck.allowed) return ipCheck;

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.min(accountCheck.remaining, emailCheck.remaining, ipCheck.remaining)
  };
}

export function recordFailedLogin(ip: string, email: string, now = Date.now()): void {
  const store = getStore();
  pruneExpired(store, now);
  const normalizedEmail = email.trim().toLowerCase();
  incrementBucket(store, `acct:${ip}:${normalizedEmail}`, LOGIN_MAX_ATTEMPTS_PER_ACCOUNT, now);
  incrementBucket(store, `email:${normalizedEmail}`, LOGIN_MAX_ATTEMPTS_PER_EMAIL_GLOBAL, now);
  incrementBucket(store, `ip:${ip}`, LOGIN_MAX_ATTEMPTS_PER_IP, now);
}

export function clearLoginRateLimit(ip: string, email: string): void {
  const store = getStore();
  const normalizedEmail = email.trim().toLowerCase();
  store.delete(`acct:${ip}:${normalizedEmail}`);
  store.delete(`email:${normalizedEmail}`);
}

/**
 * Fixed-window rate limiter for auth actions such as registration and password reset requests.
 */
export function checkAuthActionRateLimit(
  action: string,
  identifier: string,
  maxRequests = AUTH_ACTION_MAX_PER_IP,
  windowMs = AUTH_ACTION_WINDOW_MS,
  now = Date.now()
): RateLimitResult {
  const store = getStore();
  pruneExpired(store, now);
  const key = `auth:${action}:${identifier.trim().toLowerCase()}`;
  const entry = store.get(key);

  if (!entry || now - entry.windowStart >= windowMs) {
    store.set(key, { count: 1, windowStart: now });
    return { allowed: true, retryAfterSeconds: 0, remaining: Math.max(0, maxRequests - 1) };
  }

  if (entry.count >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.windowStart + windowMs - now) / 1000));
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  const nextCount = entry.count + 1;
  store.set(key, { count: nextCount, windowStart: entry.windowStart });
  return { allowed: true, retryAfterSeconds: 0, remaining: Math.max(0, maxRequests - nextCount) };
}

export function resetAllRateLimits(): void {
  getStore().clear();
}

/**
 * Fixed-window rate limiter for public analytics_events ingestion (per IP, per minute).
 */
export function checkAnalyticsRateLimit(
  ip: string,
  rowCount = 1,
  now = Date.now()
): RateLimitResult {
  const store = getStore();
  pruneExpired(store, now);
  const key = `analytics:${ip}`;
  const weight = Math.max(1, Math.floor(rowCount));
  const entry = store.get(key);

  if (!entry || now - entry.windowStart >= ANALYTICS_WINDOW_MS) {
    if (weight > ANALYTICS_MAX_EVENTS_PER_IP) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil(ANALYTICS_WINDOW_MS / 1000),
        remaining: 0
      };
    }
    store.set(key, { count: weight, windowStart: now });
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: ANALYTICS_MAX_EVENTS_PER_IP - weight
    };
  }

  if (entry.count + weight > ANALYTICS_MAX_EVENTS_PER_IP) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.windowStart + ANALYTICS_WINDOW_MS - now) / 1000));
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  const nextCount = entry.count + weight;
  store.set(key, { count: nextCount, windowStart: entry.windowStart });
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: ANALYTICS_MAX_EVENTS_PER_IP - nextCount
  };
}
