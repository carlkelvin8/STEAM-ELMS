'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, Search, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

type VerifyResult = {
  valid: boolean;
  code?: string;
  learnerName?: string;
  courseTitle?: string;
  issuedAt?: string;
  status?: string;
  message?: string;
};

export default function VerifyCertificatePage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);

  const runVerification = async (rawCode: string) => {
    const trimmed = rawCode.trim();
    if (!trimmed) return;
    setLoading(true);
    setResult(null);
    try {
      const response = await fetch(
        `/api/lms/certificates/verify?code=${encodeURIComponent(trimmed)}`
      );
      const data = (await response.json()) as VerifyResult;
      setResult(data);
    } catch {
      setResult({ valid: false, message: 'Unable to verify certificate right now.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialCode = params.get('code');
    if (initialCode) {
      setCode(initialCode);
      void runVerification(initialCode);
    }
  }, []);

  const handleVerify = async (event: FormEvent) => {
    event.preventDefault();
    await runVerification(code);
  };

  return (
    <div className="container pb-5" style={{ maxWidth: 640, paddingTop: '6.5rem' }}>
      <div className="mb-4 d-flex justify-content-between align-items-center">
        <Link href="/" className="text-decoration-none small fw-semibold">
          ← Back to Saint Francis LMS
        </Link>
        <Badge variant="secondary">Public Verification</Badge>
      </div>

      <Card>
        <CardHeader>
          <div className="d-flex align-items-center gap-2">
            <Award size={20} className="text-primary" />
            <h1 className="h4 fw-bold mb-0">Verify Certificate</h1>
          </div>
          <CardDescription>
            Enter a Saint Francis LMS verification code (e.g. SF-LMS-XXXXXXXX) to confirm authenticity.
          </CardDescription>
        </CardHeader>
        <div className="card-body pt-0">
          <form onSubmit={handleVerify} className="d-flex gap-2 mb-3">
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter certificate code..."
              aria-label="Certificate code"
            />
            <Button type="submit" disabled={loading || !code.trim()}>
              <Search size={15} className="me-1" />
              {loading ? 'Checking…' : 'Verify'}
            </Button>
          </form>

          {result ? (
            result.valid ? (
              <div className="rounded-3 border border-success p-3">
                <div className="d-flex align-items-center gap-2 text-success fw-semibold mb-2">
                  <CheckCircle2 size={18} /> Valid Certificate
                </div>
                <p className="mb-1 small">
                  <strong>Learner:</strong> {result.learnerName}
                </p>
                <p className="mb-1 small">
                  <strong>Course:</strong> {result.courseTitle}
                </p>
                <p className="mb-0 small text-muted">
                  <strong>Code:</strong> {result.code} ·{' '}
                  {result.issuedAt ? new Date(result.issuedAt).toLocaleDateString() : ''}
                </p>
              </div>
            ) : (
              <div className="rounded-3 border border-danger p-3 text-danger small d-flex align-items-center gap-2">
                <XCircle size={18} /> {result.message || 'Certificate code not found.'}
              </div>
            )
          ) : null}
        </div>
      </Card>
    </div>
  );
}
