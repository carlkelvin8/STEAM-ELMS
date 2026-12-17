import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function POST(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{ id?: string }>(request);
  if (parsed.error) return parsed.error;

  const sourceId = parsed.data.id?.trim();
  if (!sourceId) {
    return NextResponse.json({ message: 'Assessment id is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  const source = db
    .prepare(
      `SELECT id, course_id, title, assessment_type, due_date, max_attempts, passing_score, metadata, created_by
       FROM assessments WHERE id = ?`
    )
    .get(sourceId) as
    | {
        id: string;
        course_id: string;
        title: string;
        assessment_type: string;
        due_date: string | null;
        max_attempts: number;
        passing_score: number;
        metadata: string | null;
        created_by: string;
      }
    | undefined;

  if (!source) {
    return NextResponse.json({ message: 'Assessment not found.' }, { status: 404 });
  }
  if (auth.role !== 'administrator' && source.created_by !== auth.user.id) {
    return NextResponse.json({ message: 'Forbidden: you do not own this assessment.' }, { status: 403 });
  }

  const now = new Date().toISOString();
  const newAssessmentId = crypto.randomUUID();
  const newTitle = `${source.title} (Copy)`;

  const questions = db
    .prepare(
      `SELECT question_type, prompt, choices, correct_answer, points, position, metadata
       FROM questions WHERE assessment_id = ? ORDER BY position ASC`
    )
    .all(sourceId) as Array<{
    question_type: string;
    prompt: string;
    choices: string | null;
    correct_answer: string | null;
    points: number;
    position: number;
    metadata: string | null;
  }>;

  try {
    db.exec('BEGIN');
    db.prepare(
      `INSERT INTO assessments (
         id, course_id, title, assessment_type, due_date, max_attempts, passing_score,
         published, status, metadata, created_by, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'draft', ?, ?, ?, ?)`
    ).run(
      newAssessmentId,
      source.course_id,
      newTitle,
      source.assessment_type,
      source.due_date,
      source.max_attempts ?? 1,
      source.passing_score ?? 70,
      source.metadata ?? '{}',
      auth.user.id,
      now,
      now
    );

    const insertQuestion = db.prepare(
      `INSERT INTO questions (
         id, assessment_id, question_type, prompt, choices, correct_answer, points, position, metadata, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const q of questions) {
      insertQuestion.run(
        crypto.randomUUID(),
        newAssessmentId,
        q.question_type,
        q.prompt,
        q.choices ?? '[]',
        q.correct_answer ?? '""',
        q.points ?? 10,
        q.position,
        q.metadata ?? '{}',
        now,
        now
      );
    }

    db.exec('COMMIT');

    const created = db
      .prepare('SELECT * FROM assessments WHERE id = ?')
      .get(newAssessmentId) as Record<string, unknown>;

    return NextResponse.json(
      {
        assessment: {
          ...created,
          published: Boolean(created.published),
          metadata:
            typeof created.metadata === 'string'
              ? JSON.parse(created.metadata)
              : created.metadata ?? {}
        },
        copiedQuestions: questions.length
      },
      { status: 201 }
    );
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {}
    return NextResponse.json(
      { message: (err as Error)?.message ?? 'Unable to duplicate assessment.' },
      { status: 500 }
    );
  }
}
