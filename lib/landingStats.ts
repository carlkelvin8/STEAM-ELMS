import { getSqliteDb } from './sqliteDb.ts';

export interface LandingStat {
  value: string;
  label: string;
}

export function getLandingStats(): LandingStat[] {
  try {
    const db = getSqliteDb();
    const learnerRow = db
      .prepare(`SELECT COUNT(*) AS cnt FROM profiles WHERE role = 'student'`)
      .get() as { cnt?: number } | undefined;
    const courseRow = db
      .prepare(`SELECT COUNT(*) AS cnt FROM courses WHERE status = 'published'`)
      .get() as { cnt?: number } | undefined;
    const completionRow = db
      .prepare(`SELECT AVG(progress) AS avg_progress, COUNT(*) AS cnt FROM enrollments WHERE status != 'dropped'`)
      .get() as { avg_progress?: number | null; cnt?: number } | undefined;

    const learners = Number(learnerRow?.cnt ?? 0);
    const courses = Number(courseRow?.cnt ?? 0);
    const avgCompletion =
      completionRow && Number(completionRow.cnt ?? 0) > 0 && completionRow.avg_progress != null
        ? Math.round(Number(completionRow.avg_progress))
        : 0;

    return [
      { value: learners.toLocaleString('en-US'), label: 'Active learners' },
      { value: courses.toLocaleString('en-US'), label: 'Published courses' },
      { value: `${avgCompletion}%`, label: 'Average completion rate' },
      { value: '3', label: 'Role-tailored workspaces' }
    ];
  } catch {
    return [
      { value: '0', label: 'Active learners' },
      { value: '0', label: 'Published courses' },
      { value: '0%', label: 'Average completion rate' },
      { value: '3', label: 'Role-tailored workspaces' }
    ];
  }
}
