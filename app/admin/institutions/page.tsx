import { Building2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AdminPortal } from '@/features/dashboard/admin-portal';

export const metadata = { title: 'Institutions' };

export default function AdminInstitutionsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Building2}
        tone="teal"
        title="Institution Management"
        description="Monitor institution sites, active users, and course adoption."
      />
      <AdminPortal section="institutions" />
    </div>
  );
}
