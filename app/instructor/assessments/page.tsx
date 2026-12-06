'use client';

import { ClipboardCheck } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AssessmentBuilder } from '@/features/dashboard/assessment-builder';
import { GradingQueue } from '@/features/dashboard/grading-queue';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

export default function InstructorAssessmentsPage() {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id ?? '';
  const isAdmin = session?.user?.user_metadata?.role === 'administrator';

  return (
    <div className="container">
      <PageHeader
        icon={ClipboardCheck}
        tone="yellow"
        title="Assessment Builder"
        description="Create quizzes and assignments, manage question banks, and grade submissions."
      />
      {userId ? (
        <>
          <AssessmentBuilder userId={userId} allowAllCourses={isAdmin} />
          <GradingQueue userId={userId} />
        </>
      ) : (
        <p className="small text-muted">Loading instructor session…</p>
      )}
    </div>
  );
}
