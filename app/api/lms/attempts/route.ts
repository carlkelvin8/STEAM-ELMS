import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { assertAssessmentOwner, parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { logActivity } from '@/lib/activityLogger';
import { getSqliteDb } from '@/lib/sqliteDb';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

type QuestionRecord = {
  id: string;
  question_type: string;
  points: number | null;
  correct_answer: unknown;
};

function normalizeResponse(response: unknown) {
  if (Array.isArray(response)) return response;
  if (typeof response === 'boolean') return response;
  return String(response ?? '').trim();
}

function scoreQuestion(question: QuestionRecord, response: unknown) {
  const normalized = normalizeResponse(response);
  const points = question.points ?? 0;
  const correct = question.correct_answer;

  if (question.question_type === 'essay') {
    return { score: null, autoGraded: false };
  }

  if (question.question_type === 'multiple_choice') {
    const answer = (Array.isArray(normalized) ? normalized : [String(normalized)]).map((v) =>
      String(v).trim().toLowerCase()
    );
    const correctAnswers = (Array.isArray(correct) ? correct : [String(correct)]).map((v) =>
      String(v).trim().toLowerCase()
    );
    const match =
      correctAnswers.length === answer.length &&
      correctAnswers.every((value: string) => answer.includes(value));
    return { score: match ? points : 0, autoGraded: true };
  }

  if (question.question_type === 'boolean') {
    const expected = typeof correct === 'boolean' ? correct : String(correct).trim().toLowerCase() === 'true';
    const actual = typeof normalized === 'boolean' ? normalized : String(normalized).trim().toLowerCase() === 'true';
    return { score: actual === expected ? points : 0, autoGraded: true };
  }

  if (question.question_type === 'short_answer') {
    const expected = typeof correct === 'string' ? correct.trim().toLowerCase() : String(correct || '').trim().toLowerCase();
    const actual = typeof normalized === 'string' ? normalized.toLowerCase() : String(normalized).toLowerCase();
    return { score: expected && actual === expected ? points : 0, autoGraded: true };
  }

  return { score: 0, autoGraded: true };
}

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const requestedUserId = url.searchParams.get('user_id');
  const assessmentId = url.searchParams.get('assessment_id');

  const isPrivileged = auth.role === 'instructor' || auth.role === 'administrator';
  const effectiveUserId = isPrivileged ? requestedUserId : auth.user.id;

  let query = supabaseAdmin.from('attempts').select('*');
  if (effectiveUserId) {
    query = query.eq('user_id', effectiveUserId);
  }
  if (assessmentId) {
    query = query.eq('assessment_id', assessmentId);
  }

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    assessment_id?: string;
    user_id?: string;
    answers?: Array<{ question_id: string; response: unknown }>;
  }>(request);
  if (parsed.error) return parsed.error;

  const { assessment_id, user_id, answers } = parsed.data;

  const isPrivileged = auth.role === 'instructor' || auth.role === 'administrator';
  const effectiveUserId = isPrivileged && user_id ? user_id : auth.user.id;

  if (!assessment_id || !Array.isArray(answers)) {
    return NextResponse.json({ message: 'Missing required attempt fields.' }, { status: 400 });
  }

  const { data: assessmentData, error: assessmentError } = await supabaseAdmin
    .from('assessments')
    .select('id,course_id,max_attempts')
    .eq('id', assessment_id)
    .maybeSingle();

  if (assessmentError) {
    return NextResponse.json({ message: assessmentError.message }, { status: 500 });
  }

  if (!assessmentData) {
    return NextResponse.json({ message: 'Assessment not found.' }, { status: 404 });
  }

  if (assessmentData.max_attempts && assessmentData.max_attempts > 0) {
    const { count, error: countError } = await supabaseAdmin
      .from('attempts')
      .select('id', { count: 'exact', head: true })
      .eq('assessment_id', assessment_id)
      .eq('user_id', effectiveUserId);

    if (countError) {
      return NextResponse.json({ message: countError.message }, { status: 500 });
    }

    if ((count ?? 0) >= assessmentData.max_attempts) {
      return NextResponse.json({ message: 'Maximum attempts reached for this assessment.' }, { status: 403 });
    }
  }

  const { data: questionData, error: questionError } = await supabaseAdmin
    .from('questions')
    .select('*')
    .eq('assessment_id', assessment_id);

  if (questionError) {
    return NextResponse.json({ message: questionError.message }, { status: 500 });
  }

  const questions = (questionData ?? []) as QuestionRecord[];
  const answerMap = new Map(answers.map((answer) => [answer.question_id, answer.response]));

  let totalPoints = 0;
  let earnedPoints = 0;
  let allAutoGraded = true;

  for (const question of questions) {
    totalPoints += question.points ?? 0;
    const response = answerMap.get(question.id);
    if (response !== undefined) {
      const grade = scoreQuestion(question, response);
      if (grade.autoGraded === false) {
        allAutoGraded = false;
      }
      earnedPoints += grade.score ?? 0;
    } else if (question.question_type === 'essay') {
      allAutoGraded = false;
    }
  }

  const answerRows = answers
    .filter((answer) => questions.some((item) => item.id === answer.question_id))
    .map((answer) => {
      const question = questions.find((item) => item.id === answer.question_id)!;
      const grade = scoreQuestion(question, answer.response);

      return {
        question_id: answer.question_id,
        response: answer.response,
        score: grade.score,
        feedback: grade.autoGraded ? 'Auto graded' : null,
        metadata: {
          auto_graded: grade.autoGraded
        }
      };
    });

  const { data: enrollmentData } = await supabaseAdmin
    .from('enrollments')
    .select('id')
    .eq('user_id', effectiveUserId)
    .eq('course_id', assessmentData.course_id)
    .maybeSingle();

  const score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : null;
  const status = allAutoGraded ? 'graded' : 'submitted';
  const nowIso = new Date().toISOString();
  const attemptId = crypto.randomUUID();
  const attemptMetadata = { total_points: totalPoints, earned_points: earnedPoints };
  const attemptData = {
    id: attemptId,
    assessment_id,
    user_id: effectiveUserId,
    enrollment_id: enrollmentData?.id ?? null,
    status,
    score,
    metadata: attemptMetadata,
    started_at: nowIso,
    submitted_at: nowIso,
    created_at: nowIso,
    updated_at: nowIso
  };

  try {
    const db = getSqliteDb();
    db.exec('BEGIN');
    try {
      db.prepare(
        `INSERT INTO attempts (
           id, assessment_id, user_id, enrollment_id, status, score,
           metadata, started_at, submitted_at, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        attemptId,
        assessment_id,
        effectiveUserId,
        enrollmentData?.id ?? null,
        status,
        score,
        JSON.stringify(attemptMetadata),
        nowIso,
        nowIso,
        nowIso,
        nowIso
      );

      if (answerRows.length > 0) {
        const insertAnswer = db.prepare(
          `INSERT INTO answers (
             id, attempt_id, question_id, response, score, feedback,
             metadata, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );
        for (const row of answerRows) {
          insertAnswer.run(
            crypto.randomUUID(),
            attemptId,
            row.question_id,
            JSON.stringify(row.response ?? null),
            row.score,
            row.feedback,
            JSON.stringify(row.metadata),
            nowIso,
            nowIso
          );
        }
      }

      db.exec('COMMIT');
    } catch (txError) {
      db.exec('ROLLBACK');
      throw txError;
    }
  } catch {
    return NextResponse.json({ message: 'Unable to save assessment attempt.' }, { status: 500 });
  }

  logActivity({
    userId: effectiveUserId,
    actorEmail: auth.user.email ?? '',
    action: 'assessment_submitted',
    entityType: 'attempt',
    entityId: attemptId,
    detail: `Submitted assessment ${assessment_id} (${status}${score !== null ? `, ${score}%` : ''})`
  });

  return NextResponse.json({ ...attemptData, answers: answerRows }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    attempt_id?: string;
    score?: number;
    feedback?: string;
    status?: 'graded' | 'returned';
  }>(request);
  if (parsed.error) return parsed.error;

  const { attempt_id, score, feedback, status } = parsed.data;

  if (!attempt_id || score === undefined || !status) {
    return NextResponse.json({ message: 'Missing required grading fields.' }, { status: 400 });
  }

  const { data: existing, error: lookupError } = await supabaseAdmin
    .from('attempts')
    .select('assessment_id, metadata')
    .eq('id', attempt_id)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json({ message: lookupError.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ message: 'Attempt not found.' }, { status: 404 });
  }

  if (existing.assessment_id) {
    try {
      const ownerError = assertAssessmentOwner(existing.assessment_id, auth.role, auth.user.id);
      if (ownerError) return ownerError;
    } catch {
      return NextResponse.json({ message: 'Unable to verify assessment ownership.' }, { status: 500 });
    }
  }

  const existingMeta =
    existing?.metadata && typeof existing.metadata === 'object'
      ? (existing.metadata as Record<string, unknown>)
      : {};

  const trimmedFeedback = feedback?.trim() || null;

  const { data, error } = await supabaseAdmin
    .from('attempts')
    .update({
      score,
      metadata: {
        ...existingMeta,
        ...(trimmedFeedback ? { feedback: trimmedFeedback, reviewed_feedback: trimmedFeedback } : {})
      },
      status,
      updated_at: new Date().toISOString()
    })
    .eq('id', attempt_id)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message || 'Unable to update attempt.' }, { status: 500 });
  }

  logActivity({
    userId: auth.user.id,
    actorEmail: auth.user.email ?? '',
    action: 'assessment_graded',
    entityType: 'attempt',
    entityId: attempt_id,
    detail: `Graded attempt with score ${score}`
  });

  return NextResponse.json(data);
}
