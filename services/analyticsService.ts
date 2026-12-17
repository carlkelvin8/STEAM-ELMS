import { supabase } from '@/lib/supabaseClient';
import type { AnalyticsEvent } from '@/database/schema';

export async function trackEvent(event: AnalyticsEvent) {
  const row: Record<string, unknown> = {
    user_id: event.user_id,
    course_id: event.course_id ?? null,
    lesson_id: event.lesson_id ?? null,
    event_type: event.event_type,
    payload: {
      ...(event.metadata ?? {}),
      ...(event.module_id ? { module_id: event.module_id } : {})
    }
  };
  const { error } = await supabase.from('analytics_events').insert([row]);
  if (error) {
    throw error;
  }
}
