import { CalendarCheck } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { StudentAttendance } from '@/features/dashboard/student-attendance';

export const metadata = { title: 'Attendance' };

export default function StudentAttendancePage() {
  return (
    <div className="container">
      <PageHeader
        icon={CalendarCheck}
        tone="blue"
        title="My Attendance"
        description="Check in to open class sessions and review your attendance history."
      />
      <StudentAttendance />
    </div>
  );
}
