import { NextResponse } from 'next/server';
import { assertLessonOwner, assertModuleOwner, parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const moduleId = url.searchParams.get('module_id');

  let query = supabaseAdmin.from('lessons').select('id,module_id,title,summary,duration_minutes,published,content,position,created_at,updated_at');
  if (moduleId) {
    query = query.eq('module_id', moduleId);
  }
  if (auth.role === 'student') {
    query = query.eq('published', true);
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
    module_id?: string;
    title?: string;
    summary?: string;
    duration_minutes?: number;
    published?: boolean;
    position?: number;
    content?: Record<string, unknown>;
  }>(request);
  if (parsed.error) return parsed.error;

  const { module_id, title, summary, duration_minutes, published, position, content } = parsed.data;

  if (!module_id || !title || published === undefined) {
    return NextResponse.json({ message: 'Missing required lesson fields.' }, { status: 400 });
  }

  try {
    const ownerError = assertModuleOwner(module_id, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  } catch {
    return NextResponse.json({ message: 'Unable to verify module ownership.' }, { status: 500 });
  }

  let nextPosition = position;
  if (nextPosition === undefined) {
    const { data: latest } = await supabaseAdmin
      .from('lessons')
      .select('position')
      .eq('module_id', module_id)
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle();
    nextPosition = (latest?.position ?? 0) + 1;
  }

  const { data, error } = await supabaseAdmin.from('lessons').insert({
    module_id,
    title,
    summary,
    duration_minutes,
    published,
    content,
    position: nextPosition
  }).select().single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message || 'Unable to create lesson.' }, { status: 500 });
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
    duration_minutes?: number;
    published?: boolean;
    position?: number;
    content?: Record<string, unknown>;
  }>(request);
  if (parsed.error) return parsed.error;

  const { id, title, summary, duration_minutes, published, position, content } = parsed.data;
  if (!id) {
    return NextResponse.json({ message: 'Lesson id is required.' }, { status: 400 });
  }

  try {
    const ownerError = assertLessonOwner(id, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  } catch {
    return NextResponse.json({ message: 'Unable to verify lesson ownership.' }, { status: 500 });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (title !== undefined) updates.title = title;
  if (summary !== undefined) updates.summary = summary;
  if (duration_minutes !== undefined) updates.duration_minutes = duration_minutes;
  if (published !== undefined) updates.published = published;
  if (position !== undefined) updates.position = position;
  if (content !== undefined) updates.content = content;

  const { data, error } = await supabaseAdmin.from('lessons').update(updates).eq('id', id).select().maybeSingle();
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ message: 'Lesson not found.' }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'Lesson id is required.' }, { status: 400 });
  }

  try {
    const ownerError = assertLessonOwner(id, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  } catch {
    return NextResponse.json({ message: 'Unable to verify lesson ownership.' }, { status: 500 });
  }

  const { data: existing, error: lookupError } = await supabaseAdmin
    .from('lessons')
    .select('id')
    .eq('id', id)
    .maybeSingle();
  if (lookupError) {
    return NextResponse.json({ message: lookupError.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ message: 'Lesson not found.' }, { status: 404 });
  }

  const { error } = await supabaseAdmin.from('lessons').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
