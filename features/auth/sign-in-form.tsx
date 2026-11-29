'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { signInWithEmail } from '@/services/authService';

export function SignInForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      await signInWithEmail(email);
      setMessage('Check your email for the sign-in link.');
    } catch (error) {
      setMessage('Unable to send sign-in email. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="mb-4">
        <label htmlFor="email" className="form-label fw-semibold">
          Email address
        </label>
        <Input
          id="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          type="email"
          required
        />
      </div>
      <div className="d-flex justify-content-end">
        <Button type="submit" disabled={loading}>
          {loading ? 'Sending...' : 'Sign in'}
        </Button>
      </div>
      {message ? <p className="small text-muted mt-3">{message}</p> : null}
    </form>
  );
}
