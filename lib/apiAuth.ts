import { NextResponse } from 'next/server';
import type { User } from '@supabase/supabase-js';
import { createSupabaseServer } from '@/lib/supabaseServer';

export type ApiRole = 'student' | 'instructor' | 'administrator';

type AuthSuccess = {
  user: User;
  role: ApiRole;
  error?: undefined;
};

type AuthFailure = {
  error: NextResponse;
  user?: undefined;
  role?: undefined;
};

/**
 * Verifies the caller's Supabase session and optional role allowlist for API routes.
 */
export async function requireApiAuth(allowedRoles?: ApiRole[]): Promise<AuthSuccess | AuthFailure> {
  try {
    const supabase = await createSupabaseServer();
    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return { error: NextResponse.json({ message: 'Unauthorized' }, { status: 401 }) };
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    const rawRole = (profile?.role ?? user.user_metadata?.role ?? 'student') as string;
    const role: ApiRole =
      rawRole === 'administrator' || rawRole === 'instructor' ? rawRole : 'student';

    if (allowedRoles && !allowedRoles.includes(role)) {
      return { error: NextResponse.json({ message: 'Forbidden' }, { status: 403 }) };
    }

    return { user, role };
  } catch {
    return { error: NextResponse.json({ message: 'Authentication service unavailable' }, { status: 401 }) };
  }
}

/**
 * Safely parses a JSON request body, returning a 400 response if malformed.
 */
export async function parseJsonBody<T>(request: Request): Promise<{ data: T; error?: undefined } | { data?: undefined; error: NextResponse }> {
  try {
    const data = (await request.json()) as T;
    if (!data || typeof data !== 'object') {
      return { error: NextResponse.json({ message: 'Invalid JSON request body.' }, { status: 400 }) };
    }
    return { data };
  } catch {
    return { error: NextResponse.json({ message: 'Invalid JSON request body.' }, { status: 400 }) };
  }
}
