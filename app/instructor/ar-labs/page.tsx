import { Box } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { ArLabsExperience } from '@/features/ar/ar-labs-experience';

export const metadata = { title: 'Instructor AR Labs' };

export default function InstructorArLabsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Box}
        tone="yellow"
        title="AR Labs Studio"
        description="Preview interactive 3D Augmented Reality STEAM modules for your classes."
      />
      <ArLabsExperience />
    </div>
  );
}
