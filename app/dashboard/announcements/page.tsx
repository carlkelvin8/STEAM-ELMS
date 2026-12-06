'use client';

import { Megaphone } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AnnouncementsPanel } from '@/features/dashboard/announcements-panel';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

export default function StudentAnnouncementsPage() {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;

  return (
    <div className="container">
      <PageHeader
        icon={Megaphone}
        tone="indigo"
        title="Announcements & Updates"
        description="Stay up to date with pinned notices, class schedules, and reminders from your teachers."
      />
      <AnnouncementsPanel
        canPost={false}
        currentUserId={userId}
        currentUserRole="student"
        variant="full"
      />
    </div>
  );
}
