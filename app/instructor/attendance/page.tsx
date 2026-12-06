'use client';

import { CalendarCheck } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { InstructorAttendance } from '@/features/dashboard/instructor-attendance';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

export default function InstructorAttendancePage() {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id ?? '';

  return (
    <div className="container">
      <PageHeader
        icon={CalendarCheck}
        tone="yellow"
        title="Attendance Management"
        description="Open class check-in sessions, generate attendance codes, and mark student roll call."
      />
      {userId ? (
        <InstructorAttendance userId={userId} />
      ) : (
        <p className="small text-muted">Loading instructor session…</p>
      )}
    </div>
  );
}
