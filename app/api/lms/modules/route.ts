import { NextResponse } from 'next/server';
import { assertCourseOwner, assertModuleOwner, parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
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

  try {
    const ownerError = assertCourseOwner(course_id, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  } catch {
    return NextResponse.json({ message: 'Unable to verify course ownership.' }, { status: 500 });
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

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    id?: string;
    title?: string;
    summary?: string;
    position?: number;
  }>(request);
  if (parsed.error) return parsed.error;

  const { id, title, summary, position } = parsed.data;
  if (!id) {
    return NextResponse.json({ message: 'Module id is required.' }, { status: 400 });
  }

  try {
    const ownerError = assertModuleOwner(id, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  } catch {
    return NextResponse.json({ message: 'Unable to verify module ownership.' }, { status: 500 });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (title !== undefined) updates.title = title;
  if (summary !== undefined) updates.summary = summary;
  if (position !== undefined) updates.position = position;

  const { data, error } = await supabaseAdmin.from('modules').update(updates).eq('id', id).select().maybeSingle();
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ message: 'Module not found.' }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'Module id is required.' }, { status: 400 });
  }

  try {
    const ownerError = assertModuleOwner(id, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  } catch {
    return NextResponse.json({ message: 'Unable to verify module ownership.' }, { status: 500 });
  }

  const { data: existing, error: lookupError } = await supabaseAdmin
    .from('modules')
    .select('id')
    .eq('id', id)
    .maybeSingle();
  if (lookupError) {
    return NextResponse.json({ message: lookupError.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ message: 'Module not found.' }, { status: 404 });
  }

  const { error } = await supabaseAdmin.from('modules').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
