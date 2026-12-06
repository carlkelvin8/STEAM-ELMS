'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { signOut } from '@/services/authService';

export default function LogoutPage() {
  const router = useRouter();
  const [status, setStatus] = useState('Signing out…');

  useEffect(() => {
    async function logout() {
      try {
        await signOut();
        router.replace('/login');
      } catch (error) {
        setStatus('Unable to sign out. Please try again.');
      }
    }

    void logout();
  }, [router]);

  return (
    <div className="status-page">
      <div className="status-card animate-fadeInUp">
        <span className="icon-badge mb-4" style={{ width: 56, height: 56, borderRadius: 16 }}>
          <LogOut size={24} />
        </span>
        <h1 className="h4 fw-bold">Signing you out</h1>
        <p className="mb-0 text-muted d-inline-flex align-items-center gap-2" role="status">
          {status === 'Signing out…' ? <span className="spinner" /> : null}
          {status}
        </p>
        {status !== 'Signing out…' ? (
          <div className="mt-4 d-flex justify-content-center gap-2">
            <Link href="/login" className="btn btn-primary btn-sm">
              Go to Sign in
            </Link>
            <Link href="/" className="btn btn-outline-secondary btn-sm">
              Home
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
