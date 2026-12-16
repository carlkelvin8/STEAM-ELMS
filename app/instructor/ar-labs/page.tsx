import { Glasses } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { ArVrHub } from '@/features/ar/ar-vr-hub';

export const metadata = { title: 'Instructor AR/VR Studio' };

export default function InstructorArLabsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Glasses}
        tone="yellow"
        title="AR / VR Creator Studio"
        description="Build custom 3D Virtual Reality environments and preview Augmented Reality STEAM modules for your classes."
      />
      <ArVrHub />
    </div>
  );
}
