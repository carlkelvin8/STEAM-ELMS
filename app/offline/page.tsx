'use client';

import Link from 'next/link';
import { ArrowLeft, RotateCcw, WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="status-page">
      <div className="hero__grid" />
      <div className="hero__glow hero__glow--a" />
      <div className="status-card animate-fadeInUp">
        <span className="icon-badge icon-badge--amber mb-4" style={{ width: 56, height: 56, borderRadius: 16 }}>
          <WifiOff size={26} />
        </span>
        <span className="d-block eyebrow justify-content-center mb-2" style={{ color: 'var(--warning)' }}>
          Offline mode
        </span>
        <h1 className="h3 fw-bold">You&apos;re currently offline</h1>
        <p className="text-muted mb-4">
          STEAM-CCW couldn&apos;t reach the server. Check your internet connection and retry—any local VR Studio drafts remain safely saved on this device.
        </p>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            <RotateCcw size={16} /> Try reconnecting
          </button>
          <Link href="/" className="btn btn-outline-secondary">
            <ArrowLeft size={16} /> Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
