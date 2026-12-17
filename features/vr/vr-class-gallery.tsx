'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gamepad2,
  Globe,
  QrCode,
  RefreshCw,
  Send,
  Trash2,
  X
} from 'lucide-react';
import { QrCodeSvg } from '@/components/ui/qr-code-svg';
import { VR_ENVIRONMENTS, type VrEnvironmentId, type VrWorldProject } from '@/features/vr/vr-types';

export interface CloudVrWorldRecord {
  id: string;
  user_id: string;
  author_name: string;
  name: string;
  description: string;
  environment: string;
  project: VrWorldProject | null;
  is_published: boolean;
  submitted_for_grade: boolean;
  grade_score: number | null;
  instructor_remarks: string;
  created_at: string;
  updated_at: string;
}

export function VrClassGallery({
  onOpenWorld
}: {
  onOpenWorld: (project: VrWorldProject, autoPlay?: boolean) => void;
}) {
  const [worlds, setWorlds] = useState<CloudVrWorldRecord[]>([]);
  const [role, setRole] = useState<'student' | 'instructor' | 'administrator'>('student');
  const [userId, setUserId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'submitted' | 'mine'>('all');
  const [qrWorld, setQrWorld] = useState<CloudVrWorldRecord | null>(null);
  const [gradingWorld, setGradingWorld] = useState<CloudVrWorldRecord | null>(null);
  const [gradeScore, setGradeScore] = useState('');
  const [gradeRemarks, setGradeRemarks] = useState('');
  const [savingGrade, setSavingGrade] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/lms/vr-worlds?scope=gallery', { cache: 'no-store' });
      if (!res.ok) {
        if (res.status === 401) {
          setError('Sign in to browse the Class VR Gallery and save worlds to your account.');
        } else {
          setError('Could not load Class VR Gallery.');
        }
        setWorlds([]);
        return;
      }
      const data = (await res.json()) as {
        role: 'student' | 'instructor' | 'administrator';
        userId: string;
        worlds: CloudVrWorldRecord[];
      };
      setRole(data.role);
      setUserId(data.userId);
      setWorlds(data.worlds ?? []);
    } catch {
      setError('Network error loading Class VR Gallery.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  const isStaff = role === 'instructor' || role === 'administrator';

  const visibleWorlds = worlds.filter((w) => {
    if (filter === 'submitted') return w.submitted_for_grade;
    if (filter === 'mine') return w.user_id === userId;
    return true;
  });

  const getShareUrl = (id: string) => {
    if (typeof window === 'undefined') return `/vr/${id}`;
    return `${window.location.origin}/vr/${id}`;
  };

  const handleCopyLink = async (id: string) => {
    try {
      await navigator.clipboard.writeText(getShareUrl(id));
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/lms/vr-worlds?id=${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setWorlds((prev) => prev.filter((w) => w.id !== id));
      }
    } catch {
      // ignore
    }
  };

  const handleSaveGrade = async () => {
    if (!gradingWorld) return;
    setSavingGrade(true);
    setError(null);
    try {
      const parsedScore = gradeScore.trim() === '' ? null : Number(gradeScore);
      if (parsedScore !== null && (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > 100)) {
        setError('Grade score must be a number between 0 and 100.');
        return;
      }
      const res = await fetch('/api/lms/vr-worlds', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: gradingWorld.id,
          grade_score: parsedScore,
          instructor_remarks: gradeRemarks
        })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.message || 'Unable to save grade.');
        return;
      }
      const updated = (await res.json()) as CloudVrWorldRecord;
      setWorlds((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
      setGradingWorld(null);
    } catch {
      setError('Network error while saving grade.');
    } finally {
      setSavingGrade(false);
    }
  };

  return (
    <div
      className="rounded-4 p-4 d-flex flex-column gap-4"
      style={{
        background: 'linear-gradient(180deg, #0b1120 0%, #070b14 100%)',
        border: '1px solid rgba(56, 189, 248, 0.22)',
        color: '#e2e8f0'
      }}
    >
      {/* Header & Filter Bar */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h4 className="mb-1 fw-bold d-flex align-items-center gap-2 text-white">
            <Globe size={20} style={{ color: '#38bdf8' }} />
            Class VR Gallery &amp; Submissions
          </h4>
          <p className="mb-0" style={{ fontSize: '0.84rem', color: '#94a3b8' }}>
            {isStaff
              ? 'Walk inside student-built VR worlds, test their interactive quizzes, and grade submissions directly.'
              : 'Explore VR worlds published by your classmates, scan QR codes on your phone, or view teacher feedback on your submissions.'}
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="vr-studio__modes">
            <button
              type="button"
              className={`vr-studio__mode-btn ${filter === 'all' ? 'is-active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All ({worlds.length})
            </button>
            <button
              type="button"
              className={`vr-studio__mode-btn ${filter === 'submitted' ? 'is-active' : ''}`}
              onClick={() => setFilter('submitted')}
            >
              Submitted ({worlds.filter((w) => w.submitted_for_grade).length})
            </button>
            <button
              type="button"
              className={`vr-studio__mode-btn ${filter === 'mine' ? 'is-active' : ''}`}
              onClick={() => setFilter('mine')}
            >
              My Worlds ({worlds.filter((w) => w.user_id === userId).length})
            </button>
          </div>
          <button type="button" className="vr-studio__icon-btn" onClick={() => void loadGallery()}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          className="p-3 rounded-3"
          style={{
            background: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid rgba(248, 113, 113, 0.35)',
            color: '#fecaca',
            fontSize: '0.85rem'
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-5" style={{ color: '#94a3b8' }}>
          Loading published VR worlds...
        </div>
      ) : visibleWorlds.length === 0 ? (
        <div
          className="text-center py-5 px-3 rounded-4"
          style={{
            background: 'rgba(15, 23, 42, 0.55)',
            border: '1px dashed rgba(148, 163, 184, 0.25)'
          }}
        >
          <div className="fw-bold text-white mb-1">No VR worlds in this view yet!</div>
          <div style={{ fontSize: '0.84rem', color: '#94a3b8' }}>
            Build a world in the <strong>VR World Studio</strong> tab and click <strong>Publish / Submit</strong> to showcase it here.
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {visibleWorlds.map((w) => {
            const envPreset =
              VR_ENVIRONMENTS[(w.environment as VrEnvironmentId) in VR_ENVIRONMENTS ? (w.environment as VrEnvironmentId) : 'cyber-neon'];
            const objectCount = w.project?.objects?.length ?? 0;
            const canDelete = w.user_id === userId || role === 'administrator';

            return (
              <div key={w.id} className="col-12 col-md-6 col-xl-4">
                <div
                  className="h-100 rounded-4 overflow-hidden d-flex flex-column"
                  style={{
                    background: 'rgba(15, 23, 42, 0.85)',
                    border: '1px solid rgba(148, 163, 184, 0.18)'
                  }}
                >
                  {/* Environment Gradient Banner */}
                  <div
                    className="p-3 d-flex align-items-start justify-content-between"
                    style={{
                      minHeight: 84,
                      background: `linear-gradient(135deg, ${envPreset.skyTop} 0%, ${envPreset.skyHorizon} 65%, ${envPreset.accentColor} 100%)`
                    }}
                  >
                    <span
                      className="badge rounded-pill"
                      style={{
                        background: 'rgba(2, 6, 23, 0.72)',
                        color: '#e0f2fe',
                        border: '1px solid rgba(255,255,255,0.2)'
                      }}
                    >
                      {envPreset.name} · {objectCount} 3D objects
                    </span>

                    {w.grade_score !== null ? (
                      <span
                        className="badge rounded-pill d-inline-flex align-items-center gap-1"
                        style={{
                          background: 'rgba(16, 185, 129, 0.92)',
                          color: '#022c22',
                          fontWeight: 800
                        }}
                      >
                        <Award size={12} /> {w.grade_score}/100
                      </span>
                    ) : w.submitted_for_grade ? (
                      <span
                        className="badge rounded-pill"
                        style={{
                          background: 'rgba(250, 204, 21, 0.92)',
                          color: '#422006',
                          fontWeight: 700
                        }}
                      >
                        Submitted
                      </span>
                    ) : null}
                  </div>

                  {/* Body */}
                  <div className="p-3 d-flex flex-column gap-2 flex-grow-1">
                    <div>
                      <div className="fw-bold text-white" style={{ fontSize: '0.98rem' }}>
                        {w.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                        By <strong style={{ color: '#cbd5e1' }}>{w.author_name}</strong> ·{' '}
                        {new Date(w.updated_at).toLocaleDateString()}
                      </div>
                    </div>

                    {w.instructor_remarks && (
                      <div
                        className="p-2 rounded-3"
                        style={{
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(52, 211, 153, 0.3)',
                          fontSize: '0.76rem',
                          color: '#d1fae5'
                        }}
                      >
                        <strong>Teacher Remarks:</strong> {w.instructor_remarks}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="mt-auto pt-2 d-flex flex-wrap gap-2">
                      {w.project && (
                        <button
                          type="button"
                          className="vr-studio__play-btn flex-grow-1 justify-content-center"
                          style={{ padding: '0.38rem 0.65rem', fontSize: '0.76rem' }}
                          onClick={() => onOpenWorld(w.project!, true)}
                        >
                          <Gamepad2 size={14} /> Walk Inside
                        </button>
                      )}
                      {w.is_published && (
                        <button
                          type="button"
                          className="vr-studio__icon-btn"
                          onClick={() => setQrWorld(w)}
                          title="Share QR Code & Link"
                        >
                          <QrCode size={14} /> QR
                        </button>
                      )}
                      {isStaff && (
                        <button
                          type="button"
                          className="vr-studio__icon-btn vr-studio__icon-btn--accent"
                          onClick={() => {
                            setGradingWorld(w);
                            setGradeScore(w.grade_score !== null ? String(w.grade_score) : '');
                            setGradeRemarks(w.instructor_remarks ?? '');
                          }}
                        >
                          <Award size={14} /> Grade
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="vr-studio__icon-btn"
                          style={{ color: '#fda4af' }}
                          onClick={() => void handleDelete(w.id)}
                          title="Delete VR world"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QR Code Share Modal */}
      {qrWorld && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ background: 'rgba(2, 6, 23, 0.78)', zIndex: 1050 }}
          onClick={() => setQrWorld(null)}
        >
          <div
            className="rounded-4 p-4 d-flex flex-column align-items-center gap-3 text-center"
            style={{
              width: 'min(380px, 100%)',
              background: '#0f172a',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              color: '#f8fafc'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-center w-100">
              <strong style={{ color: '#7dd3fc' }}>Scan on Phone for VR Headset!</strong>
              <button
                type="button"
                className="vr-studio__icon-btn"
                style={{ padding: '0.2rem 0.4rem' }}
                onClick={() => setQrWorld(null)}
              >
                <X size={14} />
              </button>
            </div>
            <div className="p-3 bg-white rounded-3">
              <QrCodeSvg value={getShareUrl(qrWorld.id)} size={168} />
            </div>
            <div>
              <div className="fw-bold">{qrWorld.name}</div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>By {qrWorld.author_name}</div>
            </div>
            <div className="d-flex gap-2 w-100">
              <button
                type="button"
                className="vr-studio__icon-btn flex-grow-1 justify-content-center"
                onClick={() => void handleCopyLink(qrWorld.id)}
              >
                {copiedId === qrWorld.id ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                {copiedId === qrWorld.id ? 'Copied!' : 'Copy Link'}
              </button>
              <a
                href={`/vr/${qrWorld.id}`}
                target="_blank"
                rel="noreferrer"
                className="vr-studio__icon-btn vr-studio__icon-btn--accent flex-grow-1 justify-content-center text-decoration-none"
              >
                <ExternalLink size={14} /> Open Tour
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Instructor Grading Modal */}
      {gradingWorld && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ background: 'rgba(2, 6, 23, 0.78)', zIndex: 1050 }}
          onClick={() => setGradingWorld(null)}
        >
          <div
            className="rounded-4 p-4 d-flex flex-column gap-3"
            style={{
              width: 'min(420px, 100%)',
              background: '#0f172a',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              color: '#f8fafc'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-center">
              <strong style={{ color: '#7dd3fc' }}>Grade VR World Submission</strong>
              <button
                type="button"
                className="vr-studio__icon-btn"
                style={{ padding: '0.2rem 0.4rem' }}
                onClick={() => setGradingWorld(null)}
              >
                <X size={14} />
              </button>
            </div>
            <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
              <strong>{gradingWorld.name}</strong> by {gradingWorld.author_name}
            </div>
            <div className="vr-studio__field">
              <span className="vr-studio__field-row">Score (0 – 100)</span>
              <input
                type="number"
                min={0}
                max={100}
                className="vr-studio__input"
                value={gradeScore}
                onChange={(e) => setGradeScore(e.target.value)}
                placeholder="e.g. 95"
              />
            </div>
            <div className="vr-studio__field">
              <span className="vr-studio__field-row">Instructor Remarks / Feedback</span>
              <textarea
                rows={3}
                className="vr-studio__textarea"
                value={gradeRemarks}
                onChange={(e) => setGradeRemarks(e.target.value)}
                placeholder="Great creativity with the Quantum Atom quiz and neon lighting!"
              />
            </div>
            <button
              type="button"
              className="vr-studio__play-btn justify-content-center"
              disabled={savingGrade}
              onClick={() => void handleSaveGrade()}
            >
              <Send size={14} /> {savingGrade ? 'Saving...' : 'Save Grade & Remarks'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
