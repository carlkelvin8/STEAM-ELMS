import Link from 'next/link';
import { Building2, FileText, HeartPulse, Users } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { DashboardShell } from '@/features/dashboard/dashboard-shell';
import { getSqliteDb } from '@/lib/sqliteDb';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administrator console' };

export default function AdminPage() {
  const db = getSqliteDb();
  const instRow = db.prepare('SELECT COUNT(*) AS cnt FROM institutions').get() as { cnt: number };
  const userRow = db.prepare('SELECT COUNT(*) AS cnt FROM app_users').get() as { cnt: number };

  const institutionCount = instRow?.cnt ?? 0;
  const userCount = userRow?.cnt ?? 0;

  return (
    <div className="container">
      <PageHeader
        icon={Building2}
        tone="teal"
        title="Administrator console"
        description="Manage roles, system settings, and platform-wide analytics from the administrator dashboard."
        actions={
          <Link href="/admin/reports" className="btn btn-primary">
            <FileText size={16} /> View reports
          </Link>
        }
        meta={
          <>
            <span className="tag">Administrator</span>
            <span className="tag">
              <Building2 size={12} /> {institutionCount}{' '}
              {institutionCount === 1 ? 'institution' : 'institutions'}
            </span>
            <span className="tag">
              <Users size={12} /> {userCount} {userCount === 1 ? 'user' : 'users'}
            </span>
            <span className="tag">
              <HeartPulse size={12} /> All systems normal
            </span>
          </>
        }
      />

      <DashboardShell role="administrator" showPortal={false} />
    </div>
  );
}
