import { BookOpen, Presentation, Users } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { CreateContentButton } from '@/features/dashboard/create-content-button';
import { DashboardShell } from '@/features/dashboard/dashboard-shell';
import { getSqliteDb } from '@/lib/sqliteDb';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Instructor workspace' };

export default function InstructorPage() {
  const db = getSqliteDb();
  const courseRow = db.prepare('SELECT COUNT(*) AS cnt FROM courses').get() as { cnt: number };
  const learnerRow = db
    .prepare("SELECT COUNT(*) AS cnt FROM profiles WHERE role = 'student'")
    .get() as { cnt: number };

  const courseCount = courseRow?.cnt ?? 0;
  const learnerCount = learnerRow?.cnt ?? 0;

  return (
    <div className="container">
      <PageHeader
        icon={Presentation}
        tone="yellow"
        title="Instructor workspace"
        description="Build courses, publish assessments, and monitor learner engagement through a single instructor dashboard."
        actions={<CreateContentButton />}
        meta={
          <>
            <span className="tag">Instructor</span>
            <span className="tag">
              <BookOpen size={12} /> {courseCount} {courseCount === 1 ? 'course' : 'courses'}
            </span>
            <span className="tag">
              <Users size={12} /> {learnerCount} {learnerCount === 1 ? 'learner' : 'learners'}
            </span>
          </>
        }
      />

      <DashboardShell role="instructor" showPortal={false} />
    </div>
  );
}
