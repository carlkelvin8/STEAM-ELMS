import { NextResponse } from 'next/server';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawCode = url.searchParams.get('code')?.trim().toUpperCase() ?? '';
  if (!rawCode) {
    return NextResponse.json({ message: 'Certificate code is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT
         e.id AS enrollment_id,
         e.status,
         e.progress,
         e.completed_at,
         e.updated_at,
         c.title AS course_title,
         p.display_name,
         p.first_name,
         p.last_name
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       LEFT JOIN profiles p ON p.user_id = e.user_id
       WHERE e.status = 'completed' OR e.progress >= 100`
    )
    .all() as Array<{
    enrollment_id: string;
    status: string;
    progress: number;
    completed_at: string | null;
    updated_at: string;
    course_title: string;
    display_name: string | null;
    first_name: string | null;
    last_name: string | null;
  }>;

  const matched = rows.find((row) => {
    const code = `SF-LMS-${row.enrollment_id.slice(0, 8).toUpperCase()}`;
    return code === rawCode;
  });

  if (!matched) {
    return NextResponse.json({ valid: false, message: 'Certificate code not found.' }, { status: 404 });
  }

  const learnerName =
    matched.display_name ||
    `${matched.first_name ?? ''} ${matched.last_name ?? ''}`.trim() ||
    'Verified Learner';

  return NextResponse.json({
    valid: true,
    code: rawCode,
    learnerName,
    courseTitle: matched.course_title,
    issuedAt: matched.completed_at ?? matched.updated_at,
    status: 'issued'
  });
}
