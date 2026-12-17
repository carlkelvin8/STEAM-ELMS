import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const createdBy = url.searchParams.get('created_by');

  let query = supabaseAdmin.from('courses').select('id,institution_id,title,summary,description,level,status,metadata,created_at,updated_at,created_by');
  if (createdBy) {
    query = query.eq('created_by', createdBy);
  }
  if (auth.role === 'student') {
    query = query.eq('status', 'published');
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
    summary?: string;
    description?: string;
    level?: 'beginner' | 'intermediate' | 'advanced';
    status?: 'draft' | 'published' | 'archived';
    created_by?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const { title, summary, description, level, status, created_by, metadata } = parsed.data as {
    title?: string;
    summary?: string;
    description?: string;
    level?: string;
    status?: string;
    created_by?: string;
    metadata?: Record<string, unknown>;
  };

  const ownerId = auth.role === 'administrator' && created_by ? created_by : auth.user.id;

  if (!title || !level) {
    return NextResponse.json({ message: 'Missing required course fields.' }, { status: 400 });
  }

  const baseSlug =
    title
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/^-+|-+$/g, '') || 'course';
  const slug = `${baseSlug}-${Date.now().toString(36)}`;

  const { data, error } = await supabaseAdmin.from('courses').insert({
    title,
    summary,
    description,
    level,
    status: status ?? 'draft',
    slug,
    created_by: ownerId,
    metadata
  }).select().single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message || 'Unable to create course.' }, { status: 500 });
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
    description?: string;
    level?: 'beginner' | 'intermediate' | 'advanced';
    status?: 'draft' | 'published' | 'archived';
    metadata?: Record<string, unknown>;
  }>(request);
  if (parsed.error) return parsed.error;

  const { id, title, summary, description, level, status, metadata } = parsed.data;
  if (!id) {
    return NextResponse.json({ message: 'Course id is required.' }, { status: 400 });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (title !== undefined) updates.title = title;
  if (summary !== undefined) updates.summary = summary;
  if (description !== undefined) updates.description = description;
  if (level !== undefined) updates.level = level;
  if (metadata !== undefined) updates.metadata = metadata;
  if (status !== undefined) {
    updates.status = status;
    if (status === 'published') {
      updates.published_at = new Date().toISOString();
    }
  }

  let query = supabaseAdmin.from('courses').update(updates).eq('id', id);
  if (auth.role !== 'administrator') {
    query = query.eq('created_by', auth.user.id);
  }

  const { data, error } = await query.select().maybeSingle();
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ message: 'Course not found or forbidden.' }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'Course id is required.' }, { status: 400 });
  }

  let existingQuery = supabaseAdmin.from('courses').select('id').eq('id', id);
  if (auth.role !== 'administrator') {
    existingQuery = existingQuery.eq('created_by', auth.user.id);
  }
  const { data: existing, error: lookupError } = await existingQuery.maybeSingle();
  if (lookupError) {
    return NextResponse.json({ message: lookupError.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ message: 'Course not found or forbidden.' }, { status: 404 });
  }

  let query = supabaseAdmin.from('courses').delete().eq('id', id);
  if (auth.role !== 'administrator') {
    query = query.eq('created_by', auth.user.id);
  }

  const { error } = await query;
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
