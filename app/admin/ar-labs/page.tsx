import { Glasses } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { ArVrHub } from '@/features/ar/ar-vr-hub';

export const metadata = { title: 'Platform AR/VR Studio' };

export default function AdminArLabsPage() {
  return (
    <div className="container">
      <PageHeader
        icon={Glasses}
        tone="teal"
        title="Platform AR / VR Studio"
        description="Build, preview, and test immersive 3D Virtual Reality worlds and Augmented Reality STEAM labs across the platform."
      />
      <ArVrHub />
    </div>
  );
}
