import { useId } from 'react';
import Link from 'next/link';

export function BrandLogo({ size = 36 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `sfBrandGrad-${uid}`;
  const hiId = `sfBrandHi-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="brand__svg"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="55%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
        <linearGradient id={hiId} x1="12" y1="8" x2="48" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${gradId})`} />
      <rect x="3" y="3" width="58" height="58" rx="15" stroke={`url(#${hiId})`} strokeWidth="1.5" />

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
  );
}

export function Brand({ href = '/', subtitle }: { href?: string; subtitle?: string }) {
  return (
    <Link href={href} className="brand">
      <span className="brand__mark">
        <BrandLogo size={36} />
      </span>
      <span>
        Saint Francis
        {subtitle ? <span className="brand__sub">{subtitle}</span> : null}
      </span>
    </Link>
  );
}
