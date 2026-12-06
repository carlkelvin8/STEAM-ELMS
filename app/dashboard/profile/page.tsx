'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Trash2, UserCheck } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { UserAvatar } from '@/components/ui/user-avatar';
import { Skeleton, SkeletonRows } from '@/components/skeleton';

export default function StudentProfilePage() {
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [biography, setBiography] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [uploading, setUploading] = useState(false);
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
        setAvatarUrl(data.avatarUrl ?? null);
      })
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, []);

  const handleAvatarUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage(null);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/auth/avatar', {
        method: 'POST',
        body: formData
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(body?.message || 'Unable to upload profile picture.');
        return;
      }
      setAvatarUrl(body.avatarUrl);
      window.dispatchEvent(
        new CustomEvent('sf-profile-updated', { detail: { avatarUrl: body.avatarUrl } })
      );
      setMessage('Profile picture updated!');
    } catch {
      setError('Unable to upload profile picture.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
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
          avatarUrl: null
        })
      });
      if (response.ok) {
        setAvatarUrl(null);
        window.dispatchEvent(
          new CustomEvent('sf-profile-updated', { detail: { avatarUrl: null } })
        );
        setMessage('Profile picture removed.');
      }
    } finally {
      setSaving(false);
    }
  };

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
        description="Update your profile picture, display name, learner bio, and account password."
      />

      <Card className="mb-5">
        <CardHeader>
          <CardTitle>Account details</CardTitle>
          <CardDescription>Changes are saved directly to your local SQLite profile.</CardDescription>
        </CardHeader>
        {loadingProfile ? (
          <div className="card-body pt-0 d-grid gap-3">
            <div className="d-flex align-items-center gap-3 rounded-3 border p-3">
              <Skeleton width={72} height={72} circle />
              <div className="d-grid gap-2 flex-grow-1">
                <Skeleton width={140} height={28} />
                <Skeleton width={220} height={13} />
              </div>
            </div>
            <SkeletonRows count={3} />
          </div>
        ) : (
        <form onSubmit={handleSave} className="card-body pt-0 d-grid gap-3">
          {message ? <div className="alert alert-success mb-0">{message}</div> : null}
          {error ? <div className="alert alert-danger mb-0">{error}</div> : null}

          <div className="d-flex flex-wrap align-items-center gap-3 rounded-3 border p-3">
            <UserAvatar
              src={avatarUrl}
              name={`${firstName} ${lastName}`.trim() || email}
              alt={`${firstName} ${lastName}`.trim() || 'Profile avatar'}
              size={72}
              fontSize="1.25rem"
              className="border"
            />
            <div className="d-grid gap-2">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <label className="btn btn-secondary btn-sm mb-0" style={{ cursor: 'pointer' }}>
                  <Camera size={14} className="me-1" />
                  {uploading ? 'Uploading…' : 'Upload photo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="visually-hidden"
                    onChange={handleAvatarUpload}
                    disabled={uploading}
                  />
                </label>
                {avatarUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveAvatar}
                    disabled={saving}
                  >
                    <Trash2 size={14} className="me-1" /> Remove
                  </Button>
                ) : null}
              </div>
              <span className="small text-muted">PNG, JPG, WEBP, or GIF up to 5 MB.</span>
            </div>
          </div>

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
        )}
      </Card>
    </div>
  );
}
