import { Flag } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AdminPortal } from '@/features/dashboard/admin-portal';

export const metadata = { title: 'Content Moderation' };

export default function AdminModerationPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Flag}
        tone="teal"
        title="Content Moderation"
        description="Review flagged submissions, course updates, and moderation queues."
      />
      <AdminPortal section="moderation" />
    </div>
  );
}
