import { supabase } from '@/lib/supabaseClient';
import type { Course } from '@/database/schema';

export async function fetchCourses(): Promise<Course[]> {
  const { data, error } = await supabase.from('courses').select('id,title,description,level,created_at');
  if (error) {
    throw error;
  }
  return (data ?? []) as Course[];
}
