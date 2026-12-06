'use client';

import Link from 'next/link';
import { CalendarDays, Clock, GraduationCap, Languages, PlayCircle } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { DashboardShell } from '@/features/dashboard/dashboard-shell';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

export default function DashboardPage() {
  const { session } = useSupabaseAuth();
  const firstName = session?.user?.user_metadata?.first_name as string | undefined;

  return (
    <div className="container">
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
            <span className="tag">Current term</span>
            <span className="tag">
              <Clock size={12} /> 18h this week
            </span>
            <span className="tag">
              <CalendarDays size={12} /> 6-day streak
            </span>
            <span className="tag">
              <Languages size={12} /> English
            </span>
          </>
        }
      />

      <DashboardShell role="student" showPortal={false} />
    </div>
  );
}
