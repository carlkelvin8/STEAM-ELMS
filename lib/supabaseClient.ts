import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function initSupabase() {
  if (!supabaseUrl || !supabaseAnonKey) {
    // In dev or test environments the public env vars may be missing.
    // Return a safe no-op client that implements the minimal auth
    // surface used by the app to avoid crashing the browser.
    // This prevents runtime throws when env vars aren't configured.
    const noopAuth = {
      async getSession() {
        return { data: { session: null }, error: null };
      },
      onAuthStateChange(_cb: unknown) {
        return { data: { subscription: { unsubscribe: () => {} } } };
      }
    };

    return { auth: noopAuth } as unknown as SupabaseClient;
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true
    }
  });
}

let client: SupabaseClient | null = null;

export const supabase = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    if (!client) {
      client = initSupabase();
    }
    const value = Reflect.get(client, prop, client);
    return typeof value === 'function' ? value.bind(client) : value;
  },
  set(_, prop, value) {
    if (!client) {
      client = initSupabase();
    }
    return Reflect.set(client, prop, value, client);
  }
});
