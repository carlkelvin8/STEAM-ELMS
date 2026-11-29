import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const assessmentId = url.searchParams.get('assessment_id');
  const courseId = url.searchParams.get('course_id');
  const userId = url.searchParams.get('user_id');

  let query = supabaseAdmin.from('assessments').select('*');
  if (assessmentId) {
    query = query.eq('id', assessmentId);
  }
  if (courseId) {
    query = query.eq('course_id', courseId);
  }
  if (userId) {
    query = query.eq('created_by', userId);
  }

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    title?: string;
    course_id?: string;
    assessment_type?: string;
    due_date?: string;
    max_attempts?: number;
    passing_score?: number;
    published?: boolean;
    created_by?: string;
    metadata?: Record<string, unknown>;
  }>(request);
  if (parsed.error) return parsed.error;

  const { title, course_id, assessment_type, due_date, max_attempts, passing_score, published, created_by, metadata } = parsed.data;

  const ownerId = auth.role === 'administrator' && created_by ? created_by : auth.user.id;

  if (!title || !course_id || !assessment_type || !due_date || !max_attempts) {
    return NextResponse.json({ message: 'Missing required assessment fields.' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin.from('assessments').insert({
    title,
    course_id,
    assessment_type,
    due_date,
    max_attempts,
    passing_score: passing_score ?? 100,
    published: published ?? false,
    created_by: ownerId,
    metadata,
    status: 'draft'
  }).select().single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message || 'Unable to create assessment.' }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
