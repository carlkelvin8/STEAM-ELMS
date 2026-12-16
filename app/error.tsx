'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, RotateCcw } from 'lucide-react';

export default function GlobalErrorPage({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled route error:', error);
  }, [error]);

  return (
    <div className="status-page">
      <div className="hero__grid" />
      <div className="hero__glow hero__glow--a" />
      <div className="status-card animate-fadeInUp">
        <span className="icon-badge icon-badge--amber mb-4" style={{ width: 56, height: 56, borderRadius: 16 }}>
          <AlertTriangle size={26} />
        </span>
        <span className="d-block eyebrow justify-content-center mb-2" style={{ color: 'var(--warning)' }}>
          Unexpected error
        </span>
        <h1 className="h3 fw-bold">Something went wrong</h1>
        <p className="text-muted mb-3">
          We hit a snag while loading this page. You can retry the request or head back to the home page.
        </p>
        {error.digest ? (
          <p className="small text-muted mb-4">
            Reference ID: <code>{error.digest}</code>
          </p>
        ) : null}
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <button type="button" onClick={reset} className="btn btn-primary">
            <RotateCcw size={16} /> Try again
          </button>
          <Link href="/" className="btn btn-outline-secondary">
            <ArrowLeft size={16} /> Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
