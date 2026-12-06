import { ClipboardCheck } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { StudentPortal } from '@/features/dashboard/student-portal';

export const metadata = { title: 'Assessments' };

export default function StudentAssessmentsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={ClipboardCheck}
        tone="blue"
        title="Assessments & Quizzes"
        description="Complete open quizzes, assignments, and view your graded results."
      />
      <StudentPortal section="assessments" />
    </div>
  );
}
