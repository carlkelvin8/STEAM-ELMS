'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/lib/supabaseClient';
import { signInWithPassword } from '@/services/authService';

function destinationForRole(role?: string) {
  if (role === 'administrator') return '/admin';
  if (role === 'instructor') return '/instructor';
  return '/dashboard';
}

const TEST_ACCOUNTS = [
  { label: 'Student', email: 'student@saintfrancis.edu', password: 'Password123!' },
  { label: 'Instructor', email: 'instructor@saintfrancis.edu', password: 'Password123!' },
  { label: 'Admin', email: 'admin@saintfrancis.edu', password: 'Password123!' }
] as const;

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const data = await signInWithPassword(email, password);
      let role = data.user?.user_metadata?.role as string | undefined;

      if (data.user?.id) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('user_id', data.user.id)
          .maybeSingle();
        if (profile?.role) {
          role = profile.role as string;
        }
      }

      router.push(destinationForRole(role));
      router.refresh();
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error ? (
        <Alert variant="danger" className="mb-4">
          {error}
        </Alert>
      ) : null}

      <div className="mb-3">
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

      <div className="mb-4">
        <div className="d-flex justify-content-between align-items-center">
          <label htmlFor="password" className="form-label">
            Password
          </label>
          <Link href="/reset-password" className="small fw-semibold text-primary text-decoration-none mb-2">
            Forgot password?
          </Link>
        </div>
        <div className="input-icon">
          <Lock size={17} className="input-icon__icon" />
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
          />
          <button
            type="button"
            className="input-icon__action"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
      </div>

      <div className="mb-3 p-3 rounded-3 border bg-body-tertiary">
        <div className="small fw-semibold text-muted mb-2">Quick-fill test account</div>
        <div className="d-flex flex-wrap gap-2">
          {TEST_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
                setError(null);
              }}
            >
              {account.label}
            </button>
          ))}
        </div>
      </div>

      <Button type="submit" size="lg" className="w-100" disabled={loading}>
        {loading ? (
          <>
            <span className="spinner" /> Signing in…
          </>
        ) : (
          <>
            Sign in <ArrowRight size={18} />
          </>
        )}
      </Button>
    </form>
  );
}
