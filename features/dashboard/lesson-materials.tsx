'use client';

import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Paperclip, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  createMaterial,
  deleteMaterial,
  fetchMaterials,
  LearningMaterialItem
} from '@/services/materialService';

export function LessonMaterials({
  lessonId,
  canEdit = false
}: {
  lessonId: string;
  canEdit?: boolean;
}) {
  const [materials, setMaterials] = useState<LearningMaterialItem[]>([]);
  const [title, setTitle] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [materialType, setMaterialType] = useState<LearningMaterialItem['material_type']>('document');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setMaterials(await fetchMaterials(lessonId));
    } catch {
      setMaterials([]);
    }
  }, [lessonId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async () => {
    if (!title.trim() || !sourceUrl.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createMaterial({
        lesson_id: lessonId,
        title: title.trim(),
        material_type: materialType,
        source_url: sourceUrl.trim()
      });
      setTitle('');
      setSourceUrl('');
      await load();
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to attach material.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await deleteMaterial(id);
      setMaterials((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to remove material.');
    }
  };

  return (
    <div className="border-top pt-3 mt-2">
      <p className="small fw-semibold text-strong d-flex align-items-center gap-1 mb-2">
        <Paperclip size={14} /> Learning materials ({materials.length})
      </p>
      {error ? (
        <p className="small text-danger mb-2" role="alert">
          {error}
        </p>
      ) : null}

      {materials.length === 0 ? (
        <p className="small text-muted mb-2">No additional materials attached to this lesson.</p>
      ) : (
        <div className="d-grid gap-2 mb-2">
          {materials.map((item) => (
            <div
              key={item.id}
              className="rounded-3 border p-2 px-3 d-flex align-items-center justify-content-between gap-2"
            >
              <div className="d-flex align-items-center gap-2 min-w-0">
                <Badge variant="secondary">{item.material_type}</Badge>
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="small fw-semibold text-truncate text-decoration-none d-inline-flex align-items-center gap-1"
                >
                  {item.title} <ExternalLink size={12} />
                </a>
              </div>
              {canEdit ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${item.title}`}
                  onClick={() => handleDelete(item.id)}
                >
                  <Trash2 size={13} />
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      )}

      {canEdit ? (
        <div className="row g-2 align-items-center mt-1">
          <div className="col-md-4">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Material title"
            />
          </div>
          <div className="col-md-3">
            <Select
              value={materialType}
              onChange={(e) => setMaterialType(e.target.value as LearningMaterialItem['material_type'])}
            >
              <option value="document">Document</option>
              <option value="video">Video</option>
              <option value="presentation">Slides</option>
              <option value="link">Link</option>
              <option value="resource">Resource</option>
            </Select>
          </div>
          <div className="col-md-3">
            <Input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://... or /uploads/..."
            />
          </div>
          <div className="col-md-2 d-flex justify-content-end">
            <Button size="sm" onClick={handleAdd} disabled={saving || !title.trim() || !sourceUrl.trim()}>
              {saving ? 'Adding…' : 'Attach'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
