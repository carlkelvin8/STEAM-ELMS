'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { UserCheck } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function StudentProfilePage() {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [biography, setBiography] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setEmail(data.email ?? '');
        setFirstName(data.firstName ?? '');
        setLastName(data.lastName ?? '');
        setBiography(data.biography ?? '');
      })
      .catch(() => {});
  }, []);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          biography,
          ...(newPassword.trim() ? { newPassword: newPassword.trim() } : {})
        })
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(body?.message || 'Unable to update profile.');
        return;
      }
      setNewPassword('');
      setMessage('Profile updated successfully.');
    } catch {
      setError('Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container">
      <PageHeader
        icon={UserCheck}
        tone="blue"
        title="Profile & Settings"
        description="Update your display name, learner bio, and account password."
      />

      <Card className="mb-5">
        <CardHeader>
          <CardTitle>Account details</CardTitle>
          <CardDescription>Changes are saved directly to your local SQLite profile.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSave} className="card-body pt-0 d-grid gap-3">
          {message ? <div className="alert alert-success mb-0">{message}</div> : null}
          {error ? <div className="alert alert-danger mb-0">{error}</div> : null}

          <label className="small text-muted">
            Email address
            <Input value={email} disabled />
          </label>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="small text-muted d-block">
                First name
                <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              </label>
            </div>
            <div className="col-md-6">
              <label className="small text-muted d-block">
                Last name
                <Input value={lastName} onChange={(e) => setLastName(e.target.value)} required />
              </label>
            </div>
          </div>
          <label className="small text-muted">
            Bio
            <Textarea
              value={biography}
              onChange={(e) => setBiography(e.target.value)}
              placeholder="Tell instructors and classmates about your learning goals..."
            />
          </label>
          <label className="small text-muted">
            New password (leave blank to keep current)
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />
          </label>
          <div className="d-flex justify-content-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save profile'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
