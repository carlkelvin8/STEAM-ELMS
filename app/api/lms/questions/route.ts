import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const assessmentId = url.searchParams.get('assessment_id');
  const bank = url.searchParams.get('bank');
  const bankOnly = url.searchParams.get('bank_only') === 'true';

  if (bankOnly) {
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
      bank
    }
  }).select().single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message || 'Unable to create question.' }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
