import { Settings2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AdminPortal } from '@/features/dashboard/admin-portal';

export const metadata = { title: 'System Configuration' };

export default function AdminConfigurationPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Settings2}
        tone="teal"
        title="System Configuration"
        description="Inspect platform settings, authentication status, and operational controls."
      />
      <AdminPortal section="configuration" />
    </div>
  );
}
