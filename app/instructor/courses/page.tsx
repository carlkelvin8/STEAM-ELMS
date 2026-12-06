import { BookOpen } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { InstructorPortal } from '@/features/dashboard/instructor-portal';

export const metadata = { title: 'Courses & Builder' };

export default function InstructorCoursesPage() {
  return (
    <div className="container">
      <PageHeader
        icon={BookOpen}
        tone="yellow"
        title="Courses & Content Builder"
        description="Create courses, organize modules, publish lessons, and upload learning materials."
      />
      <InstructorPortal />
    </div>
  );
}
