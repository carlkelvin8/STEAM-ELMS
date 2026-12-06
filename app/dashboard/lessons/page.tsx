import { PlayCircle } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { StudentPortal } from '@/features/dashboard/student-portal';

export const metadata = { title: 'Lessons' };

export default function StudentLessonsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={PlayCircle}
        tone="blue"
        title="Lesson Queue"
        description="Continue your upcoming lessons and review course materials."
      />
      <StudentPortal section="lessons" />
    </div>
  );
}
