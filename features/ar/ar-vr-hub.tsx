'use client';

import { useState } from 'react';
import { Box, Glasses, Hammer, Sparkles } from 'lucide-react';
import { ArLabsExperience } from '@/features/ar/ar-labs-experience';
import type { Custom3DModel } from '@/features/vr/custom-model-types';
import { ModelMakerStudio } from '@/features/vr/model-maker';
import { VrCreatorStudio } from '@/features/vr/vr-studio';

type HubTab = 'vr-studio' | 'model-maker' | 'ar-labs';

export function ArVrHub({ defaultTab = 'vr-studio' }: { defaultTab?: HubTab }) {
  const [tab, setTab] = useState<HubTab>(defaultTab);
  const [pendingVrModel, setPendingVrModel] = useState<Custom3DModel | null>(null);

  const handleSendToVr = (model: Custom3DModel) => {
    setPendingVrModel(model);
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
                {tab === 'model-maker' ? 'Sculpt + Live AR + .GLB Export' : 'WebGL + Stereoscopic VR'}
              </span>
            </div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              {tab === 'vr-studio'
                ? 'Build, light, animate, and walk inside your own 3D Virtual Reality worlds — including your custom 3D models!'
                : tab === 'model-maker'
                  ? 'Sculpt custom 3D robots, spaceships, and STEAM models from scratch, preview in Live AR Camera, export .GLB, or send straight to VR.'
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
              padding: '0.45rem 0.85rem',
              background:
                tab === 'vr-studio' ? 'linear-gradient(135deg, #2563eb, #06b6d4)' : 'transparent',
              color: tab === 'vr-studio' ? '#ffffff' : '#94a3b8'
            }}
            onClick={() => setTab('vr-studio')}
          >
            <Glasses size={15} /> VR World Studio
          </button>
          <button
            type="button"
            className="btn btn-sm d-inline-flex align-items-center gap-2 fw-semibold"
            style={{
              borderRadius: '8px',
              border: 'none',
              padding: '0.45rem 0.85rem',
              background:
                tab === 'model-maker' ? 'linear-gradient(135deg, #2563eb, #06b6d4)' : 'transparent',
              color: tab === 'model-maker' ? '#ffffff' : '#94a3b8'
            }}
            onClick={() => setTab('model-maker')}
          >
            <Hammer size={15} /> 3D Model Maker
          </button>
          <button
            type="button"
            className="btn btn-sm d-inline-flex align-items-center gap-2 fw-semibold"
            style={{
              borderRadius: '8px',
              border: 'none',
              padding: '0.45rem 0.85rem',
              background:
                tab === 'ar-labs' ? 'linear-gradient(135deg, #2563eb, #06b6d4)' : 'transparent',
              color: tab === 'ar-labs' ? '#ffffff' : '#94a3b8'
            }}
            onClick={() => setTab('ar-labs')}
          >
            <Box size={15} /> AR STEAM Labs
          </button>
        </div>
      </div>

      {tab === 'vr-studio' ? (
        <VrCreatorStudio
          incomingCustomModel={pendingVrModel}
          onConsumedCustomModel={() => setPendingVrModel(null)}
        />
      ) : tab === 'model-maker' ? (
        <ModelMakerStudio onSendToVr={handleSendToVr} />
      ) : (
        <ArLabsExperience />
      )}
    </div>
  );
}
