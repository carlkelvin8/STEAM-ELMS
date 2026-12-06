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
          <svg width="88" height="88" viewBox="0 0 64 64" fill="none">
            <defs>
              <linearGradient id="ogLogoGrad" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#4f46e5" />
                <stop offset="55%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#0ea5e9" />
              </linearGradient>
            </defs>
            <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#ogLogoGrad)" />
            <ellipse
              cx="32"
              cy="25"
              rx="17"
              ry="7.5"
              transform="rotate(-22 32 25)"
              stroke="#ffffff"
              strokeOpacity="0.45"
              strokeWidth="2"
            />
            <path
              d="M32 13L34.7 21.3L43 24L34.7 26.7L32 35L29.3 26.7L21 24L29.3 21.3L32 13Z"
              fill="#ffffff"
            />
            <path
              d="M15 34.5C15 33.4 15.9 32.6 17 32.8C22.4 33.7 27.6 35.7 31 38.6V49.2C27.2 46.7 22 45.2 16.6 44.6C15.7 44.5 15 43.7 15 42.8V34.5Z"
              fill="#ffffff"
              fillOpacity="0.94"
            />
            <path
              d="M49 34.5C49 33.4 48.1 32.6 47 32.8C41.6 33.7 36.4 35.7 33 38.6V49.2C36.8 46.7 42 45.2 47.4 44.6C48.3 44.5 49 43.7 49 42.8V34.5Z"
              fill="#ffffff"
              fillOpacity="0.8"
            />
          </svg>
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
