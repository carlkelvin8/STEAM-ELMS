'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ElementType } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  ClipboardCheck,
  FileText,
  Flag,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PlayCircle,
  Presentation,
  Settings2,
  Sparkles,
  Users,
  X
} from 'lucide-react';
import { Brand } from '@/components/brand';
import { ThemeToggle } from '@/components/theme-toggle';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { signOut } from '@/services/authService';
import { cn } from '@/utils/cn';

type DashboardRole = 'student' | 'instructor' | 'administrator';

type NavItem = {
  href: string;
  label: string;
  description: string;
  icon: ElementType;
};

// Sections of each workspace, shown as tabs under the workspace title.
const roleNavigation: Record<DashboardRole, NavItem[]> = {
  student: [
    { href: '/dashboard#overview', label: 'Overview', description: 'Learning progress and insights', icon: LayoutDashboard },
    { href: '/dashboard#student-portal', label: 'Enrollments', description: 'Current courses and progress', icon: BookOpen },
    { href: '/dashboard#lessons', label: 'Lessons', description: 'Next lessons to continue', icon: PlayCircle },
    { href: '/dashboard#assessments', label: 'Assessments', description: 'Open assessments and due dates', icon: ClipboardCheck },
    { href: '/dashboard#certificates', label: 'Certificates', description: 'Earned course credentials', icon: Award },
    { href: '/dashboard#analytics', label: 'Analytics', description: 'Learning history and performance', icon: BarChart3 }
  ],
  instructor: [
    { href: '/instructor#overview', label: 'Overview', description: 'Instructor performance metrics', icon: LayoutDashboard },
    { href: '/instructor#instructor-portal', label: 'Courses', description: 'Manage published content', icon: BookOpen },
    { href: '/instructor#assessment-builder', label: 'Assessments', description: 'Review assessments and grading', icon: ClipboardCheck },
    { href: '/instructor#courses', label: 'Reports', description: 'Student analytics and insights', icon: BarChart3 }
  ],
  administrator: [
    { href: '/admin#overview', label: 'Overview', description: 'Platform health and adoption', icon: LayoutDashboard },
    { href: '/admin#admin-portal', label: 'Users', description: 'Manage accounts and roles', icon: Users },
    { href: '/admin#institutions', label: 'Institutions', description: 'Manage institutions and adoption', icon: Building2 },
    { href: '/admin#configuration', label: 'Config', description: 'System settings and platform controls', icon: Settings2 },
    { href: '/admin#moderation', label: 'Moderation', description: 'Review flagged content and workflows', icon: Flag },
    { href: '/admin#analytics', label: 'Analytics', description: 'Platform performance metrics', icon: BarChart3 },
    { href: '/admin#reports', label: 'Reports', description: 'Scheduled and generated reporting', icon: FileText }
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

const notifications = [
  {
    title: 'New assignment available',
    message: 'A new assessment has been published for your active course.',
    time: '2h ago',
    icon: ClipboardCheck,
    color: 'indigo'
  },
  {
    title: 'Profile updated',
    message: 'Your account settings were saved successfully.',
    time: '1d ago',
    icon: Sparkles,
    color: 'teal'
  },
  {
    title: 'System maintenance completed',
    message: 'All services are running normally after the latest update.',
    time: '3d ago',
    icon: Settings2,
    color: 'blue'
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
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [hash, setHash] = useState('');

  const profileRef = useDismiss(profileOpen, () => setProfileOpen(false));
  const notificationsRef = useDismiss(notificationsOpen, () => setNotificationsOpen(false));

  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [pathname]);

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
  const current = `${pathname}${hash}`;
  const activeHref = sections.find((item) => item.href === current)?.href ?? sections[0].href;
  const workspace = workspaces.find((item) => item.role === workspaceRole) ?? workspaces[0];
  const visibleWorkspaces = workspaces.filter((item) => accessibleWorkspaces[accountRole].includes(item.role) || item.role === workspaceRole);
  const WorkspaceIcon = workspace.icon;

  async function handleSignOut() {
    await signOut();
    router.push('/login');
  }

  return (
    <div className="app-shell">
      <aside className={cn('sidebar', sidebarOpen && 'is-open')} aria-label="Sidebar">
        <div className="sidebar__head">
          <Brand href="/" subtitle="Learning Platform" />
          <button type="button" className="btn-icon d-lg-none" aria-label="Close menu" onClick={() => setSidebarOpen(false)}>
            <X size={16} />
          </button>
        </div>

        <p className="sidebar__section">Workspaces</p>
        <nav className="d-grid gap-1" aria-label="Workspaces">
          {visibleWorkspaces.map((item) => {
            const Icon = item.icon;
            const active = item.role === workspaceRole;
            return (
              <Link
                key={item.role}
                href={item.href}
                className={cn('nav-item-link', active && 'is-active')}
                aria-current={active ? 'page' : undefined}
              >
                <span className={`sq sq--xs sq--${item.color}`}>
                  <Icon size={12} />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="sidebar__section">In this workspace</p>
        <nav className="d-grid gap-1" aria-label="Sections">
          {sections.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                title={item.description}
                className="nav-item-link"
                onClick={() => {
                  setHash(item.href.slice(item.href.indexOf('#')));
                  setSidebarOpen(false);
                }}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="sidebar__section">General</p>
        <nav className="d-grid gap-1" aria-label="General">
          <Link href="/" className="nav-item-link">
            <Home size={16} />
            Home page
          </Link>
          <button type="button" className="nav-item-link border-0 bg-transparent w-100 text-start" onClick={handleSignOut}>
            <LogOut size={16} />
            Sign out
          </button>
        </nav>

        <div className="sidebar__promo mt-auto">
          <span className="sq sq--md sq--pink mb-2">
            <Sparkles size={16} />
          </span>
          <p className="fw-semibold text-strong mb-1 small">Keep your streak going</p>
          <p className="text-muted mb-0" style={{ fontSize: '0.78rem' }}>
            Learners who study a little every day finish courses faster.
          </p>
        </div>
      </aside>
      {sidebarOpen ? <div className="sidebar-backdrop d-lg-none" onClick={() => setSidebarOpen(false)} /> : null}

      <div className="min-w-0">
        <header className="ws-header">
          <div className="ws-header__row">
            <button type="button" className="btn-icon d-lg-none" aria-label="Open menu" onClick={() => setSidebarOpen(true)}>
              <Menu size={16} />
            </button>

            <div className="ws-title">
              <span className={`sq sq--${workspace.color}`}>
                <WorkspaceIcon size={15} />
              </span>
              <span className="text-truncate">{roleLabel[workspaceRole]} workspace</span>
              <span className="tag d-none d-md-inline-flex">Saint Francis Academy</span>
            </div>

            <div className="d-flex align-items-center gap-2 ms-auto">
              <ThemeToggle />

              <div className="position-relative" ref={notificationsRef}>
                <button
                  type="button"
                  className="btn-icon"
                  aria-label={`Notifications (${notifications.length} new)`}
                  aria-expanded={notificationsOpen}
                  onClick={() => {
                    setNotificationsOpen((value) => !value);
                    setProfileOpen(false);
                  }}
                >
                  <Bell size={16} />
                  <span className="dot-badge">{notifications.length}</span>
                </button>

                {notificationsOpen ? (
                  <div className="popover-panel" style={{ width: 340 }} role="dialog" aria-label="Notifications">
                    <div className="popover-panel__head">
                      <span className="fw-semibold text-strong small">Notifications</span>
                      <span className="tag">{notifications.length} new</span>
                    </div>
                    {notifications.map((notification) => {
                      const Icon = notification.icon;
                      return (
                        <div key={notification.title} className="popover-item">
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
                        </div>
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
                  <span className="avatar avatar--sm">{initials || 'G'}</span>
                </button>

                {profileOpen ? (
                  <div className="popover-panel" style={{ minWidth: 240 }} role="menu">
                    <div className="popover-panel__head">
                      <div className="d-flex align-items-center gap-3 min-w-0">
                        <span className="avatar">{initials || 'G'}</span>
                        <div className="min-w-0">
                          <p className="mb-0 fw-semibold text-strong text-truncate">{displayName || 'Guest'}</p>
                          <p className="mb-0 small text-muted text-truncate">{email ?? roleLabel[accountRole]}</p>
                        </div>
                      </div>
                    </div>
                    <Link href="/" className="popover-item" role="menuitem">
                      <Home size={16} /> Home page
                    </Link>
                    <button type="button" onClick={handleSignOut} className="popover-item" role="menuitem">
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <nav className="ws-tabs" aria-label="Workspace sections">
            {sections.map((item) => {
              const active = item.href === activeHref;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn('ws-tab', active && 'is-active')}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setHash(item.href.slice(item.href.indexOf('#')))}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="app-main">{children}</main>
      </div>
    </div>
  );
}
