'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Send } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/lib/supabaseClient';
import { sendPasswordResetEmail } from '@/services/authService';

export function ResetPasswordForm() {
  const router = useRouter();
  const [mode, setMode] = useState<'request' | 'recovery'>('request');
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash;
      const params = new URLSearchParams(window.location.search);
      const tokenParam = params.get('token');
      if (tokenParam) {
        setResetToken(tokenParam);
        setMode('recovery');
      } else if (hash.includes('type=recovery') || params.get('type') === 'recovery') {
        setMode('recovery');
      }
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setMode('recovery');
      }
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);

    try {
      if (mode === 'recovery') {
        if (newPassword.length < 8) {
          throw new Error('Password must be at least 8 characters long.');
        }
        if (newPassword !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        if (resetToken) {
          const res = await fetch('/api/auth/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: resetToken, password: newPassword })
          });
          const body = (await res.json().catch(() => null)) as { message?: string } | null;
          if (!res.ok) {
            throw new Error(body?.message || 'Unable to reset password.');
          }
        } else {
          const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
          if (updateError) {
            throw updateError;
          }
        }
        setMessage('Password updated successfully. Redirecting to sign in…');
        setNewPassword('');
        setConfirmPassword('');
        redirectTimerRef.current = window.setTimeout(() => router.push('/login'), 1500);
      } else {
        await sendPasswordResetEmail(email);
        setMessage('Password reset email sent. Check your inbox.');
        setEmail('');
      }
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to process password reset.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {message ? (
        <Alert variant="success" className="mb-4">
          {message}
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="danger" className="mb-4">
          {error}
        </Alert>
      ) : null}

      {mode === 'recovery' ? (
        <>
          <div className="mb-3">
            <label htmlFor="newPassword" className="form-label">
              New password
            </label>
            <div className="input-icon">
              <Lock size={17} className="input-icon__icon" />
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="At least 8 characters"
                required
              />
            </div>
          </div>

          <div className="mb-4">
            <label htmlFor="confirmPassword" className="form-label">
              Confirm new password
            </label>
            <div className="input-icon">
              <Lock size={17} className="input-icon__icon" />
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter your new password"
                required
              />
            </div>
          </div>
        </>
      ) : (
        <div className="mb-4">
          <label htmlFor="email" className="form-label">
            Email address
          </label>
          <div className="input-icon">
            <Mail size={17} className="input-icon__icon" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
        </div>
      )}

      <Button type="submit" size="lg" className="w-100" disabled={loading}>
        {loading ? (
          <>
            <span className="spinner" /> {mode === 'recovery' ? 'Updating password…' : 'Sending reset link…'}
          </>
        ) : (
          <>
            {mode === 'recovery' ? 'Update password' : 'Send reset link'} <Send size={17} />
          </>
        )}
      </Button>
    </form>
  );
}
