'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Box, Glasses, Globe, Hammer, Sparkles } from 'lucide-react';
import type { Custom3DModel } from '@/features/vr/custom-model-types';
import { VrClassGallery } from '@/features/vr/vr-class-gallery';
import type { VrViewMode, VrWorldProject } from '@/features/vr/vr-types';
import { StudioLoadingSkeleton, WebglErrorBoundary } from '@/features/vr/webgl-error-boundary';
import '@/features/vr/vr-studio.css';

const VrCreatorStudio = dynamic(
  () => import('@/features/vr/vr-studio').then((m) => m.VrCreatorStudio),
  {
    ssr: false,
    loading: () => <StudioLoadingSkeleton label="Booting 3D VR World Studio..." />
  }
);

const ModelMakerStudio = dynamic(
  () => import('@/features/vr/model-maker').then((m) => m.ModelMakerStudio),
  {
    ssr: false,
    loading: () => <StudioLoadingSkeleton label="Booting 3D Model Maker & Live AR..." />
  }
);

const ArLabsExperience = dynamic(
  () => import('@/features/ar/ar-labs-experience').then((m) => m.ArLabsExperience),
  {
    ssr: false,
    loading: () => <StudioLoadingSkeleton label="Loading Augmented Reality STEAM Labs..." />
  }
);

type HubTab = 'vr-studio' | 'model-maker' | 'gallery' | 'ar-labs';

