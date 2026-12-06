import { Calendar } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { ScheduleCalendar } from '@/features/dashboard/schedule-calendar';

export const metadata = { title: 'Calendar & Deadlines' };

export default function StudentCalendarPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Calendar}
        tone="indigo"
        title="Calendar & Deadlines"
        description="Unified weekly view of upcoming quiz due dates, open attendance sessions, and pinned notices."
      />
      <ScheduleCalendar role="student" />
    </div>
  );
}
