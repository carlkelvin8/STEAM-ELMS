import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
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
