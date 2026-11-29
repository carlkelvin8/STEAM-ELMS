import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

export const metadata = { title: 'Access denied' };

export default function UnauthorizedPage() {
  return (
    <div className="status-page">
      <div className="hero__grid" />
      <div className="hero__glow hero__glow--a" />
      <div className="status-card animate-fadeInUp">
        <span className="icon-badge icon-badge--rose mb-4" style={{ width: 56, height: 56, borderRadius: 16 }}>
          <ShieldAlert size={26} />
        </span>
        <span className="d-block eyebrow justify-content-center mb-2" style={{ color: 'var(--danger)' }}>
          Error 403
        </span>
        <h1 className="h3 fw-bold">Access denied</h1>
        <p className="text-muted mb-4">
          You do not have permission to view this page. Please sign in with the correct role or contact your administrator.
        </p>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <Link href="/" className="btn btn-outline-secondary">
            <ArrowLeft size={16} /> Go home
          </Link>
          <Link href="/login" className="btn btn-primary">
            Return to login
          </Link>
        </div>
      </div>
    </div>
  );
}
