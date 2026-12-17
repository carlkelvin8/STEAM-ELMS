import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/apiAuth';
import { evaluateAtRiskLearners } from '@/lib/atRiskAlerts';
import { extractFinalGrade } from '@/lib/finalGrades';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function GET() {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  try {
    const db = getSqliteDb();

    const courses = (
      auth.role === 'administrator'
        ? db.prepare(`SELECT id, title, status, level FROM courses ORDER BY created_at DESC`).all()
        : db
            .prepare(
              `SELECT id, title, status, level FROM courses WHERE created_by = ? ORDER BY created_at DESC`
            )
            .all(auth.user.id)
    ) as Array<{ id: string; title: string; status: string; level: string }>;

    const courseIds = new Set(courses.map((c) => c.id));

    const enrollments = db
      .prepare(
        `SELECT
           e.id,
           e.course_id,
           e.user_id,
           e.status,
           e.progress,
           e.metadata,
           u.email,
           p.display_name,
           p.first_name,
           p.last_name,
           p.avatar_url
         FROM enrollments e
         JOIN app_users u ON u.id = e.user_id
         LEFT JOIN profiles p ON p.user_id = e.user_id
         WHERE e.status != 'dropped'`
      )
      .all() as Array<{
      id: string;
      course_id: string;
      user_id: string;
      status: string;
      progress: number;
      metadata: string | null;
      email: string;
      display_name: string | null;
      first_name: string | null;
      last_name: string | null;
      avatar_url: string | null;
    }>;

    const assessments = db
      .prepare(`SELECT id, course_id FROM assessments`)
      .all() as Array<{ id: string; course_id: string }>;

    const attempts = db
      .prepare(`SELECT user_id, assessment_id, score FROM attempts`)
      .all() as Array<{ user_id: string; assessment_id: string; score: number | null }>;

    const attendanceSessions = db
      .prepare(`SELECT id, course_id, status FROM attendance_sessions`)
      .all() as Array<{ id: string; course_id: string; status: string }>;

    const attendanceRecords = db
      .prepare(`SELECT session_id, user_id, status FROM attendance_records`)
      .all() as Array<{ session_id: string; user_id: string; status: string }>;

    const courseMap = new Map(courses.map((c) => [c.id, c]));

    const courseStats = courses.map((course) => {
      const enrolled = enrollments.filter((e) => e.course_id === course.id);
      const avgProgress =
        enrolled.length > 0
          ? Math.round(enrolled.reduce((sum, e) => sum + Number(e.progress ?? 0), 0) / enrolled.length)
          : 0;
      const courseAssessIds = new Set(
        assessments.filter((a) => a.course_id === course.id).map((a) => a.id)
      );
      const courseScores = attempts
        .filter((att) => courseAssessIds.has(att.assessment_id) && typeof att.score === 'number')
        .map((att) => Number(att.score));
      const avgScore =
        courseScores.length > 0
          ? Math.round(courseScores.reduce((sum, s) => sum + s, 0) / courseScores.length)
          : null;

      return {
        id: course.id,
        title: course.title,
        status: course.status,
        level: course.level,
        enrollments: enrolled.length,
        avgProgress,
        avgScore
      };
    });

    const scopedEnrollments = enrollments.filter((e) => courseIds.has(e.course_id));

    const studentRoster = scopedEnrollments.map((e) => {
      const gradeInfo = extractFinalGrade(e.metadata);
      return {
        id: e.id,
        studentName:
          e.display_name || `${e.first_name ?? ''} ${e.last_name ?? ''}`.trim() || e.email,
        email: e.email,
        avatarUrl: e.avatar_url ?? null,
        courseTitle: courseMap.get(e.course_id)?.title ?? 'Course',
        progress: Number(e.progress ?? 0),
        status: e.status,
        finalGrade: gradeInfo.finalGrade,
        letterGrade: gradeInfo.letterGrade,
        gradeRemarks: gradeInfo.gradeRemarks,
        gradedAt: gradeInfo.gradedAt
      };
    });

    const atRiskLearners = evaluateAtRiskLearners(
      scopedEnrollments.map((e) => {
        const courseAssessIds = new Set(
          assessments.filter((a) => a.course_id === e.course_id).map((a) => a.id)
        );
        const learnerScores = attempts
          .filter(
            (att) =>
              att.user_id === e.user_id &&
              courseAssessIds.has(att.assessment_id) &&
              typeof att.score === 'number'
          )
          .map((att) => Number(att.score));
        const avgScore =
          learnerScores.length > 0
            ? Math.round(learnerScores.reduce((sum, s) => sum + s, 0) / learnerScores.length)
            : null;

        const courseSessions = attendanceSessions.filter((s) => s.course_id === e.course_id);
        let missedSessions = 0;
        for (const sess of courseSessions) {
          const rec = attendanceRecords.find(
            (r) => r.session_id === sess.id && r.user_id === e.user_id
          );
          if (rec?.status === 'absent' || (!rec && sess.status === 'closed')) {
            missedSessions += 1;
          }
        }

        return {
          id: e.id,
          userId: e.user_id,
          studentName:
            e.display_name || `${e.first_name ?? ''} ${e.last_name ?? ''}`.trim() || e.email,
          email: e.email,
          avatarUrl: e.avatar_url ?? null,
          courseId: e.course_id,
          courseTitle: courseMap.get(e.course_id)?.title ?? 'Course',
          progress: Number(e.progress ?? 0),
          status: e.status,
          avgScore,
          missedSessions
        };
      })
    );

    return NextResponse.json({ courseStats, studentRoster, atRiskLearners });
  } catch {
    return NextResponse.json({ message: 'Unable to load instructor reports.' }, { status: 500 });
  }
}
