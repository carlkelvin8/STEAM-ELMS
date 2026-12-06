'use client';

import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';

let inFlightSession: Promise<Session | null> | null = null;
let lastResolvedAt = 0;
let cachedSession: Session | null = null;

function getSharedSession(): Promise<Session | null> {
  const now = Date.now();
  if (inFlightSession) return inFlightSession;
  if (now - lastResolvedAt < 1500) {
    return Promise.resolve(cachedSession);
  }
  inFlightSession = supabase.auth
    .getSession()
    .then(({ data }) => {
      cachedSession = data.session;
      lastResolvedAt = Date.now();
      return data.session;
    })
    .finally(() => {
      inFlightSession = null;
    });
  return inFlightSession;
}

export function useSupabaseAuth() {
  const [session, setSession] = useState<Session | null>(cachedSession);

  useEffect(() => {
    let active = true;
    getSharedSession().then((next) => {
      if (active) setSession(next);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_, authSession) => {
      cachedSession = authSession;
      lastResolvedAt = Date.now();
      if (active) setSession(authSession);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  return { session };
}
