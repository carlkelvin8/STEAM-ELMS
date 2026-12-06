import { Box } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { ArLabsExperience } from '@/features/ar/ar-labs-experience';

export const metadata = { title: 'Platform AR Labs' };

export default function AdminArLabsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Box}
        tone="teal"
        title="Platform AR Labs"
        description="Preview and test the 3 Augmented Reality STEAM experiences enabled across the platform."
      />
      <ArLabsExperience />
    </div>
  );
}
