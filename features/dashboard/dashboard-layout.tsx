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
  CalendarCheck,
  ClipboardCheck,
  FileText,
  Flag,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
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
import { CommandPalette, type CommandItem } from '@/features/dashboard/command-palette';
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
    { href: '/dashboard/ar-labs', label: 'AR Labs', description: 'Interactive 3D Augmented Reality STEAM labs', icon: Box, badge: 'AR' },
    { href: '/dashboard/certificates', label: 'Certificates', description: 'Earned course credentials', icon: Award },
    { href: '/dashboard/analytics', label: 'Analytics', description: 'Learning history and performance', icon: BarChart3 },
    { href: '/dashboard/profile', label: 'Profile', description: 'Account settings and bio', icon: UserCheck }
  ],
  instructor: [
    { href: '/instructor', label: 'Overview', description: 'Instructor performance metrics', icon: LayoutDashboard },
    { href: '/instructor/courses', label: 'Courses', description: 'Manage published content & modules', icon: BookOpen },
    { href: '/instructor/assessments', label: 'Assessments', description: 'Assessment builder and grading', icon: ClipboardCheck },
    { href: '/instructor/attendance', label: 'Attendance', description: 'Roll call and check-in codes', icon: CalendarCheck },
    { href: '/instructor/ar-labs', label: 'AR Labs', description: 'Preview and assign AR STEAM labs', icon: Box, badge: 'AR' },
    { href: '/instructor/reports', label: 'Reports', description: 'Student analytics and insights', icon: BarChart3 }
  ],
  administrator: [
    { href: '/admin', label: 'Overview', description: 'Platform health and adoption', icon: LayoutDashboard },
    { href: '/admin/users', label: 'Users', description: 'Manage accounts and roles', icon: Users },
    { href: '/admin/institutions', label: 'Institutions', description: 'Manage institutions and adoption', icon: Building2 },
    { href: '/admin/configuration', label: 'Configuration', description: 'System settings and platform controls', icon: Settings2 },
    { href: '/admin/moderation', label: 'Moderation', description: 'Review flagged content and workflows', icon: Flag },
    { href: '/admin/ar-labs', label: 'AR Labs', description: 'Manage platform AR experiences', icon: Box, badge: 'AR' },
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
    message: 'Your Saint Francis LMS workspace is synced with local SQLite.',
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
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    try {
      setNotificationsRead(localStorage.getItem('sf_notifications_read') === 'true');
      setSidebarCollapsed(localStorage.getItem('sf_sidebar_collapsed') === 'true');
    } catch {
      setNotificationsRead(false);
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
      fetch('/api/auth/profile').then((r) => (r.ok ? r.json() : null))
    ])
      .then(
        ([courses, assessments, profileData]: [
          Array<{ title: string; status: string }>,
          Array<{ title: string; published?: boolean; status?: string }>,
          { avatarUrl?: string | null } | null
        ]) => {
          if (!active) return;
          if (profileData?.avatarUrl !== undefined) {
            setAvatarUrl(profileData.avatarUrl ?? null);
          }
          const items: NotificationItem[] = [];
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
  }, [session?.user.id]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const sessionRole = session?.user?.user_metadata?.role as DashboardRole | undefined;
  // The page being viewed decides the workspace; the account role decides which other workspaces are listed.
  const workspaceRole = roleFromPath(pathname) ?? sessionRole ?? 'student';
  const accountRole = sessionRole ?? workspaceRole;
  const firstName = session?.user?.user_metadata?.first_name ?? 'Guest';
  const lastName = session?.user?.user_metadata?.last_name ?? '';
  const displayName = `${firstName} ${lastName}`.trim();
  const email = session?.user?.email;
  const initials = displayName
    .split(' ')
    .map((part: string) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sections = roleNavigation[workspaceRole];
  const activeHref = sections.find((item) => item.href === pathname)?.href ?? sections[0].href;
  const workspace = workspaces.find((item) => item.role === workspaceRole) ?? workspaces[0];
  const visibleWorkspaces = workspaces.filter((item) => accessibleWorkspaces[accountRole].includes(item.role) || item.role === workspaceRole);
  const WorkspaceIcon = workspace.icon;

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
              <p className="sidebar__section mt-0">Workspace</p>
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
              <div className="min-w-0">
                <div className="fw-semibold text-strong small text-truncate">{roleLabel[workspaceRole]} Portal</div>
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>Saint Francis Academy</div>
              </div>
            </div>
          )}

          <p className="sidebar__section">Navigation</p>
          <nav className="d-grid gap-1" aria-label="Sections">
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
                    <Icon size={16} />
                  </span>
                  <span className="flex-grow-1 text-truncate">{item.label}</span>
                  {item.badge ? <span className="sidebar__ar-badge">{item.badge}</span> : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="sidebar__footer">
          <div className="sidebar__user">
            <span className="sidebar__user-avatar overflow-hidden" aria-hidden="true">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="w-100 h-100 object-fit-cover" />
              ) : (
                initials
              )}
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

            <div className="ws-title">
              <span className={`sq sq--${workspace.color}`}>
                <WorkspaceIcon size={15} />
              </span>
              <span className="text-truncate">{roleLabel[workspaceRole]} workspace</span>
              <span className="tag d-none d-md-inline-flex">Saint Francis Academy</span>
            </div>

            <div className="d-flex align-items-center gap-2 ms-auto">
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
              <ThemeToggle />

              <div className="position-relative" ref={notificationsRef}>
                <button
                  type="button"
                  className="btn-icon"
                  aria-label={`Notifications (${notificationsRead ? 0 : notifications.length} new)`}
                  aria-expanded={notificationsOpen}
                  onClick={() => {
                    setNotificationsOpen((value) => !value);
                    setProfileOpen(false);
                  }}
                >
                  <Bell size={16} />
                  {!notificationsRead && notifications.length > 0 ? (
                    <span className="dot-badge">{notifications.length}</span>
                  ) : null}
                </button>

                {notificationsOpen ? (
                  <div className="popover-panel" style={{ width: 340 }} role="dialog" aria-label="Notifications">
                    <div className="popover-panel__head">
                      <span className="fw-semibold text-strong small">Notifications</span>
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-decoration-none"
                        onClick={() => {
                          setNotificationsRead(true);
                          try {
                            localStorage.setItem('sf_notifications_read', 'true');
                          } catch {}
                        }}
                      >
                        {notificationsRead ? 'All read' : 'Mark all read'}
                      </button>
                    </div>
                    {notifications.map((notification) => {
                      const Icon = notification.icon;
                      return (
                        <button
                          key={notification.title}
                          type="button"
                          className="popover-item w-100 text-start border-0 bg-transparent"
                          onClick={() => {
                            setNotificationsOpen(false);
                            setNotificationsRead(true);
                            try {
                              localStorage.setItem('sf_notifications_read', 'true');
                            } catch {}
                            setActiveNotification(notification);
                          }}
                        >
                          <span className={`sq sq--${notification.color}`}>
                            <Icon size={14} />
                          </span>
                          <span className="min-w-0">
                            <span className="d-block fw-semibold text-strong">{notification.title}</span>
                            <span className="d-block text-muted small">{notification.message}</span>
                            <span className="d-block text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                              {notification.time}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              <div className="position-relative" ref={profileRef}>
                <button
                  type="button"
                  className="btn-icon p-0 border-0 bg-transparent"
                  aria-label="Account menu"
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    setProfileOpen((value) => !value);
                    setNotificationsOpen(false);
                  }}
                >
                  <span className="avatar avatar--sm overflow-hidden">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="" className="w-100 h-100 object-fit-cover" />
                    ) : (
                      initials || 'G'
                    )}
                  </span>
                </button>

                {profileOpen ? (
                  <div className="popover-panel" style={{ minWidth: 240 }} role="menu">
                    <div className="popover-panel__head">
                      <div className="d-flex align-items-center gap-3 min-w-0">
                        <span className="avatar overflow-hidden">
                          {avatarUrl ? (
                            <img src={avatarUrl} alt="" className="w-100 h-100 object-fit-cover" />
                          ) : (
                            initials || 'G'
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="mb-0 fw-semibold text-strong text-truncate">{displayName || 'Guest'}</p>
                          <p className="mb-0 small text-muted text-truncate">{email ?? roleLabel[accountRole]}</p>
                        </div>
                      </div>
                    </div>
                    <Link href="/" className="popover-item" role="menuitem">
                      <Home size={16} /> Home page
                    </Link>
                    <button type="button" onClick={requestSignOut} className="popover-item" role="menuitem">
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
