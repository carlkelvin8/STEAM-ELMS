import { Award } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { StudentPortal } from '@/features/dashboard/student-portal';

export const metadata = { title: 'Certificates' };

export default function StudentCertificatesPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Award}
        tone="blue"
        title="Certificates"
        description="View your earned course credentials and completion verification codes."
      />
      <StudentPortal section="certificates" />
    </div>
  );
}
