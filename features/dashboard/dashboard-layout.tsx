'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ElementType } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Box,
  Building2,
  Calendar,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Flag,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
  Presentation,
  Settings2,
  Sparkles,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { Brand } from '@/components/brand';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { UserAvatar } from '@/components/ui/user-avatar';
import { CommandPalette, type CommandItem } from '@/features/dashboard/command-palette';
import { KeyboardShortcutsModal } from '@/features/dashboard/keyboard-shortcuts';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { signOut } from '@/services/authService';
import { cn } from '@/utils/cn';

type DashboardRole = 'student' | 'instructor' | 'administrator';

type NavItem = {
  href: string;
  label: string;
  description: string;
  icon: ElementType;
  badge?: string;
};

// Separated page routes for each workspace role.
const roleNavigation: Record<DashboardRole, NavItem[]> = {
  student: [
    { href: '/dashboard', label: 'Overview', description: 'Learning progress and insights', icon: LayoutDashboard },
    { href: '/dashboard/enrollments', label: 'Enrollments', description: 'Current courses and progress', icon: BookOpen },
    { href: '/dashboard/lessons', label: 'Lessons', description: 'Next lessons to continue', icon: PlayCircle },
    { href: '/dashboard/assessments', label: 'Assessments', description: 'Open assessments and due dates', icon: ClipboardCheck },
    { href: '/dashboard/attendance', label: 'Attendance', description: 'Check in and view attendance', icon: CalendarCheck },
    { href: '/dashboard/announcements', label: 'Announcements', description: 'Teacher broadcasts & updates', icon: Megaphone },
    { href: '/dashboard/calendar', label: 'Calendar', description: 'Weekly schedule & due dates', icon: Calendar },
    { href: '/dashboard/ar-labs', label: 'AR/VR Studio', description: 'Create 3D Virtual Reality worlds & explore AR STEAM labs', icon: Box, badge: 'VR' },
    { href: '/dashboard/certificates', label: 'Certificates', description: 'Earned course credentials', icon: Award },
    { href: '/dashboard/analytics', label: 'Analytics', description: 'Learning history and performance', icon: BarChart3 },
    { href: '/dashboard/profile', label: 'Profile', description: 'Account settings and bio', icon: UserCheck }
  ],
  instructor: [
    { href: '/instructor', label: 'Overview', description: 'Instructor performance metrics', icon: LayoutDashboard },
    { href: '/instructor/courses', label: 'Courses', description: 'Manage published content & modules', icon: BookOpen },
    { href: '/instructor/assessments', label: 'Assessments', description: 'Assessment builder and grading', icon: ClipboardCheck },
    { href: '/instructor/attendance', label: 'Attendance', description: 'Roll call and check-in codes', icon: CalendarCheck },
    { href: '/instructor/announcements', label: 'Announcements', description: 'Broadcast updates to learners', icon: Megaphone },
    { href: '/instructor/calendar', label: 'Calendar', description: 'Weekly teaching schedule & due dates', icon: Calendar },
    { href: '/instructor/ar-labs', label: 'AR/VR Studio', description: 'Build VR worlds and preview AR STEAM labs', icon: Box, badge: 'VR' },
    { href: '/instructor/reports', label: 'Reports', description: 'Student analytics and insights', icon: BarChart3 }
  ],
  administrator: [
    { href: '/admin', label: 'Overview', description: 'Platform health and adoption', icon: LayoutDashboard },
    { href: '/admin/users', label: 'Users', description: 'Manage accounts and roles', icon: Users },
    { href: '/admin/institutions', label: 'Institutions', description: 'Manage institutions and adoption', icon: Building2 },
    { href: '/admin/configuration', label: 'Configuration', description: 'System settings and platform controls', icon: Settings2 },
    { href: '/admin/moderation', label: 'Moderation', description: 'Review flagged content and workflows', icon: Flag },
    { href: '/admin/ar-labs', label: 'AR/VR Studio', description: 'Manage platform AR/VR studio experiences', icon: Box, badge: 'VR' },
    { href: '/admin/analytics', label: 'Analytics', description: 'Platform performance metrics', icon: BarChart3 },
    { href: '/admin/reports', label: 'Reports', description: 'Scheduled and generated reporting', icon: FileText },
    { href: '/admin/activity', label: 'Activity', description: 'Platform audit trail and sign-in logs', icon: Activity }
  ]
};

