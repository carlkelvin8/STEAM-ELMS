import { NextResponse } from 'next/server';
import { assertCourseOwner, parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { logActivity } from '@/lib/activityLogger';
import { buildFinalGradeMetadata, extractFinalGrade } from '@/lib/finalGrades';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    enrollment_id?: string;
    final_grade?: number | null;
    remarks?: string | null;
  }>(request);
  if (parsed.error) return parsed.error;

  const { enrollment_id, final_grade, remarks } = parsed.data;
  if (!enrollment_id) {
    return NextResponse.json({ message: 'enrollment_id is required.' }, { status: 400 });
  }
  if (
    final_grade !== null &&
    final_grade !== undefined &&
    (typeof final_grade !== 'number' || !Number.isFinite(final_grade) || final_grade < 0 || final_grade > 100)
  ) {
    return NextResponse.json({ message: 'final_grade must be between 0 and 100.' }, { status: 400 });
  }

  try {
    const db = getSqliteDb();
    const enrollment = db
      .prepare('SELECT id, user_id, course_id, metadata FROM enrollments WHERE id = ?')
      .get(enrollment_id) as
      | { id: string; user_id: string; course_id: string; metadata: string | null }
      | undefined;

    if (!enrollment) {
      return NextResponse.json({ message: 'Enrollment not found.' }, { status: 404 });
    }

    const ownerError = assertCourseOwner(enrollment.course_id, auth.role, auth.user.id);
    if (ownerError) return ownerError;

    const nextMeta = buildFinalGradeMetadata(enrollment.metadata, {
      finalGrade: final_grade ?? null,
      remarks: remarks ?? null,
      gradedBy: auth.user.id
    });
    const now = new Date().toISOString();

    db.prepare('UPDATE enrollments SET metadata = ?, updated_at = ? WHERE id = ?').run(
      JSON.stringify(nextMeta),
      now,
      enrollment_id
    );

    const extracted = extractFinalGrade(nextMeta);
    logActivity({
      userId: auth.user.id,
      actorEmail: auth.user.email ?? '',
      action: 'assessment_graded',
      entityType: 'enrollment',
      entityId: enrollment_id,
      detail:
        extracted.finalGrade !== null
          ? `Assigned final grade ${extracted.finalGrade}% (${extracted.letterGrade}) for enrollment ${enrollment_id}`
          : `Cleared final grade for enrollment ${enrollment_id}`
    });

    return NextResponse.json({
      enrollment_id,
      ...extracted
    });
  } catch {
    return NextResponse.json({ message: 'Unable to save final grade.' }, { status: 500 });
  }
}
