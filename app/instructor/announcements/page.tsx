'use client';

import { Megaphone } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AnnouncementsPanel } from '@/features/dashboard/announcements-panel';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

export default function InstructorAnnouncementsPage() {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const role = session?.user?.user_metadata?.role as 'student' | 'instructor' | 'administrator' | undefined;

  return (
    <div className="container">
      <PageHeader
        icon={Megaphone}
        tone="indigo"
        title="Announcements Studio"
        description="Broadcast course updates, urgent reminders, and pinned notices to your students."
      />
      <AnnouncementsPanel
        canPost
        currentUserId={userId}
        currentUserRole={role ?? 'instructor'}
        variant="full"
      />
    </div>
  );
}
