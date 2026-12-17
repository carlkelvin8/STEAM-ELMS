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
import { AvatarCropDialog } from '@/components/ui/avatar-crop-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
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
  const [cropSourceUrl, setCropSourceUrl] = useState<string | null>(null);
  const [cropFileName, setCropFileName] = useState<string>('avatar.png');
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
    window.dispatchEvent(new CustomEvent('sf-theme-change', { detail: nextTheme }));
    setMessage(`Switched workspace theme to ${nextTheme === 'dark' ? 'Dark' : 'Light'} mode.`);
  };

  useEffect(() => {
    return () => {
      if (cropSourceUrl) {
        URL.revokeObjectURL(cropSourceUrl);
      }
    };
  }, [cropSourceUrl]);

  const closeCropDialog = () => {
    if (cropSourceUrl) {
      URL.revokeObjectURL(cropSourceUrl);
    }
    setCropSourceUrl(null);
  };

  const handleAvatarUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Please choose a PNG, JPG, WEBP, or GIF image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image is too large. Please pick a photo under 10 MB.');
      return;
    }

    setMessage(null);
    setError(null);
    if (cropSourceUrl) {
      URL.revokeObjectURL(cropSourceUrl);
    }
    setCropFileName(file.name);
    setCropSourceUrl(URL.createObjectURL(file));
  };

  const handleConfirmCroppedAvatar = async (croppedFile: File) => {
    setUploading(true);
    setMessage(null);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', croppedFile);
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
      closeCropDialog();
      setMessage('Profile picture cropped & updated!');
    } catch {
      setError('Unable to upload profile picture.');
    } finally {
      setUploading(false);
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
      } else {
        const body = await response.json().catch(() => null);
        setError(body?.message || 'Unable to remove profile picture.');
      }
    } catch {
      setError('Unable to remove profile picture.');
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
          ...(activeTab === 'security' && newPassword.trim() ? { newPassword: newPassword.trim() } : {})
        })
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(body?.message || 'Unable to update profile.');
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      window.dispatchEvent(new CustomEvent('sf-profile-updated'));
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
          <Card className="overflow-hidden border shadow-sm">
            <div
              style={{
                height: 124,
                background: 'linear-gradient(125deg, #1e3a8a 0%, #2563eb 48%, #0891b2 100%)',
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

            <div className="px-4 px-md-5 pt-3 pb-4">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-4">
                <div className="d-flex flex-wrap align-items-center gap-3">
                  <div
                    className="position-relative flex-shrink-0"
                    style={{ marginTop: -56, zIndex: 2 }}
                  >
                    <div
                      className="rounded-circle p-1 bg-body shadow"
                      style={{ display: 'inline-flex' }}
                    >
                      <UserAvatar
                        src={avatarUrl}
                        name={fullName}
                        alt={fullName}
                        size={96}
                        fontSize="1.65rem"
                      />
                    </div>
                    <label
                      className="btn btn-primary btn-sm rounded-circle position-absolute bottom-0 end-0 d-inline-flex align-items-center justify-content-center shadow-sm border border-2 border-white"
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

                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <h2 className="h4 fw-bold text-strong mb-0">{fullName}</h2>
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

                {/* Unified Segmented Learner Stats */}
                <div className="d-inline-flex align-items-center rounded-4 border bg-body-tertiary px-2 py-2">
                  <div className="px-3 text-center" style={{ minWidth: 84 }}>
                    <div className="fw-bold h5 mb-0 text-strong tabular">{stats.enrollments}</div>
                    <div className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 500 }}>
                      Courses
                    </div>
                  </div>
                  <div className="vr opacity-25 my-1" />
                  <div className="px-3 text-center" style={{ minWidth: 88 }}>
                    <div className="fw-bold h5 mb-0 text-primary tabular">{stats.vrWorlds}</div>
                    <div className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 500 }}>
                      VR Worlds
                    </div>
                  </div>
                  <div className="vr opacity-25 my-1" />
                  <div className="px-3 text-center" style={{ minWidth: 88 }}>
                    <div className="fw-bold h5 mb-0 text-info tabular">{stats.customModels}</div>
                    <div className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 500 }}>
                      3D Models
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Profile Completeness Footer Strip */}
            <div className="bg-body-tertiary border-top px-4 px-md-5 py-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex align-items-center gap-2 small">
                <Sparkles size={15} className="text-primary flex-shrink-0" />
                <span className="fw-semibold text-strong">Profile completeness</span>
                <Badge variant={completeness === 100 ? 'success' : 'default'}>
                  {completeness}%
                </Badge>
                <span className="text-muted d-none d-sm-inline">
                  {completeness === 100
                    ? 'Your learner profile is complete!'
                    : 'Add a bio, photo, and STEAM interests to reach 100%.'}
                </span>
              </div>
              <div
                className="progress rounded-pill flex-grow-1"
                style={{ height: 8, minWidth: 160, maxWidth: 280 }}
              >
                <div
                  className="progress-bar rounded-pill"
                  style={{
                    width: `${completeness}%`,
                    background: 'linear-gradient(90deg, #2563eb, #06b6d4)',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>
            </div>
          </Card>

          {message ? (
            <div className="alert alert-success d-flex align-items-center gap-2 mb-0 rounded-3">
              <CheckCircle2 size={17} /> {message}
            </div>
          ) : null}
          {error ? <div className="alert alert-danger mb-0 rounded-3">{error}</div> : null}

          {/* 2-COLUMN SETTINGS WORKSPACE */}
          <div className="row g-4 align-items-start">
            {/* LEFT SIDEBAR: STEAM INTERESTS & CREATOR STUDIO */}
            <div className="col-lg-4 d-flex flex-column gap-4">
              <Card className="border shadow-sm">
                <CardHeader className="px-4 pt-4 pb-3">
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <CardTitle className="h6 mb-0 d-flex align-items-center gap-2">
                      <Sparkles size={16} className="text-primary" /> STEAM Interests
                    </CardTitle>
                    <Badge variant="secondary">{skills.length} / 8</Badge>
                  </div>
                  <CardDescription className="mt-1 mb-0">
                    Pick up to 8 areas you love. Saved when you click Save changes.
                  </CardDescription>
                </CardHeader>
                <div className="card-body px-4 pt-0 pb-4 d-flex flex-wrap gap-2">
                  {STEAM_INTERESTS.map((interest) => {
                    const active = skills.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => handleToggleSkill(interest)}
                        className="btn btn-sm rounded-pill d-inline-flex align-items-center gap-1 px-3 py-1"
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: active ? 600 : 500,
                          background: active
                            ? 'rgba(var(--primary-rgb), 0.12)'
                            : 'var(--surface-2, #f8fafc)',
                          color: active ? 'var(--primary)' : 'var(--text-muted, #64748b)',
                          border: active
                            ? '1px solid rgba(var(--primary-rgb), 0.35)'
                            : '1px solid var(--border, #e2e8f0)',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {active && <Check size={12} />}
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </Card>

              <div
                className="rounded-4 p-4 text-white shadow-sm d-flex flex-column gap-3 position-relative overflow-hidden"
                style={{
                  background: 'linear-gradient(145deg, #0f172a 0%, #1e293b 55%, #1d4ed8 100%)',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                <div className="d-flex align-items-center gap-3">
                  <span
                    className="rounded-3 d-inline-flex align-items-center justify-content-center flex-shrink-0"
                    style={{
                      width: 42,
                      height: 42,
                      background: 'rgba(56, 189, 248, 0.18)',
                      border: '1px solid rgba(56, 189, 248, 0.32)',
                      color: '#38bdf8'
                    }}
                  >
                    <Glasses size={20} />
                  </span>
                  <div>
                    <div className="fw-bold" style={{ fontSize: '0.98rem' }}>
                      AR/VR Creator Studio
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'rgba(226,232,240,0.8)' }}>
                      {stats.vrWorlds} VR {stats.vrWorlds === 1 ? 'world' : 'worlds'} · {stats.customModels} 3D{' '}
                      {stats.customModels === 1 ? 'model' : 'models'}
                    </div>
                  </div>
                </div>

                <p className="mb-0" style={{ fontSize: '0.84rem', lineHeight: 1.55, color: 'rgba(226,232,240,0.88)' }}>
                  Jump back into your 3D Australian School Campus project or sculpt new custom 3D models.
                </p>

                <div className="d-flex flex-column gap-2 pt-1">
                  <Link
                    href="/dashboard/ar-labs"
                    className="btn btn-light btn-sm fw-semibold d-inline-flex align-items-center justify-content-center gap-2 py-2 rounded-3"
                  >
                    <Box size={15} /> Open AR/VR Studio
                  </Link>
                  <Link
                    href="/dashboard/enrollments"
                    className="btn btn-sm d-inline-flex align-items-center justify-content-center gap-2 py-2 rounded-3 text-white"
                    style={{
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.16)'
                    }}
                  >
                    <BookOpen size={15} /> View My Courses
                  </Link>
                </div>
              </div>
            </div>

            {/* RIGHT MAIN: TABBED SETTINGS FORM */}
            <div className="col-lg-8">
              <Card className="border shadow-sm overflow-hidden">
                <div className="px-4 px-md-5 pt-4 pb-3 border-bottom">
                  <div className="d-inline-flex flex-wrap gap-1 p-1 rounded-3 bg-body-tertiary border">
                    <button
                      type="button"
                      className={`btn btn-sm rounded-2 px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2 border-0 ${
                        activeTab === 'profile'
                          ? 'bg-body text-primary shadow-sm'
                          : 'bg-transparent text-muted'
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
                      className={`btn btn-sm rounded-2 px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2 border-0 ${
                        activeTab === 'security'
                          ? 'bg-body text-primary shadow-sm'
                          : 'bg-transparent text-muted'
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
                      className={`btn btn-sm rounded-2 px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2 border-0 ${
                        activeTab === 'preferences'
                          ? 'bg-body text-primary shadow-sm'
                          : 'bg-transparent text-muted'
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
                  <form onSubmit={handleSave} className="p-4 p-md-5 d-flex flex-column gap-4">
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 p-3 px-4 rounded-3 bg-body-tertiary border">
                      <div className="d-flex align-items-center gap-3">
                        <UserAvatar
                          src={avatarUrl}
                          name={fullName}
                          alt={fullName}
                          size={46}
                          fontSize="0.95rem"
                        />
                        <div className="small">
                          <div className="fw-semibold text-strong">Profile Picture</div>
                          <div className="text-muted">PNG, JPG, WEBP, or GIF up to 5 MB.</div>
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        <label
                          className="btn btn-outline-primary btn-sm rounded-pill px-3 mb-0 d-inline-flex align-items-center gap-1 fw-semibold"
                          style={{ cursor: 'pointer' }}
                        >
                          <Camera size={14} />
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

                    <div className="row g-4">
                      <div className="col-md-6">
                        <label className="small fw-semibold text-strong d-block mb-2">First name</label>
                        <Input
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="small fw-semibold text-strong d-block mb-2">Last name</label>
                        <Input
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="row g-4">
                      <div className="col-md-6">
                        <label className="small fw-semibold text-strong d-block mb-2">
                          Email address
                        </label>
                        <Input value={email} disabled />
                      </div>
                      <div className="col-md-6">
                        <label className="small fw-semibold text-strong d-block mb-2">Time zone</label>
                        <Select
                          value={timezone}
                          onChange={(e) => setTimezone(e.target.value)}
                        >
                          {TIMEZONES.map((tz) => (
                            <option key={tz.value} value={tz.value}>
                              {tz.label}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>

                    <div>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <label className="small fw-semibold text-strong mb-0">Learner Bio</label>
                        <span className="small text-muted tabular">{biography.length} / 500</span>
                      </div>
                      <Textarea
                        rows={4}
                        maxLength={500}
                        value={biography}
                        onChange={(e) => setBiography(e.target.value)}
                        placeholder="Tell instructors and classmates about your STEAM goals and VR campus project..."
                      />
                    </div>

                    <div className="pt-3 border-top d-flex flex-wrap align-items-center justify-content-between gap-2">
                      <span className="small text-muted">
                        Includes your personal info, timezone, and selected STEAM interests.
                      </span>
                      <Button type="submit" disabled={saving}>
                        {saving ? 'Saving…' : 'Save changes'}
                      </Button>
                    </div>
                  </form>
                )}

                {activeTab === 'security' && (
                  <form onSubmit={handleSave} className="p-4 p-md-5 d-flex flex-column gap-4">
                    <div className="p-3 px-4 rounded-3 bg-body-tertiary border d-flex align-items-start gap-3">
                      <ShieldCheck size={22} className="text-success flex-shrink-0 mt-1" />
                      <div className="small">
                        <div className="fw-semibold text-strong">Account Security Active</div>
                        <div className="text-muted mt-1">
                          Your password is protected with salted scrypt hashing and signed HTTP-only session cookies.
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="small fw-semibold text-strong d-block mb-2">New password</label>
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
                          <div className="progress rounded-pill" style={{ height: 6 }}>
                            <div
                              className="progress-bar rounded-pill"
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
                      <label className="small fw-semibold text-strong d-block mb-2">
                        Confirm new password
                      </label>
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your new password"
                      />
                    </div>

                    <div className="pt-3 border-top d-flex justify-content-end">
                      <Button type="submit" disabled={saving}>
                        {saving ? 'Updating…' : 'Update password'}
                      </Button>
                    </div>
                  </form>
                )}

                {activeTab === 'preferences' && (
                  <div className="p-4 p-md-5 d-flex flex-column gap-4">
                    <div>
                      <div className="fw-semibold text-strong mb-1">Workspace Appearance</div>
                      <div className="small text-muted mb-3">
                        Choose how STEAM-CCW looks across your dashboard, courses, and lessons.
                      </div>
                      <div className="row g-3">
                        <div className="col-sm-6">
                          <button
                            type="button"
                            className={`w-100 p-3 px-4 rounded-3 border text-start d-flex align-items-center gap-3 ${
                              theme === 'light' ? 'border-primary bg-primary bg-opacity-10' : 'bg-body-tertiary'
                            }`}
                            onClick={() => handleApplyTheme('light')}
                          >
                            <Sun size={22} className="text-warning flex-shrink-0" />
                            <div>
                              <div className="fw-semibold text-strong">Light Mode</div>
                              <div className="small text-muted">Bright, crisp classroom theme</div>
                            </div>
                          </button>
                        </div>
                        <div className="col-sm-6">
                          <button
                            type="button"
                            className={`w-100 p-3 px-4 rounded-3 border text-start d-flex align-items-center gap-3 ${
                              theme === 'dark' ? 'border-primary bg-primary bg-opacity-10' : 'bg-body-tertiary'
                            }`}
                            onClick={() => handleApplyTheme('dark')}
                          >
                            <Moon size={22} className="text-info flex-shrink-0" />
                            <div>
                              <div className="fw-semibold text-strong">Dark Mode</div>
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
      <AvatarCropDialog
        open={Boolean(cropSourceUrl)}
        imageSrc={cropSourceUrl}
        fileName={cropFileName}
        uploading={uploading}
        onClose={closeCropDialog}
        onConfirm={handleConfirmCroppedAvatar}
      />
    </div>
  );
}
