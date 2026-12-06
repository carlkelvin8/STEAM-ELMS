import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createSqliteClient } from '@/lib/sqliteClientAdapter';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const useSqlite = process.env.USE_SQLITE === 'true' || !supabaseUrl || !serviceRoleKey;

function initSupabaseAdmin(): SupabaseClient {
  if (useSqlite) {
    return createSqliteClient() as unknown as SupabaseClient;
  }

  return createClient(supabaseUrl!, serviceRoleKey!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

let adminClient: SupabaseClient | null = null;

export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    if (!adminClient) {
      adminClient = initSupabaseAdmin();
    }
    const value = Reflect.get(adminClient, prop, adminClient);
    return typeof value === 'function' ? value.bind(adminClient) : value;
  },
  set(_, prop, value) {
    if (!adminClient) {
      adminClient = initSupabaseAdmin();
    }
    return Reflect.set(adminClient, prop, value, adminClient);
  }
});