type Workspace = {
  role: DashboardRole;
  href: string;
  label: string;
  icon: ElementType;
  color: string;
};

const workspaces: Workspace[] = [
  { role: 'student', href: '/dashboard', label: 'Student', icon: GraduationCap, color: 'blue' },
  { role: 'instructor', href: '/instructor', label: 'Instructor', icon: Presentation, color: 'yellow' },
  { role: 'administrator', href: '/admin', label: 'Administrator', icon: Building2, color: 'teal' }
];

// Which workspaces each role may open (mirrors the checks in middleware.ts).
const accessibleWorkspaces: Record<DashboardRole, DashboardRole[]> = {
  student: ['student'],
  instructor: ['instructor', 'student'],
  administrator: ['administrator', 'instructor', 'student']
};

const roleLabel: Record<DashboardRole, string> = {
  student: 'Student',
  instructor: 'Instructor',
  administrator: 'Administrator'
};

type NotificationItem = {
  title: string;
  message: string;
  time: string;
  icon: ElementType;
  color: string;
  href?: string;
};

const fallbackNotifications: NotificationItem[] = [
  {
    title: 'Workspace ready',
    message: 'Your STEAM-CCW workspace is synced with local SQLite.',
    time: 'Just now',
    icon: Sparkles,
    color: 'teal'
  }
];

function roleFromPath(pathname: string): DashboardRole | null {
  if (pathname.startsWith('/admin')) return 'administrator';
  if (pathname.startsWith('/instructor')) return 'instructor';
  if (pathname.startsWith('/dashboard')) return 'student';
  return null;
}

