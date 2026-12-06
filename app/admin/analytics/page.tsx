import { BarChart3 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AdminPortal } from '@/features/dashboard/admin-portal';

export const metadata = { title: 'Platform Analytics' };

export default function AdminAnalyticsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={BarChart3}
        tone="teal"
        title="Platform Analytics"
        description="Analyze engagement, adoption, and system-wide learning metrics."
      />
      <AdminPortal section="analytics" />
    </div>
  );
}
