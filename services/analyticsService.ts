import { supabase } from '@/lib/supabaseClient';
import type { AnalyticsEvent } from '@/database/schema';

export async function trackEvent(event: AnalyticsEvent) {
  const { error } = await supabase.from('analytics_events').insert([event]);
  if (error) {
    throw error;
  }
}
