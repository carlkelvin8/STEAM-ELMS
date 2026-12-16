'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Clock, GraduationCap, Languages, PlayCircle } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AnalyticsCharts } from '@/features/dashboard/analytics-charts';
import { DashboardShell } from '@/features/dashboard/dashboard-shell';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { fetchStudentPortalData } from '@/services/studentPortalService';

export default function DashboardPage() {
  const { session } = useSupabaseAuth();
  const firstName = session?.user?.user_metadata?.first_name as string | undefined;
  const userId = session?.user?.id;
  const [courseCount, setCourseCount] = useState<number | null>(null);
  const [hoursLogged, setHoursLogged] = useState<number | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchStudentPortalData(userId)
      .then((bundle) => {
        if (!active) return;
        setCourseCount(bundle.enrollments.length);
        setHoursLogged(bundle.history.reduce((sum, item) => sum + item.value, 0));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <div className="container pb-5 d-flex flex-column gap-4">
      <PageHeader
        icon={GraduationCap}
        tone="blue"
        title={firstName ? `Welcome back, ${firstName}` : 'Welcome back to your workspace'}
        description="Access your personalized learning tools, progress reports, and collaboration feed from one centralized dashboard."
        actions={
          <Link href="/dashboard/lessons" className="btn btn-primary">
            <PlayCircle size={16} /> Continue learning
          </Link>
        }
        meta={
          <>
            <span className="tag">Student</span>
            <span className="tag">
              <BookOpen size={12} />{' '}
              {courseCount === null ? 'Loading courses…' : `${courseCount} ${courseCount === 1 ? 'course' : 'courses'}`}
            </span>
            <span className="tag">
              <Clock size={12} /> {hoursLogged === null ? '…' : `${hoursLogged}h logged`}
            </span>
            <span className="tag">
              <Languages size={12} /> English
            </span>
          </>
        }
      />

      <DashboardShell role="student" showPortal={false} />
      <AnalyticsCharts />
    </div>
  );
}
