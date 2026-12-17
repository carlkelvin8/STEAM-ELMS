'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, Award, Glasses } from 'lucide-react';
import type { CloudVrWorldRecord } from '@/features/vr/vr-class-gallery';
import { StudioLoadingSkeleton, WebglErrorBoundary } from '@/features/vr/webgl-error-boundary';
import '@/features/vr/vr-studio.css';

const VrCreatorStudio = dynamic(
  () => import('@/features/vr/vr-studio').then((m) => m.VrCreatorStudio),
  {
    ssr: false,
    loading: () => <StudioLoadingSkeleton label="Loading Shared VR World..." />
  }
);

export function VrPublicViewer({ worldId }: { worldId: string }) {
  const [record, setRecord] = useState<CloudVrWorldRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/lms/vr-worlds?id=${encodeURIComponent(worldId)}`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { message?: string };
          throw new Error(body.message || 'VR world not found or private.');
        }
        return (await res.json()) as CloudVrWorldRecord;
      })
      .then((data) => {
        if (active) setRecord(data);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [worldId]);

  if (loading) {
    return (
      <div className="container pb-4" style={{ paddingTop: '5.5rem' }}>
        <StudioLoadingSkeleton label="Loading Shared VR World..." />
      </div>
    );
  }

  if (error || !record?.project) {
    return (
      <div className="container pb-5 text-center" style={{ paddingTop: '5.5rem' }}>
        <div
          className="rounded-4 p-5 mx-auto"
          style={{
            maxWidth: 520,
            background: '#0f172a',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            color: '#f8fafc'
          }}
        >
          <Glasses size={36} style={{ color: '#38bdf8' }} className="mb-3" />
          <h3 className="fw-bold">VR World Unavailable</h3>
          <p className="text-secondary mb-4">{error || 'This VR world could not be loaded.'}</p>
          <Link href="/dashboard/ar-labs" className="btn btn-primary">
            <ArrowLeft size={16} className="me-2" /> Open VR Creator Studio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container pb-4 d-flex flex-column gap-3" style={{ paddingTop: '5.5rem' }}>
      <div
        className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 rounded-4"
        style={{
          background: 'linear-gradient(135deg, #0f172a, #172554)',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          color: '#f8fafc'
        }}
      >
        <div>
          <div className="fw-bold d-flex align-items-center gap-2" style={{ fontSize: '1.08rem' }}>
            <Glasses size={18} style={{ color: '#38bdf8' }} />
            {record.name}
            {record.grade_score !== null && (
              <span
                className="badge rounded-pill d-inline-flex align-items-center gap-1"
                style={{ background: '#10b981', color: '#022c22', fontSize: '0.72rem' }}
              >
                <Award size={12} /> {record.grade_score}/100
              </span>
            )}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
            Created by <strong>{record.author_name}</strong> · Click <strong>VR Headset</strong> + Fullscreen on mobile!
          </div>
        </div>
        <Link href="/dashboard/ar-labs" className="btn btn-sm btn-outline-light d-inline-flex align-items-center gap-2">
          <ArrowLeft size={14} /> Back to Studio
        </Link>
      </div>

      <WebglErrorBoundary title="Shared VR World Paused">
        <VrCreatorStudio initialProject={record.project} initialViewMode="walkthrough" />
      </WebglErrorBoundary>
    </div>
  );
}