export function ArVrHub({ defaultTab = 'vr-studio' }: { defaultTab?: HubTab }) {
  const [tab, setTab] = useState<HubTab>(defaultTab);
  const [pendingVrModel, setPendingVrModel] = useState<Custom3DModel | null>(null);
  const [galleryWorld, setGalleryWorld] = useState<{
    project: VrWorldProject;
    mode: VrViewMode;
    key: number;
  } | null>(null);

  const handleSendToVr = (model: Custom3DModel) => {
    setGalleryWorld(null);
    setPendingVrModel(model);
    setTab('vr-studio');
  };

  const handleOpenGalleryWorld = (project: VrWorldProject, autoPlay = true) => {
    setGalleryWorld({
      project,
      mode: autoPlay ? 'walkthrough' : 'editor',
      key: Date.now()
    });
    setTab('vr-studio');
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div
        className="d-flex flex-wrap align-items-center justify-content-between gap-3 p-3 rounded-4"
        style={{
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.94), rgba(23, 37, 84, 0.9))',
          border: '1px solid rgba(56, 189, 248, 0.28)',
          color: '#f8fafc'
        }}
      >
        <div className="d-flex align-items-center gap-3">
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-3"
            style={{
              width: 44,
              height: 44,
              background: 'linear-gradient(135deg, #2563eb, #06b6d4)',
              color: '#ffffff',
              boxShadow: '0 8px 20px rgba(6, 182, 212, 0.35)'
            }}
          >
            {tab === 'vr-studio' ? (
              <Glasses size={22} />
            ) : tab === 'model-maker' ? (
              <Hammer size={22} />
            ) : tab === 'gallery' ? (
              <Globe size={22} />
            ) : (
              <Box size={22} />
            )}
          </div>
          <div>
            <div className="fw-bold d-flex align-items-center gap-2 flex-wrap" style={{ fontSize: '1.02rem' }}>
              {tab === 'vr-studio'
                ? 'Immersive 3D VR World Creator Studio'
                : tab === 'model-maker'
                  ? 'Custom 3D Model Maker (for VR & Live AR)'
                  : tab === 'gallery'
                    ? 'Class VR Gallery & Submissions'
                    : 'Augmented Reality STEAM Labs'}
              <span
                className="badge rounded-pill"
                style={{
                  background: 'rgba(6, 182, 212, 0.22)',
                  color: '#67e8f9',
                  border: '1px solid rgba(34, 211, 238, 0.45)',
                  fontSize: '0.68rem'
                }}
              >
                <Sparkles size={11} className="me-1" />
                {tab === 'model-maker'
                  ? 'Sculpt + Live AR + .GLB'
                  : tab === 'gallery'
                    ? 'Cloud Saved + QR Share + Grading'
                    : 'WebGL + Stereoscopic VR'}
              </span>
            </div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              {tab === 'vr-studio'
                ? 'Build, light, animate, publish, and walk inside your own 3D Virtual Reality worlds!'
                : tab === 'model-maker'
                  ? 'Sculpt custom 3D robots, spaceships, and STEAM models, preview in Live AR Camera, export .GLB, or send to VR.'
                  : tab === 'gallery'
                    ? 'Explore classmate VR worlds, scan QR codes for mobile VR headsets, and review instructor grades.'
                    : 'Explore interactive Solar System, Molecular Chemistry, and 3D Polyhedra models with live camera AR HUD.'}
            </div>
          </div>
        </div>

        <div
          className="d-inline-flex flex-wrap p-1 rounded-3 gap-1"
          style={{
            background: 'rgba(2, 6, 23, 0.72)',
            border: '1px solid rgba(148, 163, 184, 0.2)'
          }}
          role="tablist"
          aria-label="AR/VR Studio Mode"
        >
          <button
            type="button"
            className="btn btn-sm d-inline-flex align-items-center gap-2 fw-semibold"
            style={{
              borderRadius: '8px',
              border: 'none',
              padding: '0.45rem 0.8rem',
              background:
                tab === 'vr-studio' ? 'linear-gradient(135deg, #2563eb, #06b6d4)' : 'transparent',
              color: tab === 'vr-studio' ? '#ffffff' : '#94a3b8'
            }}
            onClick={() => {
              setGalleryWorld(null);
              setTab('vr-studio');
            }}
          >
            <Glasses size={15} /> VR Studio
          </button>
          <button
            type="button"
            className="btn btn-sm d-inline-flex align-items-center gap-2 fw-semibold"
            style={{
              borderRadius: '8px',
              border: 'none',
              padding: '0.45rem 0.8rem',
              background:
                tab === 'model-maker' ? 'linear-gradient(135deg, #2563eb, #06b6d4)' : 'transparent',
              color: tab === 'model-maker' ? '#ffffff' : '#94a3b8'
            }}
            onClick={() => setTab('model-maker')}
          >
            <Hammer size={15} /> 3D Maker
          </button>
          <button
            type="button"
            className="btn btn-sm d-inline-flex align-items-center gap-2 fw-semibold"
            style={{
              borderRadius: '8px',
              border: 'none',
              padding: '0.45rem 0.8rem',
              background:
                tab === 'gallery' ? 'linear-gradient(135deg, #2563eb, #06b6d4)' : 'transparent',
              color: tab === 'gallery' ? '#ffffff' : '#94a3b8'
            }}
            onClick={() => setTab('gallery')}
          >
            <Globe size={15} /> Class Gallery
          </button>
          <button
            type="button"
            className="btn btn-sm d-inline-flex align-items-center gap-2 fw-semibold"
            style={{
              borderRadius: '8px',
              border: 'none',
              padding: '0.45rem 0.8rem',
              background:
                tab === 'ar-labs' ? 'linear-gradient(135deg, #2563eb, #06b6d4)' : 'transparent',
              color: tab === 'ar-labs' ? '#ffffff' : '#94a3b8'
            }}
            onClick={() => setTab('ar-labs')}
          >
            <Box size={15} /> AR Labs
          </button>
        </div>
      </div>

      {tab === 'vr-studio' ? (
        <WebglErrorBoundary title="VR World Studio Graphics Paused">
          <VrCreatorStudio
            key={galleryWorld?.key ?? 'default-vr-studio'}
            initialProject={galleryWorld?.project}
            initialViewMode={galleryWorld?.mode}
            incomingCustomModel={pendingVrModel}
            onConsumedCustomModel={() => setPendingVrModel(null)}
          />
        </WebglErrorBoundary>
      ) : tab === 'model-maker' ? (
        <WebglErrorBoundary title="3D Model Maker Graphics Paused">
          <ModelMakerStudio onSendToVr={handleSendToVr} />
        </WebglErrorBoundary>
      ) : tab === 'gallery' ? (
        <VrClassGallery onOpenWorld={handleOpenGalleryWorld} />
      ) : (
        <WebglErrorBoundary title="AR Labs Graphics Paused">
          <ArLabsExperience />
        </WebglErrorBoundary>
      )}
    </div>
  );
}
