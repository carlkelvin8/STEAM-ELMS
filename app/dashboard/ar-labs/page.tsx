import { Box } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { ArLabsExperience } from '@/features/ar/ar-labs-experience';

export const metadata = { title: 'AR Labs' };

export default function StudentArLabsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Box}
        tone="blue"
        title="Augmented Reality STEAM Labs"
        description="Explore interactive 3D Solar System, Molecular Chemistry, and Geometry models in AR."
      />
      <ArLabsExperience />
    </div>
  );
}
