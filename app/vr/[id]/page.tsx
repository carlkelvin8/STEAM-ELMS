import { VrPublicViewer } from '@/features/vr/vr-public-viewer';

export const metadata = {
  title: 'Shared VR World Tour'
};

export default async function SharedVrWorldPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <VrPublicViewer worldId={id} />;
}
