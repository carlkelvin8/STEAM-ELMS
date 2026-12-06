export type LearningMaterialItem = {
  id: string;
  lesson_id: string;
  title: string;
  material_type: 'video' | 'document' | 'presentation' | 'link' | 'resource';
  source_url: string;
  created_at: string;
};

export async function fetchMaterials(lessonId: string): Promise<LearningMaterialItem[]> {
  const response = await fetch(`/api/lms/materials?lesson_id=${encodeURIComponent(lessonId)}`);
  if (!response.ok) {
    throw new Error('Unable to load learning materials');
  }
  return response.json();
}

export async function createMaterial(payload: {
  lesson_id: string;
  title: string;
  material_type: LearningMaterialItem['material_type'];
  source_url: string;
}): Promise<LearningMaterialItem> {
  const response = await fetch('/api/lms/materials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to add material');
  }
  return response.json();
}

export async function deleteMaterial(id: string): Promise<void> {
  const response = await fetch(`/api/lms/materials?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to delete material');
  }
}
