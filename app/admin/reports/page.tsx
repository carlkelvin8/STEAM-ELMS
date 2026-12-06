import { FileText } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AdminPortal } from '@/features/dashboard/admin-portal';

export const metadata = { title: 'Reports' };

export default function AdminReportsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={FileText}
        tone="teal"
        title="Platform Reports"
        description="View generated reports and scheduled reporting status."
      />
      <AdminPortal section="reports" />
    </div>
  );
}
