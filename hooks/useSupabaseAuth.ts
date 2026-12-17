'use client';

import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';

let inFlightSession: Promise<Session | null> | null = null;
let lastResolvedAt = 0;
let cachedSession: Session | null = null;
let authEpoch = 0;

function getSharedSession(): Promise<Session | null> {
  const now = Date.now();
  if (inFlightSession) return inFlightSession;
  if (cachedSession !== null && now - lastResolvedAt < 1500) {
    return Promise.resolve(cachedSession);
  }
  const startEpoch = authEpoch;
  inFlightSession = supabase.auth
    .getSession()
    .then(({ data, error }) => {
      if (error) {
        return startEpoch === authEpoch ? null : cachedSession;
      }
      // Only update cache if no auth state change happened while getSession() was in flight
      if (startEpoch === authEpoch) {
        cachedSession = data.session;
        lastResolvedAt = Date.now();
      }
      return cachedSession;
    })
    .catch(() => (startEpoch === authEpoch ? null : cachedSession))
    .finally(() => {
      inFlightSession = null;
    });
  return inFlightSession;
}

export function useSupabaseAuth() {
  const [session, setSession] = useState<Session | null>(cachedSession);
  const [loading, setLoading] = useState<boolean>(cachedSession === null);

  useEffect(() => {
    let active = true;
    const mountEpoch = authEpoch;

    getSharedSession()
      .then((next) => {
        if (active) {
          if (mountEpoch === authEpoch) {
            setSession(next);
          }
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_, authSession) => {
      authEpoch += 1;
      cachedSession = authSession;
      lastResolvedAt = Date.now();
      if (active) {
        setSession(authSession);
        setLoading(false);
      }
    });

    const onProfileRefresh = () => {
      authEpoch += 1;
      lastResolvedAt = 0;
      cachedSession = null;
      void getSharedSession().then((next) => {
        if (active) setSession(next);
      });
    };
    window.addEventListener('sf-profile-updated', onProfileRefresh);

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
      window.removeEventListener('sf-profile-updated', onProfileRefresh);
    };
  }, []);

  return { session, loading };
}
