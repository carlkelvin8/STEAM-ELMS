import { BookOpen } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { StudentPortal } from '@/features/dashboard/student-portal';

export const metadata = { title: 'Enrollments' };

export default function StudentEnrollmentsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={BookOpen}
        tone="blue"
        title="My Enrollments"
        description="Track your active courses, completion progress, and weekly study momentum."
      />
      <StudentPortal section="enrollments" />
    </div>
  );
}
