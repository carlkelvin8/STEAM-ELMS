import { BarChart3 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { StudentPortal } from '@/features/dashboard/student-portal';

export const metadata = { title: 'Learning Analytics' };

export default function StudentAnalyticsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={BarChart3}
        tone="blue"
        title="Learning Analytics"
        description="Review your study hours, weekly trends, and activity insights."
      />
      <StudentPortal section="analytics" />
    </div>
  );
}
