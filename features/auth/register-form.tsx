'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { signUpWithEmail } from '@/services/authService';

const strengthColors = ['var(--danger)', 'var(--warning)', 'var(--info)', 'var(--success)'];
const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];

function passwordStrength(value: string) {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value) || value.length >= 14) score += 1;
  return score;
}

export function RegisterForm() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const strength = passwordStrength(password);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);

    try {
      await signUpWithEmail({ email, password, firstName, lastName, role: 'student' });
      setMessage('Registration successful. Check your email for verification instructions.');
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to register.');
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

      <div className="row g-3 mb-3">
        <div className="col-sm-6">
          <label htmlFor="firstName" className="form-label">
            First name
          </label>
          <Input id="firstName" autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} required />
        </div>
        <div className="col-sm-6">
          <label htmlFor="lastName" className="form-label">
            Last name
          </label>
          <Input id="lastName" autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} required />
        </div>
      </div>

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
        <label htmlFor="password" className="form-label">
          Password
        </label>
        <div className="input-icon">
          <Lock size={17} className="input-icon__icon" />
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            aria-describedby="password-strength"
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
        {password ? (
          <div id="password-strength">
            <div className="strength" aria-hidden="true">
              {strengthColors.map((color, index) => (
                <span key={color} style={index < strength ? { background: strengthColors[Math.max(strength - 1, 0)] } : undefined} />
              ))}
            </div>
            <p className="small text-muted mt-1 mb-0">Password strength: {strengthLabels[Math.max(strength - 1, 0)]}</p>
          </div>
        ) : null}
      </div>

      <Button type="submit" size="lg" className="w-100" disabled={loading}>
        {loading ? (
          <>
            <span className="spinner" /> Creating account…
          </>
        ) : (
          <>
            Create account <ArrowRight size={18} />
          </>
        )}
      </Button>
    </form>
  );
}
