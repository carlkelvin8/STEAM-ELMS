'use client';

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Box,
  Camera,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Glasses,
  Globe,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  User,
  UserCheck
} from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Skeleton, SkeletonRows } from '@/components/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { UserAvatar } from '@/components/ui/user-avatar';

const STEAM_INTERESTS = [
  '3D Modeling',
  'VR Architecture',
  'Robotics',
  'Astronomy',
  'Chemistry',
  'Mathematics',
  'Coding & AI',
  'Digital Arts',
  'Sustainability',
  'Engineering'
];

const TIMEZONES = [
  { value: 'Australia/Sydney', label: 'Australia / Sydney (AEST/AEDT)' },
  { value: 'Australia/Melbourne', label: 'Australia / Melbourne (AEST/AEDT)' },
  { value: 'Australia/Brisbane', label: 'Australia / Brisbane (AEST)' },
  { value: 'Australia/Perth', label: 'Australia / Perth (AWST)' },
  { value: 'Asia/Manila', label: 'Asia / Manila (PHT)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' }
];

type SettingsTab = 'profile' | 'security' | 'preferences';

function evaluatePasswordStrength(pw: string) {
  if (!pw) return { score: 0, label: '', color: '#94a3b8' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 25, label: 'Weak', color: '#ef4444' };
  if (score === 2) return { score: 50, label: 'Fair', color: '#f59e0b' };
  if (score === 3) return { score: 75, label: 'Good', color: '#0ea5e9' };
  return { score: 100, label: 'Strong', color: '#10b981' };
}

