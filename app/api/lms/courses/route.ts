import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const createdBy = url.searchParams.get('created_by');

  let query = supabaseAdmin.from('courses').select('id,title,summary,level,status,created_at,updated_at,created_by');
  if (createdBy) {
    query = query.eq('created_by', createdBy);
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

  const { title, summary, description, level, status, created_by } = parsed.data;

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
    created_by: ownerId
  }).select().single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message || 'Unable to create course.' }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
