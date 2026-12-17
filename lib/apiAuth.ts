import { NextResponse } from 'next/server';
import type { User } from '@supabase/supabase-js';
import { createSupabaseServer } from '@/lib/supabaseServer';
import { getSqliteDb } from '@/lib/sqliteDb';

export type ApiRole = 'student' | 'instructor' | 'administrator';

type AuthSuccess = {
  user: User;
  role: ApiRole;
  error?: undefined;
};

type AuthFailure = {
  error: NextResponse;
  user?: undefined;
  role?: undefined;
};

/**
 * Verifies the caller's Supabase session and optional role allowlist for API routes.
 */
export async function requireApiAuth(allowedRoles?: ApiRole[]): Promise<AuthSuccess | AuthFailure> {
  try {
    const supabase = await createSupabaseServer();
    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return { error: NextResponse.json({ message: 'Unauthorized' }, { status: 401 }) };
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!profile) {
      return { error: NextResponse.json({ message: 'Unauthorized' }, { status: 401 }) };
    }

    const rawRole = String(profile.role ?? 'student');
    const role: ApiRole =
      rawRole === 'administrator' || rawRole === 'instructor' ? rawRole : 'student';

    if (allowedRoles && !allowedRoles.includes(role)) {
      return { error: NextResponse.json({ message: 'Forbidden' }, { status: 403 }) };
    }

    return { user, role };
  } catch {
    return { error: NextResponse.json({ message: 'Authentication service unavailable' }, { status: 401 }) };
  }
}

/**
 * Safely parses a JSON request body, returning a 400 response if malformed.
 */
export async function parseJsonBody<T>(request: Request): Promise<{ data: T; error?: undefined } | { data?: undefined; error: NextResponse }> {
  try {
    const data = (await request.json()) as T;
    if (!data || typeof data !== 'object') {
      return { error: NextResponse.json({ message: 'Invalid JSON request body.' }, { status: 400 }) };
    }
    return { data };
  } catch {
    return { error: NextResponse.json({ message: 'Invalid JSON request body.' }, { status: 400 }) };
  }
}

function checkOwnerRow(
  query: string,
  id: string,
  role: ApiRole,
  userId: string,
  entityLabel: string,
): NextResponse | null {
  if (role === 'administrator') return null;
  const db = getSqliteDb();
  const row = db.prepare(query).get(id) as { created_by?: string | null } | undefined;
  if (!row) {
    return NextResponse.json({ message: `${entityLabel} not found.` }, { status: 404 });
  }
  if (row.created_by !== userId) {
    return NextResponse.json(
      { message: `Forbidden: you do not own this ${entityLabel.toLowerCase()}.` },
      { status: 403 },
    );
  }
  return null;
}

export function assertCourseOwner(courseId: string, role: ApiRole, userId: string): NextResponse | null {
  return checkOwnerRow('SELECT created_by FROM courses WHERE id = ?', courseId, role, userId, 'Course');
}

export function assertModuleOwner(moduleId: string, role: ApiRole, userId: string): NextResponse | null {
  return checkOwnerRow(
    'SELECT c.created_by FROM modules m JOIN courses c ON c.id = m.course_id WHERE m.id = ?',
    moduleId,
    role,
    userId,
    'Module',
  );
}

export function assertLessonOwner(lessonId: string, role: ApiRole, userId: string): NextResponse | null {
  return checkOwnerRow(
    'SELECT c.created_by FROM lessons l JOIN modules m ON m.id = l.module_id JOIN courses c ON c.id = m.course_id WHERE l.id = ?',
    lessonId,
    role,
    userId,
    'Lesson',
  );
}

export function assertMaterialOwner(materialId: string, role: ApiRole, userId: string): NextResponse | null {
  return checkOwnerRow(
    'SELECT c.created_by FROM learning_materials lm JOIN lessons l ON l.id = lm.lesson_id JOIN modules m ON m.id = l.module_id JOIN courses c ON c.id = m.course_id WHERE lm.id = ?',
    materialId,
    role,
    userId,
    'Material',
  );
}

export function assertAssessmentOwner(assessmentId: string, role: ApiRole, userId: string): NextResponse | null {
  return checkOwnerRow(
    "SELECT COALESCE(NULLIF(a.created_by, ''), c.created_by) AS created_by FROM assessments a LEFT JOIN courses c ON c.id = a.course_id WHERE a.id = ?",
    assessmentId,
    role,
    userId,
    'Assessment',
  );
}

export function assertQuestionOwner(questionId: string, role: ApiRole, userId: string): NextResponse | null {
  if (role === 'administrator') return null;
  const db = getSqliteDb();
  const row = db
    .prepare(
      `SELECT
         q.assessment_id,
         q.metadata,
         COALESCE(NULLIF(a.created_by, ''), c.created_by) AS created_by
       FROM questions q
       LEFT JOIN assessments a ON a.id = q.assessment_id
       LEFT JOIN courses c ON c.id = a.course_id
       WHERE q.id = ?`
    )
    .get(questionId) as
    | { assessment_id: string | null; metadata: string | null; created_by: string | null }
    | undefined;

  if (!row) {
    return NextResponse.json({ message: 'Question not found.' }, { status: 404 });
  }

  if (row.assessment_id) {
    if (row.created_by !== userId) {
      return NextResponse.json(
        { message: 'Forbidden: you do not own this question.' },
        { status: 403 }
      );
    }
    return null;
  }

  // Standalone question-bank item: check metadata.created_by when recorded
  if (row.metadata) {
    try {
      const meta = JSON.parse(row.metadata) as Record<string, unknown>;
      if (typeof meta.created_by === 'string' && meta.created_by && meta.created_by !== userId) {
        return NextResponse.json(
          { message: 'Forbidden: you do not own this question.' },
          { status: 403 }
        );
      }
    } catch {
      // ignore invalid legacy metadata JSON
    }
  }
  return null;
}
