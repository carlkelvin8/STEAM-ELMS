import Link from 'next/link';
import { ArrowLeft, Compass, LayoutDashboard } from 'lucide-react';

export const metadata = { title: 'Page not found' };

export default function NotFoundPage() {
  return (
    <div className="status-page">
      <div className="hero__grid" />
      <div className="hero__glow hero__glow--a" />
      <div className="status-card animate-fadeInUp">
        <span className="icon-badge icon-badge--cyan mb-4" style={{ width: 56, height: 56, borderRadius: 16 }}>
          <Compass size={26} />
        </span>
        <span className="d-block eyebrow justify-content-center mb-2">Error 404</span>
        <h1 className="h3 fw-bold">Page not found</h1>
        <p className="text-muted mb-4">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved. Let&apos;s get you back on track.
        </p>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <Link href="/" className="btn btn-outline-secondary">
            <ArrowLeft size={16} /> Go home
          </Link>
          <Link href="/dashboard" className="btn btn-primary">
            <LayoutDashboard size={16} /> Open dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
