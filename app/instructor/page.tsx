import { BookOpen, Presentation, Users } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { CreateContentButton } from '@/features/dashboard/create-content-button';
import { DashboardShell } from '@/features/dashboard/dashboard-shell';

export const metadata = { title: 'Instructor workspace' };

export default function InstructorPage() {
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
              <BookOpen size={12} /> 12 active courses
            </span>
            <span className="tag">
              <Users size={12} /> 1,248 learners
            </span>
          </>
        }
      />

      <DashboardShell role="instructor" />
    </div>
  );
}
