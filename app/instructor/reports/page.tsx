import { BarChart3 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { DashboardShell } from '@/features/dashboard/dashboard-shell';
import { InstructorRoster } from '@/features/dashboard/instructor-roster';

export const metadata = { title: 'Instructor Reports' };

export default function InstructorReportsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={BarChart3}
        tone="yellow"
        title="Learner Reports & Insights"
        description="Monitor course engagement, lesson delivery, and assessment completion."
      />
      <DashboardShell role="instructor" showPortal={false} />
      <InstructorRoster />
    </div>
  );
}