export default function StudentProfilePage() {
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('student');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [biography, setBiography] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [timezone, setTimezone] = useState('Australia/Sydney');
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [stats, setStats] = useState({ enrollments: 0, vrWorlds: 0, customModels: 0 });

  // Security tab states
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Preferences tab states
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedTheme =
      (document.documentElement.getAttribute('data-bs-theme') as 'light' | 'dark') || 'light';
    setTheme(savedTheme);

    fetch('/api/auth/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setEmail(data.email ?? '');
        setRole(data.role ?? 'student');
        setFirstName(data.firstName ?? '');
        setLastName(data.lastName ?? '');
        setBiography(data.biography ?? '');
        setAvatarUrl(data.avatarUrl ?? null);
        setSkills(Array.isArray(data.skills) ? data.skills : []);
        setTimezone(data.timezone || 'Australia/Sydney');
        setCreatedAt(data.createdAt ?? null);
        if (data.stats) setStats(data.stats);
      })
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, []);

  const fullName = `${firstName} ${lastName}`.trim() || email || 'Student Learner';

  const completeness = useMemo(() => {
    let pct = 20; // email
    if (firstName.trim() && lastName.trim()) pct += 25;
    if (biography.trim().length >= 10) pct += 20;
    if (avatarUrl) pct += 20;
    if (skills.length >= 2) pct += 15;
    return Math.min(100, pct);
  }, [avatarUrl, biography, firstName, lastName, skills.length]);

  const pwStrength = useMemo(() => evaluatePasswordStrength(newPassword), [newPassword]);

  const handleToggleSkill = (skill: string) => {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill].slice(0, 8)
    );
  };

  const handleApplyTheme = (nextTheme: 'light' | 'dark') => {
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-bs-theme', nextTheme);
    try {
      localStorage.setItem('sf-theme', nextTheme);
    } catch {
      // ignore
    }
    setMessage(`Switched workspace theme to ${nextTheme === 'dark' ? 'Dark' : 'Light'} mode.`);
  };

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
          skills,
          timezone,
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
    setMessage(null);
    setError(null);

    if (activeTab === 'security') {
      if (!newPassword.trim()) {
        setError('Please enter a new password to update.');
        return;
      }
      if (newPassword.trim().length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('New password and confirmation do not match.');
        return;
      }
    }

    setSaving(true);
    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          biography,
          skills,
          timezone,
          ...(newPassword.trim() ? { newPassword: newPassword.trim() } : {})
        })
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(body?.message || 'Unable to update profile.');
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      setMessage(
        activeTab === 'security'
          ? 'Password updated securely!'
          : 'Profile & STEAM interests saved!'
      );
    } catch {
      setError('Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container pb-5">
      <PageHeader
        icon={UserCheck}
        tone="blue"
        title="Profile & Settings"
        description="Customize your STEAM-CCW identity, interests, security, and workspace preferences."
      />

      {loadingProfile ? (
        <Card className="p-4">
          <div className="d-flex align-items-center gap-3 mb-4">
            <Skeleton width={84} height={84} circle />
            <div className="d-grid gap-2 flex-grow-1">
              <Skeleton width={200} height={26} />
              <Skeleton width={280} height={15} />
            </div>
          </div>
          <SkeletonRows count={4} />
        </Card>
      ) : (
        <div className="d-flex flex-column gap-4">
          {/* HERO PROFILE BANNER CARD */}
          <Card className="overflow-hidden border-0 shadow-sm">
            <div
              style={{
                height: 118,
                background: 'linear-gradient(135deg, #1d4ed8 0%, #0891b2 55%, #14b8a6 100%)',
                position: 'relative'
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage:
                    'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)',
                  backgroundSize: '20px 20px'
                }}
              />
            </div>

            <div className="card-body pt-0 px-4 pb-4">
              <div className="d-flex flex-wrap align-items-end justify-content-between gap-3" style={{ marginTop: -44 }}>
                <div className="d-flex flex-wrap align-items-end gap-3">
                  <div className="position-relative">
                    <div
                      className="rounded-circle p-1 bg-body shadow"
                      style={{ display: 'inline-flex' }}
                    >
                      <UserAvatar
                        src={avatarUrl}
                        name={fullName}
                        alt={fullName}
                        size={88}
                        fontSize="1.55rem"
                      />
                    </div>
                    <label
                      className="btn btn-primary btn-sm rounded-circle position-absolute bottom-0 end-0 d-inline-flex align-items-center justify-content-center shadow"
                      style={{ width: 32, height: 32, padding: 0, cursor: 'pointer' }}
                      title="Upload new profile photo"
                    >
                      <Camera size={14} />
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="visually-hidden"
                        onChange={handleAvatarUpload}
                        disabled={uploading}
                      />
                    </label>
                  </div>

                  <div className="pb-1">
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <h2 className="h4 fw-bold mb-0">{fullName}</h2>
                      <Badge variant="default" className="text-capitalize">
                        {role}
                      </Badge>
                      <Badge variant="secondary">STEAM-CCW Academy</Badge>
                    </div>
                    <div className="small text-muted mt-1">
                      {email}
                      {createdAt ? ` · Joined ${new Date(createdAt).toLocaleDateString()}` : ''}
                    </div>
                  </div>
                </div>

                {/* Live Learner Stats */}
                <div className="d-flex flex-wrap gap-2">
                  <div className="px-3 py-2 rounded-3 border text-center" style={{ minWidth: 92 }}>
                    <div className="fw-bold h5 mb-0">{stats.enrollments}</div>
                    <div className="small text-muted" style={{ fontSize: '0.72rem' }}>
                      Courses
                    </div>
                  </div>
                  <div className="px-3 py-2 rounded-3 border text-center" style={{ minWidth: 92 }}>
                    <div className="fw-bold h5 mb-0 text-primary">{stats.vrWorlds}</div>
                    <div className="small text-muted" style={{ fontSize: '0.72rem' }}>
                      VR Worlds
                    </div>
                  </div>
                  <div className="px-3 py-2 rounded-3 border text-center" style={{ minWidth: 92 }}>
                    <div className="fw-bold h5 mb-0 text-info">{stats.customModels}</div>
                    <div className="small text-muted" style={{ fontSize: '0.72rem' }}>
                      3D Models
                    </div>
                  </div>
                </div>
              </div>

              {/* Profile Completeness Bar */}
              <div className="mt-4 pt-3 border-top d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2 small">
                  <Sparkles size={15} className="text-primary" />
                  <span className="fw-semibold">Profile completeness: {completeness}%</span>
                  <span className="text-muted">
                    {completeness === 100
                      ? '— Awesome! Your learner profile is complete.'
                      : '— Add a bio, photo, and STEAM interests to reach 100%.'}
                  </span>
                </div>
                <div className="progress flex-grow-1" style={{ height: 7, maxWidth: 240 }}>
                  <div
                    className="progress-bar"
                    style={{
                      width: `${completeness}%`,
                      background: 'linear-gradient(90deg, #2563eb, #06b6d4)'
                    }}
                  />
                </div>
              </div>
            </div>
          </Card>

          {message ? (
            <div className="alert alert-success d-flex align-items-center gap-2 mb-0">
              <CheckCircle2 size={17} /> {message}
            </div>
          ) : null}
          {error ? <div className="alert alert-danger mb-0">{error}</div> : null}

          {/* 2-COLUMN SETTINGS WORKSPACE */}
          <div className="row g-4 align-items-stretch">
            {/* LEFT SIDEBAR: STEAM INTERESTS & QUICK LAUNCH */}
            <div className="col-lg-4 d-flex flex-column gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="h6 mb-0 d-flex align-items-center gap-2">
                    <Sparkles size={16} className="text-primary" /> STEAM Interests
                  </CardTitle>
                  <CardDescription>
                    Pick up to 8 areas you love. Saved with your profile.
                  </CardDescription>
                </CardHeader>
                <div className="card-body pt-0 d-flex flex-wrap gap-2">
                  {STEAM_INTERESTS.map((interest) => {
                    const active = skills.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => handleToggleSkill(interest)}
                        className={`btn btn-sm rounded-pill d-inline-flex align-items-center gap-1 ${
                          active ? 'btn-primary' : 'btn-outline-secondary'
                        }`}
                        style={{ fontSize: '0.76rem' }}
                      >
                        {active && <Check size={12} />}
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </Card>

              <Card className="flex-grow-1 d-flex flex-column">
                <CardHeader>
                  <CardTitle className="h6 mb-0 d-flex align-items-center gap-2">
                    <Glasses size={16} className="text-info" /> Creator Studio Shortcut
                  </CardTitle>
                  <CardDescription>
                    Jump back into your 3D School Campus VR world or sculpt a new 3D model.
                  </CardDescription>
                </CardHeader>
                <div className="card-body pt-0 d-flex flex-column justify-content-end gap-2 flex-grow-1">
                  <Link href="/dashboard/ar-labs" className="btn btn-primary btn-sm d-inline-flex align-items-center justify-content-center gap-2">
                    <Box size={15} /> Open AR/VR Studio
                  </Link>
                  <Link href="/dashboard/enrollments" className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center justify-content-center gap-2">
                    <BookOpen size={15} /> View My Courses
                  </Link>
                </div>
              </Card>
            </div>

            {/* RIGHT MAIN: TABBED SETTINGS FORM */}
            <div className="col-lg-8 d-flex flex-column">
              <Card className="h-100 d-flex flex-column">
                <div className="card-header bg-transparent border-bottom px-4 pt-3 pb-0">
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={`btn btn-sm border-0 rounded-top px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2 ${
                        activeTab === 'profile'
                          ? 'text-primary border-bottom border-primary border-2'
                          : 'text-muted'
                      }`}
                      onClick={() => {
                        setActiveTab('profile');
                        setMessage(null);
                        setError(null);
                      }}
                    >
                      <User size={15} /> Personal Info
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm border-0 rounded-top px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2 ${
                        activeTab === 'security'
                          ? 'text-primary border-bottom border-primary border-2'
                          : 'text-muted'
                      }`}
                      onClick={() => {
                        setActiveTab('security');
                        setMessage(null);
                        setError(null);
                      }}
                    >
                      <Lock size={15} /> Security &amp; Password
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm border-0 rounded-top px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2 ${
                        activeTab === 'preferences'
                          ? 'text-primary border-bottom border-primary border-2'
                          : 'text-muted'
                      }`}
                      onClick={() => {
                        setActiveTab('preferences');
                        setMessage(null);
                        setError(null);
                      }}
                    >
                      <Globe size={15} /> Preferences
                    </button>
                  </div>
                </div>

                {activeTab === 'profile' && (
                  <form onSubmit={handleSave} className="card-body p-4 d-grid gap-3">
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 rounded-3 border">
                      <div className="small">
                        <div className="fw-semibold">Profile Picture</div>
                        <div className="text-muted">PNG, JPG, WEBP, or GIF up to 5 MB.</div>
                      </div>
                      <div className="d-flex gap-2">
                        <label className="btn btn-secondary btn-sm mb-0" style={{ cursor: 'pointer' }}>
                          <Camera size={14} className="me-1" />
                          {uploading ? 'Uploading…' : 'Change photo'}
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
                    </div>

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="small fw-semibold d-block mb-1">First name</label>
                        <Input
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="small fw-semibold d-block mb-1">Last name</label>
                        <Input
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="small fw-semibold d-block mb-1">Email address</label>
                        <Input value={email} disabled />
                      </div>
                      <div className="col-md-6">
                        <label className="small fw-semibold d-block mb-1">Time zone</label>
                        <select
                          className="form-select"
                          value={timezone}
                          onChange={(e) => setTimezone(e.target.value)}
                        >
                          {TIMEZONES.map((tz) => (
                            <option key={tz.value} value={tz.value}>
                              {tz.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <label className="small fw-semibold mb-0">Learner Bio</label>
                        <span className="small text-muted">{biography.length} / 500</span>
                      </div>
                      <Textarea
                        rows={4}
                        maxLength={500}
                        value={biography}
                        onChange={(e) => setBiography(e.target.value)}
                        placeholder="Tell instructors and classmates about your STEAM goals and VR campus project..."
                      />
                    </div>

                    <div className="d-flex justify-content-end pt-2">
                      <Button type="submit" disabled={saving}>
                        {saving ? 'Saving…' : 'Save changes'}
                      </Button>
                    </div>
                  </form>
                )}

                {activeTab === 'security' && (
                  <form onSubmit={handleSave} className="card-body p-4 d-grid gap-3">
                    <div className="p-3 rounded-3 border d-flex align-items-start gap-3">
                      <ShieldCheck size={22} className="text-success flex-shrink-0 mt-1" />
                      <div className="small">
                        <div className="fw-semibold">Account Security Active</div>
                        <div className="text-muted">
                          Your password is protected with salted scrypt hashing and signed HTTP-only session cookies.
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="small fw-semibold d-block mb-1">New password</label>
                      <div className="position-relative">
                        <Input
                          type={showPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Minimum 8 characters"
                        />
                        <button
                          type="button"
                          className="btn btn-link btn-sm position-absolute top-50 end-0 translate-middle-y text-muted"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {newPassword && (
                        <div className="mt-2">
                          <div className="d-flex justify-content-between small mb-1">
                            <span className="text-muted">Password strength</span>
                            <span className="fw-semibold" style={{ color: pwStrength.color }}>
                              {pwStrength.label}
                            </span>
                          </div>
                          <div className="progress" style={{ height: 6 }}>
                            <div
                              className="progress-bar"
                              style={{
                                width: `${pwStrength.score}%`,
                                backgroundColor: pwStrength.color
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="small fw-semibold d-block mb-1">Confirm new password</label>
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your new password"
                      />
                    </div>

                    <div className="d-flex justify-content-end pt-2">
                      <Button type="submit" disabled={saving}>
                        {saving ? 'Updating…' : 'Update password'}
                      </Button>
                    </div>
                  </form>
                )}

                {activeTab === 'preferences' && (
                  <div className="card-body p-4 d-grid gap-4">
                    <div>
                      <div className="fw-semibold mb-1">Workspace Appearance</div>
                      <div className="small text-muted mb-3">
                        Choose how STEAM-CCW looks across your dashboard, courses, and lessons.
                      </div>
                      <div className="row g-3">
                        <div className="col-sm-6">
                          <button
                            type="button"
                            className={`w-100 p-3 rounded-3 border text-start d-flex align-items-center gap-3 ${
                              theme === 'light' ? 'border-primary bg-primary bg-opacity-10' : 'bg-transparent'
                            }`}
                            onClick={() => handleApplyTheme('light')}
                          >
                            <Sun size={22} className="text-warning" />
                            <div>
                              <div className="fw-semibold">Light Mode</div>
                              <div className="small text-muted">Bright, crisp classroom theme</div>
                            </div>
                          </button>
                        </div>
                        <div className="col-sm-6">
                          <button
                            type="button"
                            className={`w-100 p-3 rounded-3 border text-start d-flex align-items-center gap-3 ${
                              theme === 'dark' ? 'border-primary bg-primary bg-opacity-10' : 'bg-transparent'
                            }`}
                            onClick={() => handleApplyTheme('dark')}
                          >
                            <Moon size={22} className="text-info" />
                            <div>
                              <div className="fw-semibold">Dark Mode</div>
                              <div className="small text-muted">Low-glare studio focus theme</div>
                            </div>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
