import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const courseId = url.searchParams.get('course_id');

  let query = supabaseAdmin.from('modules').select('id,course_id,title,summary,position,created_at,updated_at');
  if (courseId) {
    query = query.eq('course_id', courseId);
  }

  const { data, error } = await query.order('position', { ascending: true });
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    course_id?: string;
    title?: string;
    summary?: string;
    position?: number;
  }>(request);
  if (parsed.error) return parsed.error;

  const { course_id, title, summary, position } = parsed.data;

  if (!course_id || !title || position === undefined) {
    return NextResponse.json({ message: 'Missing required module fields.' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin.from('modules').insert({
    course_id,
    title,
    summary,
    position
  }).select().single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message || 'Unable to create module.' }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
