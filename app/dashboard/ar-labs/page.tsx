import { Glasses } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { ArVrHub } from '@/features/ar/ar-vr-hub';

export const metadata = { title: 'AR/VR Studio' };

export default function StudentArLabsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Glasses}
        tone="blue"
        title="AR / VR STEAM Creator Studio"
        description="Design and walk inside your own 3D Virtual Reality worlds, or explore interactive Augmented Reality STEAM labs."
      />
      <ArVrHub />
    </div>
  );
}
