import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/apiAuth';
import { calculateLearnerXp, rankLeaderboard } from '@/lib/gamification';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  try {
    const db = getSqliteDb();
    const students = db
      .prepare(
        `SELECT p.user_id, p.display_name, p.first_name, p.last_name, p.avatar_url
         FROM profiles p
         WHERE p.role = 'student'`
      )
      .all() as Array<{
      user_id: string;
      display_name: string | null;
      first_name: string;
      last_name: string;
      avatar_url: string | null;
    }>;

    const enrollments = db
      .prepare(`SELECT user_id, progress, status FROM enrollments WHERE status != 'dropped'`)
      .all() as Array<{ user_id: string; progress: number; status: string }>;

    const attempts = db
      .prepare(`SELECT user_id, score FROM attempts`)
      .all() as Array<{ user_id: string; score: number | null }>;

    const rawEntries = students.map((student) => {
      const userEnrollments = enrollments.filter((e) => e.user_id === student.user_id);
      const userAttempts = attempts.filter((a) => a.user_id === student.user_id);
      const totalProgress = userEnrollments.reduce((sum, e) => sum + Number(e.progress ?? 0), 0);
      const completedCourses = userEnrollments.filter(
        (e) => e.status === 'completed' || e.progress >= 100
      ).length;
      const scoredAttempts = userAttempts.filter((a) => typeof a.score === 'number');
      const averageScore =
        scoredAttempts.length > 0
          ? scoredAttempts.reduce((sum, a) => sum + Number(a.score ?? 0), 0) / scoredAttempts.length
          : 0;

      const name =
        student.display_name ||
        `${student.first_name} ${student.last_name}`.trim() ||
        'Student';

      return {
        userId: student.user_id,
        name,
        avatarUrl: student.avatar_url ?? null,
        completedCourses,
        xp: calculateLearnerXp({
          totalProgress,
          completedCourses,
          attemptsCount: userAttempts.length,
          averageScore
        })
      };
    });

    return NextResponse.json(rankLeaderboard(rawEntries).slice(0, 10));
  } catch {
    return NextResponse.json({ message: 'Unable to load leaderboard.' }, { status: 500 });
  }
}
