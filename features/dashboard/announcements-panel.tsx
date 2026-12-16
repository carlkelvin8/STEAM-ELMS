'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  BookOpen,
  Check,
  CheckCircle2,
  Edit3,
  Megaphone,
  Pin,
  PinOff,
  Search,
  Sparkles,
  Trash2
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  AnnouncementAudience,
  AnnouncementItem,
  AnnouncementPriority,
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncements,
  updateAnnouncement
} from '@/services/announcementService';

function formatDateTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}

type CourseOption = {
  id: string;
  title: string;
};

const priorityMeta: Record<
  AnnouncementPriority,
  { label: string; badgeVariant: 'secondary' | 'warning' | 'danger'; borderClass: string }
> = {
  normal: { label: 'Normal', badgeVariant: 'secondary', borderClass: '' },
  important: { label: 'Important', badgeVariant: 'warning', borderClass: 'border-warning-subtle' },
  urgent: { label: 'Urgent', badgeVariant: 'danger', borderClass: 'border-danger-subtle' }
};

const audienceLabel: Record<AnnouncementAudience, string> = {
  all: 'All learners & staff',
  student: 'Students only',
  instructor: 'Instructors only'
};

export function AnnouncementsPanel({
  canPost,
  currentUserId,
  currentUserRole,
  variant = 'compact'
}: {
  canPost: boolean;
  currentUserId?: string;
  currentUserRole?: 'student' | 'instructor' | 'administrator';
  variant?: 'compact' | 'full';
}) {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Composer state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [courseId, setCourseId] = useState('');
  const [targetRole, setTargetRole] = useState<AnnouncementAudience>('student');
  const [priority, setPriority] = useState<AnnouncementPriority>('normal');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  // Feed filters & student read tracking
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'pinned' | 'urgent' | 'important'>('all');
  const [readIds, setReadIds] = useState<string[]>([]);

  // Edit & delete state
  const [editingItem, setEditingItem] = useState<AnnouncementItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editCourseId, setEditCourseId] = useState('');
  const [editTargetRole, setEditTargetRole] = useState<AnnouncementAudience>('all');
  const [editPriority, setEditPriority] = useState<AnnouncementPriority>('normal');
  const [editPinned, setEditPinned] = useState(false);
  const [deletingItem, setDeletingItem] = useState<AnnouncementItem | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('sf_announcements_ack_ids');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setReadIds(parsed.filter((v): v is string => typeof v === 'string'));
        }
      }
    } catch {}
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [announcementsData, coursesData] = await Promise.all([
        fetchAnnouncements(),
        canPost
          ? fetch('/api/lms/courses')
              .then((r) => (r.ok ? r.json() : []))
              .catch(() => [])
          : Promise.resolve([])
      ]);
      setItems(announcementsData);
      if (Array.isArray(coursesData)) {
        setCourses(coursesData.map((c: { id: string; title: string }) => ({ id: c.id, title: c.title })));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load announcements.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [canPost]);

  useEffect(() => {
    load();
  }, [load]);

  const markAsRead = (id: string) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem('sf_announcements_ack_ids', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handlePost = async () => {
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createAnnouncement({
        title: title.trim(),
        body: body.trim(),
        course_id: courseId || null,
        target_role: targetRole,
        priority,
        pinned
      });
      setTitle('');
      setBody('');
      setPriority('normal');
      setPinned(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post announcement.');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (item: AnnouncementItem) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditBody(item.body);
    setEditCourseId(item.course_id ?? '');
    setEditTargetRole(item.target_role);
    setEditPriority(item.priority ?? 'normal');
    setEditPinned(Boolean(item.pinned));
  };

  const handleSaveEdit = async () => {
    if (!editingItem || !editTitle.trim() || !editBody.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateAnnouncement({
        id: editingItem.id,
        title: editTitle.trim(),
        body: editBody.trim(),
        course_id: editCourseId || null,
        target_role: editTargetRole,
        priority: editPriority,
        pinned: editPinned
      });
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      setEditingItem(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update announcement.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (item: AnnouncementItem) => {
    try {
      await updateAnnouncement({ id: item.id, pinned: !item.pinned });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update pin state.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setSaving(true);
    try {
      await deleteAnnouncement(deletingItem.id);
      setItems((prev) => prev.filter((item) => item.id !== deletingItem.id));
      setDeletingItem(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete announcement.');
    } finally {
      setSaving(false);
    }
  };

  const canManageItem = (item: AnnouncementItem) =>
    canPost && (currentUserRole === 'administrator' || currentUserId === item.author_id);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (filterMode === 'pinned' && !item.pinned) return false;
      if (filterMode === 'urgent' && item.priority !== 'urgent') return false;
      if (filterMode === 'important' && item.priority !== 'important') return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.author_name.toLowerCase().includes(q) ||
        (item.course_title ?? '').toLowerCase().includes(q)
      );
    });
    return variant === 'compact' ? list.slice(0, 6) : list;
  }, [items, searchQuery, filterMode, variant]);

  const unreadCount = useMemo(
    () => items.filter((item) => !readIds.includes(item.id)).length,
    [items, readIds]
  );

  return (
    <Card className="mb-0 border-0 shadow-sm overflow-hidden">
      <CardHeader className="px-4 pt-4 pb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <span className="sq sq--sm sq--indigo">
              <Megaphone size={15} />
            </span>
            <div>
              <CardTitle className="mb-0">Announcements</CardTitle>
              <CardDescription className="mb-0">
                Course and campus updates from instructors and administrators.
              </CardDescription>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            {!canPost && unreadCount > 0 ? (
              <Badge variant="default">{unreadCount} unread</Badge>
            ) : null}
            <Badge variant="secondary">{items.length} posted</Badge>
          </div>
        </div>
      </CardHeader>

      <div className="card-body pt-0 px-4 pb-4 d-flex flex-column gap-3">
        {error ? (
          <div className="alert alert-danger py-2 px-3 small mb-0">{error}</div>
        ) : null}

        {canPost ? (
          <div className="rounded-3 border p-3 bg-body-tertiary d-grid gap-3">
            <div className="d-flex align-items-center justify-content-between">
              <span className="small fw-semibold text-strong d-inline-flex align-items-center gap-2">
                <Sparkles size={14} className="text-primary" /> Broadcast new announcement
              </span>
              <label className="d-inline-flex align-items-center gap-2 small fw-medium mb-0">
                <input
                  type="checkbox"
                  className="form-check-input m-0"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                />
                <span>Pin to top</span>
              </label>
            </div>

            <div className="row g-2">
              <div className="col-md-5">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Announcement title (e.g. Midterm Lab Schedule)"
                  aria-label="Announcement title"
                />
              </div>
              <div className="col-md-3">
                <Select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  aria-label="Target course"
                >
                  <option value="">All courses</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="col-6 col-md-2">
                <Select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value as AnnouncementAudience)}
                  aria-label="Target audience"
                >
                  <option value="student">Students</option>
                  <option value="all">Everyone</option>
                  <option value="instructor">Instructors</option>
                </Select>
              </div>
              <div className="col-6 col-md-2">
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as AnnouncementPriority)}
                  aria-label="Priority"
                >
                  <option value="normal">Normal</option>
                  <option value="important">Important</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </div>
            </div>

            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your update, deadline reminder, or class instruction for learners..."
              aria-label="Announcement message"
              rows={3}
            />

            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <span className="small text-muted">
                Visible to: <strong className="text-strong">{audienceLabel[targetRole]}</strong>
              </span>
              <Button size="sm" onClick={handlePost} disabled={saving || !title.trim() || !body.trim()}>
                {saving ? 'Posting…' : 'Post announcement'}
              </Button>
            </div>
          </div>
        ) : null}

        {items.length > 0 ? (
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 rounded-3 border bg-body-tertiary p-2 px-3">
            <div className="position-relative flex-grow-1" style={{ maxWidth: 440, minWidth: 220 }}>
              <Search
                size={14}
                className="position-absolute top-50 start-0 translate-middle-y ms-3 text-muted pe-none"
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search announcements..."
                aria-label="Search announcements"
                className="ps-5"
              />
            </div>

            <div className="d-flex flex-wrap gap-1">
              {(['all', 'pinned', 'urgent', 'important'] as const).map((mode) => (
                <Button
                  key={mode}
                  type="button"
                  size="sm"
                  variant={filterMode === mode ? 'default' : 'secondary'}
                  onClick={() => setFilterMode(mode)}
                >
                  {mode === 'all'
                    ? 'All'
                    : mode === 'pinned'
                      ? 'Pinned'
                      : mode === 'urgent'
                        ? 'Urgent'
                        : 'Important'}
                </Button>
              ))}
            </div>
          </div>
        ) : null}

        {loading ? (
          <p className="small text-muted mb-0">Loading announcements…</p>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-3 border p-4 text-center text-muted small">
            {items.length === 0
              ? 'No announcements posted yet.'
              : 'No announcements match your current search or filter.'}
          </div>
        ) : (
          (() => {
            const pinnedList = filteredItems.filter((it) => it.pinned);
            const feedList = filteredItems.filter((it) => !it.pinned);
            const getInitials = (name: string) =>
              name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() ?? '')
                .join('') || 'ST';

            const renderActions = (item: AnnouncementItem, isRead: boolean, manageable: boolean) => (
              <div className="d-flex align-items-center gap-1 flex-shrink-0">
                {!canPost ? (
                  <button
                    type="button"
                    onClick={() => markAsRead(item.id)}
                    aria-label={isRead ? `Read ${item.title}` : `Mark ${item.title} as read`}
                    className={`btn btn-sm rounded-pill d-inline-flex align-items-center gap-1 px-3 ${
                      isRead ? 'btn-outline-success' : 'btn-outline-secondary'
                    }`}
                    style={{ fontSize: '0.76rem', fontWeight: 600 }}
                  >
                    {isRead ? <CheckCircle2 size={13} /> : <Check size={13} />}
                    {isRead ? 'Read' : 'Mark read'}
                  </button>
                ) : null}

                {manageable ? (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={item.pinned ? `Unpin ${item.title}` : `Pin ${item.title}`}
                      title={item.pinned ? 'Unpin' : 'Pin to top'}
                      onClick={() => handleTogglePin(item)}
                    >
                      {item.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Edit ${item.title}`}
                      title="Edit"
                      onClick={() => openEdit(item)}
                    >
                      <Edit3 size={14} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${item.title}`}
                      title="Delete"
                      onClick={() => setDeletingItem(item)}
                    >
                      <Trash2 size={14} className="text-danger" />
                    </Button>
                  </>
                ) : null}
              </div>
            );

            return (
              <div className="d-flex flex-column gap-4 pt-1">
                {/* FEATURED PINNED SPOTLIGHT GRID */}
                {pinnedList.length > 0 && (
                  <div className="d-flex flex-column gap-2">
                    <div className="d-flex align-items-center gap-2 small fw-bold text-uppercase text-muted" style={{ letterSpacing: '0.06em', fontSize: '0.7rem' }}>
                      <Pin size={12} className="text-primary" /> Pinned Highlights ({pinnedList.length})
                    </div>
                    <div className="row g-3 align-items-stretch">
                      {pinnedList.map((item) => {
                        const pMeta = priorityMeta[item.priority ?? 'normal'];
                        const isRead = readIds.includes(item.id);
                        const manageable = canManageItem(item);
                        const accent =
                          item.priority === 'urgent'
                            ? 'linear-gradient(90deg, #ef4444, #f97316)'
                            : item.priority === 'important'
                              ? 'linear-gradient(90deg, #f59e0b, #eab308)'
                              : 'linear-gradient(90deg, #2563eb, #06b6d4)';

                        return (
                          <div key={item.id} className={pinnedList.length === 1 ? 'col-12' : 'col-lg-6'}>
                            <article className="h-100 rounded-4 border overflow-hidden d-flex flex-column bg-body shadow-sm">
                              <div style={{ height: 4, background: accent }} />
                              <div className="p-4 d-flex flex-column gap-3 flex-grow-1">
                                <div className="d-flex align-items-start justify-content-between gap-2">
                                  <div className="d-flex flex-wrap align-items-center gap-2">
                                    {item.priority && item.priority !== 'normal' ? (
                                      <Badge variant={pMeta.badgeVariant}>
                                        {item.priority === 'urgent' ? (
                                          <AlertTriangle size={12} />
                                        ) : (
                                          <BellRing size={12} />
                                        )}
                                        {pMeta.label}
                                      </Badge>
                                    ) : (
                                      <Badge variant="default">
                                        <Pin size={12} /> Pinned
                                      </Badge>
                                    )}
                                    {item.course_title ? (
                                      <Badge variant="secondary">
                                        <BookOpen size={12} className="opacity-75" />
                                        {item.course_title}
                                      </Badge>
                                    ) : null}
                                  </div>
                                  {renderActions(item, isRead, manageable)}
                                </div>

                                <div style={{ overflowWrap: 'anywhere' }}>
                                  <h3 className="h5 fw-bold text-strong mb-2" style={{ lineHeight: 1.35 }}>
                                    {item.title}
                                  </h3>
                                  <p className="text-muted mb-0" style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', lineHeight: 1.68 }}>
                                    {item.body}
                                  </p>
                                </div>

                                <div className="mt-auto pt-3 border-top d-flex align-items-center justify-content-between gap-2">
                                  <div className="d-flex align-items-center gap-2 min-w-0">
                                    <span
                                      className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                                      style={{
                                        width: 30,
                                        height: 30,
                                        fontSize: '0.72rem',
                                        background: 'rgba(37, 99, 235, 0.14)',
                                        color: '#2563eb'
                                      }}
                                    >
                                      {getInitials(item.author_name)}
                                    </span>
                                    <span className="small fw-semibold text-strong text-truncate">
                                      {item.author_name}
                                    </span>
                                  </div>
                                  <span className="small text-muted tabular flex-shrink-0" style={{ fontSize: '0.76rem' }}>
                                    {formatDateTime(item.created_at)}
                                  </span>
                                </div>
                              </div>
                            </article>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* EDITORIAL DIVIDED FEED FOR REGULAR UPDATES */}
                {feedList.length > 0 && (
                  <div className="d-flex flex-column gap-2">
                    {pinnedList.length > 0 && (
                      <div className="small fw-bold text-uppercase text-muted" style={{ letterSpacing: '0.06em', fontSize: '0.7rem' }}>
                        Recent Updates ({feedList.length})
                      </div>
                    )}
                    <div className="rounded-4 border overflow-hidden bg-body">
                      {feedList.map((item, idx) => {
                        const pMeta = priorityMeta[item.priority ?? 'normal'];
                        const isRead = readIds.includes(item.id);
                        const manageable = canManageItem(item);

                        return (
                          <article
                            key={item.id}
                            className={`p-4 d-flex gap-3 align-items-start ${idx > 0 ? 'border-top' : ''}`}
                          >
                            <span
                              className="rounded-circle d-none d-sm-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0 mt-1"
                              style={{
                                width: 38,
                                height: 38,
                                fontSize: '0.78rem',
                                background:
                                  item.priority === 'important'
                                    ? 'rgba(245, 158, 11, 0.16)'
                                    : 'rgba(14, 165, 233, 0.14)',
                                color: item.priority === 'important' ? '#d97706' : '#0284c7'
                              }}
                            >
                              {getInitials(item.author_name)}
                            </span>

                            <div className="min-w-0 flex-grow-1" style={{ overflowWrap: 'anywhere' }}>
                              <div className="d-flex flex-column flex-sm-row align-items-start justify-content-between gap-2 mb-2">
                                <div className="d-flex flex-wrap align-items-center gap-2">
                                  <span className="small fw-semibold text-strong">{item.author_name}</span>
                                  <span className="text-muted small">·</span>
                                  <span className="small text-muted tabular">{formatDateTime(item.created_at)}</span>
                                  {item.priority && item.priority !== 'normal' ? (
                                    <Badge variant={pMeta.badgeVariant}>
                                      {item.priority === 'urgent' ? (
                                        <AlertTriangle size={12} />
                                      ) : (
                                        <BellRing size={12} />
                                      )}
                                      {pMeta.label}
                                    </Badge>
                                  ) : null}
                                  {item.course_title ? (
                                    <Badge variant="secondary">
                                      <BookOpen size={12} className="opacity-75" />
                                      {item.course_title}
                                    </Badge>
                                  ) : null}
                                  {canPost ? (
                                    <Badge variant="secondary">{audienceLabel[item.target_role]}</Badge>
                                  ) : null}
                                </div>
                                {renderActions(item, isRead, manageable)}
                              </div>

                              <h3 className="h6 fw-bold text-strong mb-2">{item.title}</h3>
                              <p className="small text-muted mb-0" style={{ whiteSpace: 'pre-line', lineHeight: 1.65 }}>
                                {item.body}
                              </p>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()
        )}
      </div>

      <Dialog
        open={Boolean(editingItem)}
        onOpenChange={(open) => {
          if (!open) setEditingItem(null);
        }}
        title="Edit announcement"
        description="Update the announcement message, audience, or priority."
      >
        <div className="d-grid gap-3">
          <Input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="Announcement title"
            aria-label="Edit title"
          />
          <div className="row g-2">
            <div className="col-sm-4">
              <Select
                value={editCourseId}
                onChange={(e) => setEditCourseId(e.target.value)}
                aria-label="Edit course"
              >
                <option value="">All courses</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="col-sm-4">
              <Select
                value={editTargetRole}
                onChange={(e) => setEditTargetRole(e.target.value as AnnouncementAudience)}
                aria-label="Edit audience"
              >
                <option value="student">Students</option>
                <option value="all">Everyone</option>
                <option value="instructor">Instructors</option>
              </Select>
            </div>
            <div className="col-sm-4">
              <Select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as AnnouncementPriority)}
                aria-label="Edit priority"
              >
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </Select>
            </div>
          </div>
          <Textarea
            value={editBody}
            onChange={(e) => setEditBody(e.target.value)}
            rows={4}
            aria-label="Edit body"
          />
          <label className="d-inline-flex align-items-center gap-2 small fw-medium">
            <input
              type="checkbox"
              className="form-check-input m-0"
              checked={editPinned}
              onChange={(e) => setEditPinned(e.target.checked)}
            />
            <span>Pin to top</span>
          </label>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="ghost" onClick={() => setEditingItem(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={saving || !editTitle.trim() || !editBody.trim()}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null);
        }}
        title="Delete announcement?"
        description="This will remove the announcement for all students and instructors."
      >
        <div className="d-grid gap-3">
          <p className="small mb-0">
            Delete <strong>{deletingItem?.title}</strong>?
          </p>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="ghost" onClick={() => setDeletingItem(null)} disabled={saving}>
              Cancel
            </Button>
            <button type="button" className="btn btn-danger" onClick={handleConfirmDelete} disabled={saving}>
              {saving ? 'Deleting…' : 'Delete announcement'}
            </button>
          </div>
        </div>
      </Dialog>
    </Card>
  );
}
