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

  if (question.question_type === 'multiple_choice' || question.question_type === 'multiple_select') {
    const answer = Array.from(
      new Set(
        (Array.isArray(normalized) ? normalized : [String(normalized)])
          .map((v) => String(v).trim().toLowerCase())
          .filter(Boolean)
      )
    );
    const correctAnswers = Array.from(
      new Set(
        (Array.isArray(correct) ? correct : [String(correct)])
          .map((v) => String(v).trim().toLowerCase())
          .filter(Boolean)
      )
    );
    const match =
      correctAnswers.length > 0 &&
      correctAnswers.length === answer.length &&
      correctAnswers.every((value: string) => answer.includes(value));
    return { score: match ? points : 0, autoGraded: true };
  }

  if (question.question_type === 'boolean') {
    if (typeof normalized !== 'boolean') {
      const normalizedStr = String(normalized).trim().toLowerCase();
      if (normalizedStr !== 'true' && normalizedStr !== 'false') {
        return { score: 0, autoGraded: true };
      }
    }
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
  const includeAnswers = url.searchParams.get('include_answers') === 'true';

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

  let attempts = data ?? [];
  // Instructors may only view attempts belonging to assessments/courses they own
  if (auth.role === 'instructor' && attempts.length > 0) {
    const db = getSqliteDb();
    const ownedRows = db
      .prepare(
        `SELECT a.id
         FROM assessments a
         LEFT JOIN courses c ON c.id = a.course_id
         WHERE a.created_by = ? OR c.created_by = ?`
      )
      .all(auth.user.id, auth.user.id) as Array<{ id: string }>;
    const ownedIds = new Set(ownedRows.map((r) => r.id));
    attempts = attempts.filter((att) => ownedIds.has(att.assessment_id));
  }

  if (!includeAnswers || !isPrivileged || attempts.length === 0) {
    return NextResponse.json(attempts);
  }

  try {
    const db = getSqliteDb();
    const userRows = db
      .prepare(
        `SELECT u.id, u.email, p.display_name, p.first_name, p.last_name
         FROM app_users u
         LEFT JOIN profiles p ON p.user_id = u.id`
      )
      .all() as Array<{
      id: string;
      email: string;
      display_name: string | null;
      first_name: string | null;
      last_name: string | null;
    }>;
    const userMap = new Map(userRows.map((u) => [u.id, u]));

    const answerRows = db
      .prepare(
        `SELECT
           ans.id,
           ans.attempt_id,
           ans.question_id,
           ans.response,
           ans.score,
           ans.feedback,
           q.prompt,
           q.question_type,
           q.points,
           q.position
         FROM answers ans
         LEFT JOIN questions q ON q.id = ans.question_id
         ORDER BY q.position ASC`
      )
      .all() as Array<{
      id: string;
      attempt_id: string;
      question_id: string;
      response: unknown;
      score: number | null;
      feedback: string | null;
      prompt: string | null;
      question_type: string | null;
      points: number | null;
      position: number | null;
    }>;

    const answersByAttempt = new Map<string, typeof answerRows>();
    for (const row of answerRows) {
      let parsedResponse = row.response;
      if (typeof parsedResponse === 'string') {
        try {
          parsedResponse = JSON.parse(parsedResponse);
        } catch {
          // keep raw string
        }
      }
      const list = answersByAttempt.get(row.attempt_id) ?? [];
      list.push({ ...row, response: parsedResponse });
      answersByAttempt.set(row.attempt_id, list);
    }

    const enriched = attempts.map((att) => {
      const learner = userMap.get(att.user_id);
      const learnerName =
        learner?.display_name ||
        `${learner?.first_name ?? ''} ${learner?.last_name ?? ''}`.trim() ||
        learner?.email ||
        'Learner';
      return {
        ...att,
        learner_name: learnerName,
        learner_email: learner?.email ?? '',
        answers: answersByAttempt.get(att.id) ?? []
      };
    });

    return NextResponse.json(enriched);
  } catch {
    return NextResponse.json(attempts);
  }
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
    .select('id,course_id,max_attempts,published,status')
    .eq('id', assessment_id)
    .maybeSingle();

  if (assessmentError) {
    return NextResponse.json({ message: assessmentError.message }, { status: 500 });
  }

  if (!assessmentData) {
    return NextResponse.json({ message: 'Assessment not found.' }, { status: 404 });
  }

  if (auth.role === 'student' && !assessmentData.published && assessmentData.status !== 'published') {
    return NextResponse.json({ message: 'This assessment is not currently published.' }, { status: 403 });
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

  const questionById = new Map(questions.map((q) => [q.id, q]));
  const answerRows = Array.from(answerMap.entries())
    .filter(([questionId]) => questionById.has(questionId))
    .map(([questionId, response]) => {
      const question = questionById.get(questionId)!;
      const grade = scoreQuestion(question, response);

      return {
        question_id: questionId,
        response,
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
  if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 100) {
    return NextResponse.json({ message: 'Score must be a number between 0 and 100.' }, { status: 400 });
  }
  if (status !== 'graded' && status !== 'returned') {
    return NextResponse.json({ message: 'Status must be graded or returned.' }, { status: 400 });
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

  const nextMeta: Record<string, unknown> = { ...existingMeta };
  if (feedback !== undefined) {
    const trimmedFeedback = typeof feedback === 'string' ? feedback.trim() : '';
    if (trimmedFeedback) {
      nextMeta.feedback = trimmedFeedback;
      nextMeta.reviewed_feedback = trimmedFeedback;
    } else {
      delete nextMeta.feedback;
      delete nextMeta.reviewed_feedback;
    }
  }

  const { data, error } = await supabaseAdmin
    .from('attempts')
    .update({
      score,
      metadata: nextMeta,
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