/** Closes a popover when clicking outside of it or pressing Escape. */
function useDismiss(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return ref;
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { session } = useSupabaseAuth();
  const pathname = usePathname() ?? '/dashboard';
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [activeNotification, setActiveNotification] = useState<NotificationItem | null>(null);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(fallbackNotifications);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const sessionRole = session?.user?.user_metadata?.role as DashboardRole | undefined;
  // The page being viewed decides the workspace; the account role decides which other workspaces are listed.
  const workspaceRole = roleFromPath(pathname) ?? sessionRole ?? 'student';

  useEffect(() => {
    try {
      const savedRead = localStorage.getItem('sf_notifications_read_ids');
      if (savedRead) {
        const parsed = JSON.parse(savedRead);
        if (Array.isArray(parsed)) {
          setReadNotificationIds(parsed.filter((item): item is string => typeof item === 'string'));
        }
      }
      setSidebarCollapsed(localStorage.getItem('sf_sidebar_collapsed') === 'true');
    } catch {
      setReadNotificationIds([]);
      setSidebarCollapsed(false);
    }
  }, []);

  const toggleDesktopSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sf_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        toggleDesktopSidebar();
      } else if (event.altKey && event.key.toLowerCase() === 't') {
        event.preventDefault();
        const current = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-bs-theme', next);
        try {
          localStorage.setItem('sf-theme', next);
        } catch {}
        window.dispatchEvent(new CustomEvent('sf-theme-change', { detail: next }));
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  const profileRef = useDismiss(profileOpen, () => setProfileOpen(false));
  const notificationsRef = useDismiss(notificationsOpen, () => setNotificationsOpen(false));

  useEffect(() => {
    const onProfileUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ avatarUrl?: string | null }>).detail;
      if (detail && 'avatarUrl' in detail) {
        setAvatarUrl(detail.avatarUrl ?? null);
      }
    };
    window.addEventListener('sf-profile-updated', onProfileUpdated);
    return () => window.removeEventListener('sf-profile-updated', onProfileUpdated);
  }, []);

  useEffect(() => {
    if (!session?.user.id) return;
    let active = true;

    Promise.all([
      fetch('/api/lms/courses').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/lms/assessments').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/lms/announcements').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/auth/profile').then((r) => (r.ok ? r.json() : null))
    ])
      .then(
        ([courses, assessments, announcements, profileData]: [
          Array<{ title: string; status: string }>,
          Array<{ title: string; published?: boolean; status?: string }>,
          Array<{ title: string; body: string; author_name: string; priority?: string }>,
          { avatarUrl?: string | null } | null
        ]) => {
          if (!active) return;
          if (profileData?.avatarUrl !== undefined) {
            setAvatarUrl(profileData.avatarUrl ?? null);
          }
          const items: NotificationItem[] = [];
          const latestAnnouncement = announcements[0];
          if (latestAnnouncement) {
            const annHref =
              workspaceRole === 'instructor'
                ? '/instructor/announcements'
                : '/dashboard/announcements';
            items.push({
              title: latestAnnouncement.title,
              message: `${latestAnnouncement.author_name}: ${latestAnnouncement.body}`,
              time: latestAnnouncement.priority === 'urgent' ? 'Urgent' : 'Announcement',
              icon: Megaphone,
              color: latestAnnouncement.priority === 'urgent' ? 'pink' : 'indigo',
              href: annHref
            });
          }
          const latestAssessment =
            assessments.find((a) => a.published || a.status === 'published') ?? assessments[0];
          if (latestAssessment) {
            const assessHref =
              workspaceRole === 'administrator'
                ? '/admin/moderation'
                : workspaceRole === 'instructor'
                  ? '/instructor/assessments'
                  : '/dashboard/assessments';
            items.push({
              title: latestAssessment.title,
              message:
                latestAssessment.published || latestAssessment.status === 'published'
                  ? 'Published assessment available.'
                  : 'Draft assessment in progress.',
              time: 'Live',
              icon: ClipboardCheck,
              color: 'indigo',
              href: assessHref
            });
          }
          const latestCourse = courses.find((c) => c.status === 'published') ?? courses[0];
          if (latestCourse) {
            const courseHref =
              workspaceRole === 'administrator'
                ? '/admin/moderation'
                : workspaceRole === 'instructor'
                  ? '/instructor/courses'
                  : '/dashboard/enrollments';
            items.push({
              title: latestCourse.title,
              message: `Course status: ${latestCourse.status}.`,
              time: 'Live',
              icon: BookOpen,
              color: 'blue',
              href: courseHref
            });
          }
          items.push(...fallbackNotifications);
          setNotifications(items);
        }
      )
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [session?.user.id, workspaceRole]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const accountRole = sessionRole ?? workspaceRole;
  const firstName = session?.user?.user_metadata?.first_name ?? 'Guest';
  const lastName = session?.user?.user_metadata?.last_name ?? '';
  const displayName = `${firstName} ${lastName}`.trim();
  const email = session?.user?.email;

  const sections = roleNavigation[workspaceRole];
  const activeSection = sections.find((item) => item.href === pathname) ?? sections[0];
  const activeHref = activeSection.href;
  const workspace = workspaces.find((item) => item.role === workspaceRole) ?? workspaces[0];
  const visibleWorkspaces = workspaces.filter((item) => accessibleWorkspaces[accountRole].includes(item.role) || item.role === workspaceRole);
  const WorkspaceIcon = workspace.icon;

  const getNotifId = (n: NotificationItem) => `${n.href ?? ''}:${n.title}:${n.message}`;
  const unreadCount = notifications.filter((n) => !readNotificationIds.includes(getNotifId(n))).length;
  const allNotificationsRead = unreadCount === 0;

  const markNotificationsRead = (titles: string[]) => {
    setReadNotificationIds((prev) => {
      const next = Array.from(new Set([...prev, ...titles]));
      try {
        localStorage.setItem('sf_notifications_read_ids', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  function requestSignOut() {
    setProfileOpen(false);
    setSidebarOpen(false);
    setSignOutConfirmOpen(true);
  }

  async function handleConfirmSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      setSignOutConfirmOpen(false);
      router.push('/login');
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className={cn('app-shell', sidebarCollapsed && 'is-collapsed')}>
      <aside className={cn('sidebar', sidebarOpen && 'is-open')} aria-label="Sidebar">
        <div className="sidebar__head">
          <Brand href="/" subtitle="Learning Platform" />
          <button type="button" className="btn-icon d-lg-none" aria-label="Close menu" onClick={() => setSidebarOpen(false)}>
            <X size={16} />
          </button>
        </div>

        <div className="sidebar__body">
          {visibleWorkspaces.length > 1 ? (
            <div className="sidebar__ws-group">
              <p className="sidebar__section mt-0">
                <span>Workspace</span>
                <span className="sidebar__section-count">{visibleWorkspaces.length}</span>
              </p>
              <nav className="sidebar__ws-switcher" aria-label="Workspaces">
                {visibleWorkspaces.map((item) => {
                  const Icon = item.icon;
                  const active = item.role === workspaceRole;
                  return (
                    <Link
                      key={item.role}
                      href={item.href}
                      className={cn('sidebar__ws-pill', active && 'is-active')}
                      aria-current={active ? 'page' : undefined}
                      title={`${item.label} workspace`}
                    >
                      <span className={`sq sq--xs sq--${item.color}`}>
                        <Icon size={11} />
                      </span>
                      <span className="text-truncate">{item.label === 'Administrator' ? 'Admin' : item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          ) : (
            <div className="sidebar__role-banner">
              <span className={`sq sq--sm sq--${workspace.color}`}>
                <WorkspaceIcon size={14} />
              </span>
              <div className="min-w-0 flex-grow-1">
                <div className="fw-semibold text-strong small text-truncate">{roleLabel[workspaceRole]} Portal</div>
                <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>STEAM-CCW Academy</div>
              </div>
              <span className="ws-status-dot flex-shrink-0" title="Active portal" aria-hidden="true" />
            </div>
          )}

          <p className="sidebar__section">
            <span>Navigation</span>
            <span className="sidebar__section-count">{sections.length}</span>
          </p>
          <nav className="sidebar__nav" aria-label="Sections">
            {sections.map((item) => {
              const Icon = item.icon;
              const active = item.href === activeHref;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.description}
                  className={cn('nav-item-link', active && 'is-active')}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setSidebarOpen(false)}
                >
                  <span className="nav-item-link__icon">
                    <Icon size={15} />
                  </span>
                  <span className="flex-grow-1 text-truncate">{item.label}</span>
                  {item.badge ? <span className="sidebar__ar-badge">{item.badge}</span> : null}
                  {active ? <ChevronRight size={13} className="nav-item-link__arrow" aria-hidden="true" /> : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="sidebar__footer">
          <div className="sidebar__user">
            <span className="ws-profile-avatar-wrap">
              <UserAvatar src={avatarUrl} name={displayName} size={36} className="sidebar__user-avatar" />
              <span className="ws-avatar-status" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-grow-1">
              <div className="sidebar__user-name text-truncate">{displayName}</div>
              <div className="sidebar__user-meta text-truncate">{email ?? roleLabel[accountRole]}</div>
            </div>
            <button
              type="button"
              className="sidebar__signout-btn"
              onClick={requestSignOut}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
      {sidebarOpen ? <div className="sidebar-backdrop d-lg-none" onClick={() => setSidebarOpen(false)} /> : null}

      <div className="min-w-0">
        <header className="ws-header">
          <div className="ws-header__row">
            <div className="ws-header__left">
              <button type="button" className="btn-icon d-lg-none" aria-label="Open menu" onClick={() => setSidebarOpen(true)}>
                <Menu size={16} />
              </button>
              <button
                type="button"
                className="btn-icon d-none d-lg-inline-flex"
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-expanded={!sidebarCollapsed}
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={toggleDesktopSidebar}
              >
                {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
              </button>

              <div className="ws-breadcrumb" aria-label="Current location">
                <Link href={workspace.href} className="ws-context-pill" title={`${roleLabel[workspaceRole]} workspace`}>
                  <span className={`sq sq--xs sq--${workspace.color}`}>
                    <WorkspaceIcon size={12} />
                  </span>
                  <span className="text-truncate">{roleLabel[workspaceRole]}</span>
                </Link>
                <ChevronRight size={14} className="ws-breadcrumb__sep d-none d-sm-inline-flex" aria-hidden="true" />
                <div className="ws-breadcrumb__current d-none d-sm-flex">
                  <span className="ws-breadcrumb__title text-truncate">{activeSection.label}</span>
                  {activeSection.badge ? <span className="sidebar__ar-badge">{activeSection.badge}</span> : null}
                </div>
              </div>

              <div className="ws-status-pill d-none d-xxl-inline-flex" title="Local SQLite workspace synced">
                <span className="ws-status-dot" aria-hidden="true" />
                <span>STEAM-CCW Academy</span>
              </div>
            </div>

            <div className="ws-header__right">
              <CommandPalette
                items={visibleWorkspaces.flatMap((ws): CommandItem[] =>
                  roleNavigation[ws.role].map((nav) => ({
                    label: nav.label,
                    description: nav.description,
                    href: nav.href,
                    category: ws.label
                  }))
                )}
              />

              <div className="ws-action-group">
                <KeyboardShortcutsModal />
                <ThemeToggle className="ws-action-btn" />

                <div className="position-relative" ref={notificationsRef}>
                  <button
                    type="button"
                    className={cn('ws-action-btn', notificationsOpen && 'is-open')}
                    aria-label={`Notifications (${unreadCount} new)`}
                    aria-expanded={notificationsOpen}
                    title="Notifications"
                    onClick={() => {
                      setNotificationsOpen((value) => !value);
                      setProfileOpen(false);
                    }}
                  >
                    <Bell size={16} />
                    {unreadCount > 0 ? <span className="dot-badge">{unreadCount}</span> : null}
                  </button>

                  {notificationsOpen ? (
                    <div className="popover-panel ws-popover" style={{ width: 356, maxWidth: 'calc(100vw - 1.5rem)' }} role="dialog" aria-label="Notifications">
                      <div className="popover-panel__head">
                        <div className="d-flex align-items-center gap-2">
                          <span className="fw-semibold text-strong small">Notifications</span>
                          {unreadCount > 0 ? <span className="ws-count-pill">{unreadCount} new</span> : null}
                        </div>
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 text-decoration-none fw-medium"
                          onClick={() => markNotificationsRead(notifications.map((n) => getNotifId(n)))}
                        >
                          {allNotificationsRead ? 'All read' : 'Mark all read'}
                        </button>
                      </div>
                      <div className="ws-popover__list">
                        {notifications.map((notification, idx) => {
                          const Icon = notification.icon;
                          const notifId = getNotifId(notification);
                          const isUnread = !readNotificationIds.includes(notifId);
                          return (
                            <button
                              key={`${notifId}-${idx}`}
                              type="button"
                              className={cn('popover-item', isUnread && 'ws-notif-unread')}
                              onClick={() => {
                                setNotificationsOpen(false);
                                markNotificationsRead([notifId]);
                                setActiveNotification(notification);
                              }}
                            >
                              <span className={`sq sq--${notification.color} flex-shrink-0`}>
                                <Icon size={14} />
                              </span>
                              <span className="min-w-0 flex-grow-1">
                                <span className="d-flex align-items-center justify-content-between gap-2">
                                  <span className="fw-semibold text-strong text-truncate">{notification.title}</span>
                                  {isUnread ? <span className="ws-unread-dot" aria-hidden="true" /> : null}
                                </span>
                                <span className="d-block text-muted small">{notification.message}</span>
                                <span className="d-block text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                                  {notification.time}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="ws-popover__foot">
                        <span>Click any notification to inspect details</span>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="position-relative" ref={profileRef}>
                <button
                  type="button"
                  className={cn('ws-profile-trigger', profileOpen && 'is-open')}
                  aria-label="Account menu"
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    setProfileOpen((value) => !value);
                    setNotificationsOpen(false);
                  }}
                >
                  <span className="ws-profile-avatar-wrap">
                    <UserAvatar src={avatarUrl} name={displayName || 'Guest'} size={30} className="avatar--sm" />
                    <span className="ws-avatar-status" aria-hidden="true" />
                  </span>
                  <span className="ws-profile-meta d-none d-md-grid">
                    <span className="ws-profile-name text-truncate">{displayName || 'Guest'}</span>
                    <span className="ws-profile-role text-truncate">{roleLabel[workspaceRole]}</span>
                  </span>
                  <ChevronDown size={14} className={cn('ws-profile-chevron d-none d-md-inline-flex', profileOpen && 'is-rotated')} />
                </button>

                {profileOpen ? (
                  <div className="popover-panel ws-popover" style={{ minWidth: 264 }} role="menu">
                    <div className="popover-panel__head">
                      <div className="d-flex align-items-center gap-3 min-w-0">
                        <UserAvatar src={avatarUrl} name={displayName || 'Guest'} size={40} />
                        <div className="min-w-0">
                          <p className="mb-0 fw-semibold text-strong text-truncate">{displayName || 'Guest'}</p>
                          <p className="mb-1 small text-muted text-truncate">{email ?? roleLabel[accountRole]}</p>
                          <span className="ws-role-chip">{roleLabel[accountRole]} Account</span>
                        </div>
                      </div>
                    </div>
                    <Link
                      href={workspace.href}
                      className="popover-item"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                    >
                      <WorkspaceIcon size={16} /> {roleLabel[workspaceRole]} Overview
                    </Link>
                    <Link href="/" className="popover-item" role="menuitem" onClick={() => setProfileOpen(false)}>
                      <Home size={16} /> Home page
                    </Link>
                    <button type="button" onClick={requestSignOut} className="popover-item ws-popover-danger" role="menuitem">
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <main className="app-main">{children}</main>
      </div>

      <Dialog
        open={Boolean(activeNotification)}
        onOpenChange={(open) => {
          if (!open) setActiveNotification(null);
        }}
        title={activeNotification?.title ?? 'Notification'}
      >
        {activeNotification ? (
          <div className="d-grid gap-3">
            <p className="mb-0">{activeNotification.message}</p>
            <p className="small text-muted mb-0">Received: {activeNotification.time}</p>
            <div className="d-flex justify-content-end gap-2">
              <Button variant="ghost" onClick={() => setActiveNotification(null)}>
                Close
              </Button>
              {activeNotification.href ? (
                <Link
                  href={activeNotification.href}
                  className="btn btn-primary"
                  onClick={() => setActiveNotification(null)}
                >
                  Open page
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={signOutConfirmOpen}
        onOpenChange={(open) => {
          if (!signingOut) setSignOutConfirmOpen(open);
        }}
        title="Sign out"
      >
        <p className="text-muted mb-4">
          Are you sure you want to sign out of <strong>{displayName || 'your account'}</strong>?
        </p>
        <div className="d-flex justify-content-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={signingOut}
            onClick={() => setSignOutConfirmOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            disabled={signingOut}
            onClick={handleConfirmSignOut}
          >
            <LogOut size={15} />
            {signingOut ? 'Signing out…' : 'Yes, sign out'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
