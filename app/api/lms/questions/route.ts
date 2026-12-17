import { NextResponse } from 'next/server';
import { assertAssessmentOwner, assertQuestionOwner, parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const assessmentId = url.searchParams.get('assessment_id');
  const bank = url.searchParams.get('bank');
  const bankOnly = url.searchParams.get('bank_only') === 'true';

  if (bankOnly) {
    if (auth.role === 'student') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    const { data, error } = await supabaseAdmin.from('questions').select('metadata');
    if (error) {
      return NextResponse.json({ message: error.message }, { status: 500 });
    }
    const banks = Array.from(
      new Set(
        (data ?? [])
          .map((row) => (row.metadata as Record<string, unknown> | null)?.bank)
          .filter((value): value is string => typeof value === 'string')
      )
    );
    return NextResponse.json(banks.map((name) => ({ name, questions: data?.filter((row) => (row.metadata as Record<string, unknown> | null)?.bank === name).length ?? 0 })));
  }

  if (auth.role === 'student') {
    if (!assessmentId || bank) {
      return NextResponse.json({ message: 'Forbidden: assessment_id is required.' }, { status: 403 });
    }
    const { data: assessmentRow } = await supabaseAdmin
      .from('assessments')
      .select('id,published,status')
      .eq('id', assessmentId)
      .maybeSingle();
    if (!assessmentRow || (!assessmentRow.published && assessmentRow.status !== 'published')) {
      return NextResponse.json({ message: 'Assessment not found or unavailable.' }, { status: 404 });
    }
  }

  const columns =
    auth.role === 'instructor' || auth.role === 'administrator'
      ? '*'
      : 'id,assessment_id,prompt,question_type,choices,points,position,metadata,created_at,updated_at';

  let query = supabaseAdmin.from('questions').select(columns);
  if (assessmentId) {
    query = query.eq('assessment_id', assessmentId);
  }
  if (bank) {
    query = query.contains('metadata', { bank });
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
    assessment_id?: string;
    prompt?: string;
    question_type?: string;
    choices?: string[];
    correct_answer?: string | string[] | boolean;
    points?: number;
    bank?: string;
    position?: number;
    metadata?: Record<string, unknown>;
  }>(request);
  if (parsed.error) return parsed.error;

  const { assessment_id, prompt, question_type, choices, correct_answer, points, bank, position, metadata } = parsed.data;

  if (!prompt || !question_type || points === undefined || position === undefined) {
    return NextResponse.json({ message: 'Missing required question fields.' }, { status: 400 });
  }

  if (assessment_id) {
    try {
      const ownerError = assertAssessmentOwner(assessment_id, auth.role, auth.user.id);
      if (ownerError) return ownerError;
    } catch {
      return NextResponse.json({ message: 'Unable to verify assessment ownership.' }, { status: 500 });
    }
  }

  const { data, error } = await supabaseAdmin.from('questions').insert({
    assessment_id,
    prompt,
    question_type,
    choices,
    correct_answer,
    points,
    position,
    metadata: {
      ...metadata,
      bank,
      ...(!assessment_id ? { created_by: auth.user.id } : {})
    }
  }).select().single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message || 'Unable to create question.' }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    id?: string;
    prompt?: string;
    question_type?: string;
    choices?: string[];
    correct_answer?: string | string[] | boolean;
    points?: number;
    position?: number;
    bank?: string;
    metadata?: Record<string, unknown>;
  }>(request);
  if (parsed.error) return parsed.error;

  const { id, prompt, question_type, choices, correct_answer, points, position, bank, metadata } = parsed.data;
  if (!id) {
    return NextResponse.json({ message: 'Question id is required.' }, { status: 400 });
  }

  try {
    const ownerError = assertQuestionOwner(id, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  } catch {
    return NextResponse.json({ message: 'Unable to verify question ownership.' }, { status: 500 });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (prompt !== undefined) updates.prompt = prompt;
  if (question_type !== undefined) updates.question_type = question_type;
  if (choices !== undefined) updates.choices = choices;
  if (correct_answer !== undefined) updates.correct_answer = correct_answer;
  if (points !== undefined) updates.points = points;
  if (position !== undefined) updates.position = position;
  if (bank !== undefined || metadata !== undefined) {
    const { data: currentRow } = await supabaseAdmin
      .from('questions')
      .select('metadata')
      .eq('id', id)
      .maybeSingle();
    const prevMeta =
      currentRow?.metadata && typeof currentRow.metadata === 'object'
        ? (currentRow.metadata as Record<string, unknown>)
        : {};
    updates.metadata = {
      ...prevMeta,
      ...(metadata ?? {}),
      ...(bank !== undefined ? { bank } : {})
    };
  }

  const { data, error } = await supabaseAdmin.from('questions').update(updates).eq('id', id).select().maybeSingle();
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ message: 'Question not found.' }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'Question id is required.' }, { status: 400 });
  }

  try {
    const ownerError = assertQuestionOwner(id, auth.role, auth.user.id);
    if (ownerError) return ownerError;
  } catch {
    return NextResponse.json({ message: 'Unable to verify question ownership.' }, { status: 500 });
  }

  const { data: existing, error: lookupError } = await supabaseAdmin
    .from('questions')
    .select('id')
    .eq('id', id)
    .maybeSingle();
  if (lookupError) {
    return NextResponse.json({ message: lookupError.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ message: 'Question not found.' }, { status: 404 });
  }

  const { error } = await supabaseAdmin.from('questions').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
