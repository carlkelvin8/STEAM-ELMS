import { readFileSync } from 'fs';
import { join } from 'path';
import { ImageResponse } from 'next/og';

export const alt = 'Saint Francis LMS — STEAM Learning & Analytics Platform';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const STEAM_PILLARS = [
  { label: 'Science', color: '#1d9bf0' },
  { label: 'Technology', color: '#5b4de8' },
  { label: 'Engineering', color: '#f2622e' },
  { label: 'Arts', color: '#dc3fa6' },
  { label: 'Mathematics', color: '#14b8a6' }
];

export default function OpenGraphImage() {
  const iconBase64 = readFileSync(join(process.cwd(), 'public', 'icon-512.png')).toString('base64');
  const iconDataUri = `data:image/png;base64,${iconBase64}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #0f0f17 0%, #181829 52%, #111c2d 100%)',
          color: '#fafafa',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          position: 'relative'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '24px'
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={iconDataUri}
            alt="STEAM-CCW Logo"
            width={88}
            height={88}
            style={{ borderRadius: '20px' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: '20px', fontWeight: 700, color: '#93c5fd', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Academic STEAM Platform
            </div>
            <div style={{ fontSize: '56px', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.08 }}>
              Saint Francis LMS
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          <div style={{ fontSize: '30px', color: '#d4d4d8', lineHeight: 1.38, maxWidth: '920px' }}>
            Interactive AR Labs, Auto-Graded Assessments, Live Attendance, Study Streaks, and Real-Time Analytics.
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            {STEAM_PILLARS.map((pillar) => (
              <div
                key={pillar.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 18px',
                  borderRadius: '999px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  fontSize: '20px',
                  fontWeight: 600,
                  color: '#fafafa'
                }}
              >
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '999px',
                    background: pillar.color
                  }}
                />
                {pillar.label}
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255,255,255,0.12)',
            paddingTop: '24px',
            fontSize: '20px',
            color: '#a1a1aa'
          }}
        >
          <span>Installable PWA · Offline-Ready Local SQLite</span>
          <span style={{ color: '#818cf8', fontWeight: 700 }}>saintfrancis.edu</span>
        </div>
      </div>
    ),
    size
  );
}
