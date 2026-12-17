import { NextResponse } from 'next/server';
import { assertAssessmentOwner, assertCourseOwner, parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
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
  if (auth.role === 'student') {
    query = query.eq('published', true);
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

  const { title, course_id, assessment_type, due_date, max_attempts, passing_score, published, status, created_by, metadata, time_limit_minutes } = parsed.data as {
    title?: string;
    course_id?: string;
    assessment_type?: string;
    due_date?: string;
    max_attempts?: number;
    passing_score?: number;
    published?: boolean;
    status?: string;
    created_by?: string;
    metadata?: Record<string, unknown>;
    time_limit_minutes?: number | null;
  };

  const ownerId = auth.role === 'administrator' && created_by ? created_by : auth.user.id;

  if (!title?.trim() || !course_id || !assessment_type || !due_date || !max_attempts) {
    return NextResponse.json({ message: 'Missing required assessment fields.' }, { status: 400 });
  }
  if (typeof max_attempts !== 'number' || max_attempts < 1 || max_attempts > 100) {
    return NextResponse.json({ message: 'max_attempts must be between 1 and 100.' }, { status: 400 });
  }
  if (passing_score !== undefined && (typeof passing_score !== 'number' || passing_score < 0 || passing_score > 100)) {
    return NextResponse.json({ message: 'passing_score must be between 0 and 100.' }, { status: 400 });
  }
  if (
    time_limit_minutes !== undefined &&
    time_limit_minutes !== null &&
    (typeof time_limit_minutes !== 'number' || !Number.isFinite(time_limit_minutes) || time_limit_minutes < 1 || time_limit_minutes > 300)
  ) {
    return NextResponse.json({ message: 'time_limit_minutes must be between 1 and 300.' }, { status: 400 });
  }

  try {
    const ownerError = assertCourseOwner(course_id, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  } catch {
    return NextResponse.json({ message: 'Unable to verify course ownership.' }, { status: 500 });
  }

  const isPublished = published ?? status === 'published';
  const resolvedStatus = status ?? (isPublished ? 'published' : 'draft');
  const nextMetadata = {
    ...(metadata ?? {}),
    ...(typeof time_limit_minutes === 'number' && time_limit_minutes > 0
      ? { time_limit_minutes: Math.round(time_limit_minutes) }
      : {})
  };

  const { data, error } = await supabaseAdmin.from('assessments').insert({
    title,
    course_id,
    assessment_type,
    due_date,
    max_attempts,
    passing_score: passing_score ?? 100,
    published: isPublished,
    created_by: ownerId,
    metadata: nextMetadata,
    status: resolvedStatus
  }).select().single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message || 'Unable to create assessment.' }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    id?: string;
    title?: string;
    assessment_type?: string;
    due_date?: string;
    max_attempts?: number;
    passing_score?: number;
    published?: boolean;
    status?: string;
    time_limit_minutes?: number | null;
    metadata?: Record<string, unknown>;
  }>(request);
  if (parsed.error) return parsed.error;

  const { id, title, assessment_type, due_date, max_attempts, passing_score, published, status, time_limit_minutes, metadata } = parsed.data;
  if (!id) {
    return NextResponse.json({ message: 'Assessment id is required.' }, { status: 400 });
  }
  if (
    time_limit_minutes !== undefined &&
    time_limit_minutes !== null &&
    (typeof time_limit_minutes !== 'number' || !Number.isFinite(time_limit_minutes) || time_limit_minutes < 1 || time_limit_minutes > 300)
  ) {
    return NextResponse.json({ message: 'time_limit_minutes must be between 1 and 300.' }, { status: 400 });
  }

  try {
    const ownerError = assertAssessmentOwner(id, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  } catch {
    return NextResponse.json({ message: 'Unable to verify assessment ownership.' }, { status: 500 });
  }

  if (max_attempts !== undefined && (typeof max_attempts !== 'number' || !Number.isFinite(max_attempts) || max_attempts < 1 || max_attempts > 100)) {
    return NextResponse.json({ message: 'max_attempts must be between 1 and 100.' }, { status: 400 });
  }
  if (passing_score !== undefined && (typeof passing_score !== 'number' || !Number.isFinite(passing_score) || passing_score < 0 || passing_score > 100)) {
    return NextResponse.json({ message: 'passing_score must be between 0 and 100.' }, { status: 400 });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (title !== undefined) updates.title = title;
  if (assessment_type !== undefined) updates.assessment_type = assessment_type;
  if (due_date !== undefined) updates.due_date = due_date;
  if (max_attempts !== undefined) updates.max_attempts = max_attempts;
  if (passing_score !== undefined) updates.passing_score = passing_score;
  if (time_limit_minutes !== undefined || metadata !== undefined) {
    const { data: existingRow } = await supabaseAdmin
      .from('assessments')
      .select('metadata')
      .eq('id', id)
      .maybeSingle();
    const prevMeta =
      existingRow?.metadata && typeof existingRow.metadata === 'object'
        ? (existingRow.metadata as Record<string, unknown>)
        : {};
    const mergedMeta: Record<string, unknown> = {
      ...prevMeta,
      ...(metadata ?? {})
    };
    if (time_limit_minutes === null) {
      delete mergedMeta.time_limit_minutes;
    } else if (typeof time_limit_minutes === 'number') {
      mergedMeta.time_limit_minutes = Math.round(time_limit_minutes);
    }
    updates.metadata = mergedMeta;
  }
  if (published !== undefined) {
    updates.published = published;
    if (status === undefined) {
      updates.status = published ? 'published' : 'draft';
    }
  }
  if (status !== undefined) {
    updates.status = status;
    if (published === undefined) {
      updates.published = status === 'published';
    }
  }

  let query = supabaseAdmin.from('assessments').update(updates).eq('id', id);
  if (auth.role !== 'administrator') {
    query = query.eq('created_by', auth.user.id);
  }

  const { data, error } = await query.select().maybeSingle();
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ message: 'Assessment not found or forbidden.' }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'Assessment id is required.' }, { status: 400 });
  }

  let existingQuery = supabaseAdmin.from('assessments').select('id').eq('id', id);
  if (auth.role !== 'administrator') {
    existingQuery = existingQuery.eq('created_by', auth.user.id);
  }
  const { data: existing, error: lookupError } = await existingQuery.maybeSingle();
  if (lookupError) {
    return NextResponse.json({ message: lookupError.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ message: 'Assessment not found or forbidden.' }, { status: 404 });
  }

  let query = supabaseAdmin.from('assessments').delete().eq('id', id);
  if (auth.role !== 'administrator') {
    query = query.eq('created_by', auth.user.id);
  }

  const { error } = await query;
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
