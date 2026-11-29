import Link from 'next/link';
import { Building2, FileText, HeartPulse, Users } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { DashboardShell } from '@/features/dashboard/dashboard-shell';

export const metadata = { title: 'Administrator console' };

export default function AdminPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Building2}
        tone="teal"
        title="Administrator console"
        description="Manage roles, system settings, and platform-wide analytics from the administrator dashboard."
        actions={
          <Link href="/admin#reports" className="btn btn-primary">
            <FileText size={16} /> View reports
          </Link>
        }
        meta={
          <>
            <span className="tag">Administrator</span>
            <span className="tag">
              <Building2 size={12} /> 14 institutions
            </span>
            <span className="tag">
              <Users size={12} /> 9,432 users
            </span>
            <span className="tag">
              <HeartPulse size={12} /> All systems normal
            </span>
          </>
        }
      />

      <DashboardShell role="administrator" />
    </div>
  );
}
