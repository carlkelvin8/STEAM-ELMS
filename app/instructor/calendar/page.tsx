import { Calendar } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { ScheduleCalendar } from '@/features/dashboard/schedule-calendar';

export const metadata = { title: 'Teaching Calendar' };

export default function InstructorCalendarPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Calendar}
        tone="indigo"
        title="Teaching Schedule & Deadlines"
        description="Track upcoming assessment due dates, open attendance sessions, and pinned announcements."
      />
      <ScheduleCalendar role="instructor" />
    </div>
  );
}
