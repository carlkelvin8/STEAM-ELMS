import { createServerClient } from '@supabase/auth-helpers-nextjs';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/sessionToken';
import { createSqliteClient } from '@/lib/sqliteClientAdapter';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const useSqlite = process.env.USE_SQLITE === 'true' || !supabaseUrl || !supabaseAnonKey;

export async function createSupabaseServer(): Promise<SupabaseClient> {
  const cookieStore = await cookies();

  if (useSqlite) {
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifySessionToken(token);
    return createSqliteClient(session) as unknown as SupabaseClient;
  }

  return createServerClient(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      getAll: async () =>
        (await cookieStore.getAll()).map((cookie) => ({
          name: cookie.name,
          value: cookie.value
        })),
      setAll: async () => {
        // Server components may not be able to set response cookies here.
        // This is intentionally a no-op for build compatibility.
      }
    }
  }) as unknown as SupabaseClient;
}
