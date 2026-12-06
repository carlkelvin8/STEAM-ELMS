import { Users } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AdminPortal } from '@/features/dashboard/admin-portal';

export const metadata = { title: 'User Management' };

export default function AdminUsersPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Users}
        tone="teal"
        title="User Management"
        description="View and manage platform user accounts across student, instructor, and admin roles."
      />
      <AdminPortal section="users" />
    </div>
  );
}
