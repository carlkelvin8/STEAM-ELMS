import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const useSqlite =
  process.env.NEXT_PUBLIC_USE_SQLITE === 'true' || !supabaseUrl || !supabaseAnonKey;

type AuthListener = (event: string, session: Session | null) => void;

class BrowserDbQueryBuilder implements PromiseLike<{ data: unknown; error: { message: string } | null }> {
  private table: string;
  private action: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private columns = '*';
  private rows: unknown = undefined;
  private values: unknown = undefined;
  private filters: Array<{ type: 'eq' | 'contains'; col: string; val: unknown }> = [];
  private orderBy: { col: string; ascending: boolean } | null = null;
  private limitVal: number | null = null;
  private singleMode: 'none' | 'single' | 'maybeSingle' = 'none';

  constructor(table: string) {
    this.table = table;
  }

  select(columns = '*') {
    if (this.action === 'select') {
      this.columns = columns;
    }
    return this;
  }

  insert(rows: unknown) {
    this.action = 'insert';
    this.rows = rows;
    return this;
  }

  update(values: unknown) {
    this.action = 'update';
    this.values = values;
    return this;
  }

  delete() {
    this.action = 'delete';
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push({ type: 'eq', col, val });
    return this;
  }

  contains(col: string, val: unknown) {
    this.filters.push({ type: 'contains', col, val });
    return this;
  }

  order(col: string, options?: { ascending?: boolean }) {
    this.orderBy = { col, ascending: options?.ascending ?? true };
    return this;
  }

  limit(n: number) {
    this.limitVal = n;
    return this;
  }

  single() {
    this.singleMode = 'single';
    return this;
  }

  maybeSingle() {
    this.singleMode = 'maybeSingle';
    return this;
  }

  private async execute(): Promise<{ data: unknown; error: { message: string } | null }> {
    try {
      const response = await fetch(`/api/db/${encodeURIComponent(this.table)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: this.action,
          columns: this.columns,
          rows: this.rows,
          values: this.values,
          filters: this.filters,
          orderBy: this.orderBy,
          limitVal: this.limitVal,
          singleMode: this.singleMode
        })
      });

      const body = await response.json().catch(() => null);
      if (!response.ok) {
        return { data: null, error: { message: body?.message || 'Database request failed.' } };
      }

      return { data: body?.data ?? null, error: null };
    } catch (err) {
      return { data: null, error: { message: (err as Error)?.message || 'Network error.' } };
    }
  }

  then<TResult1 = { data: unknown; error: { message: string } | null }, TResult2 = never>(
    onfulfilled?:
      | ((value: { data: unknown; error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

function createLocalBrowserClient(): SupabaseClient {
  const listeners = new Set<AuthListener>();

  const notify = (event: string, session: Session | null) => {
    listeners.forEach((cb) => {
      try {
        cb(event, session);
      } catch {
        // Ignore listener errors
      }
    });
  };

  const auth = {
    async getSession() {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        const body = await res.json();
        return { data: { session: (body?.session ?? null) as Session | null }, error: null };
      } catch {
        return { data: { session: null }, error: null };
      }
    },
    onAuthStateChange(cb: AuthListener) {
      listeners.add(cb);
      return {
        data: {
          subscription: {
            unsubscribe: () => {
              listeners.delete(cb);
            }
          }
        }
      };
    },
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        return { data: { user: null, session: null }, error: new Error(body?.message || 'Invalid credentials.') };
      }
      notify('SIGNED_IN', body.session);
      return { data: { user: body.user, session: body.session }, error: null };
    },
    async signInWithOtp({ email }: { email: string }) {
      return {
        data: { user: null, session: null },
        error: new Error(`Magic link is disabled in local SQLite mode. Sign in with password for ${email}.`)
      };
    },
    async signOut() {
      await fetch('/api/auth/logout', { method: 'POST' });
      notify('SIGNED_OUT', null);
      return { error: null };
    },
    async resetPasswordForEmail(email: string) {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        return { data: null, error: new Error(body?.message || 'Unable to reset password.') };
      }
      return { data: body, error: null };
    },
    async updateUser({ password }: { password?: string }) {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        return { data: { user: null }, error: new Error(body?.message || 'Unable to update password.') };
      }
      return { data: { user: null }, error: null };
    }
  };

  const storage = {
    from(bucket: string) {
      return {
        async upload(storagePath: string) {
          return { data: { path: `${bucket}/${storagePath}` }, error: null };
        },
        getPublicUrl(path: string) {
          return { data: { publicUrl: `/local-assets/${path}` } };
        }
      };
    }
  };

  return {
    auth,
    storage,
    from(table: string) {
      return new BrowserDbQueryBuilder(table);
    }
  } as unknown as SupabaseClient;
}

function initSupabase() {
  if (useSqlite) {
    return createLocalBrowserClient();
  }

  return createClient(supabaseUrl!, supabaseAnonKey!, {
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
