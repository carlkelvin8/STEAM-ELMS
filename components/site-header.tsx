'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, LayoutDashboard, Menu, X } from 'lucide-react';
import { Brand } from '@/components/brand';
import { ThemeToggle } from '@/components/theme-toggle';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

function workspaceHrefForRole(role?: string) {
  if (role === 'administrator') return '/admin';
  if (role === 'instructor') return '/instructor';
  return '/dashboard';
}

const navLinks = [
  { href: '/#features', label: 'Features' },
  { href: '/#roles', label: 'Roles' },
  { href: '/#workflow', label: 'How it works' },
  { href: '/#faq', label: 'FAQ' }
];

// Dashboards and auth screens render their own chrome.
const hiddenOn = ['/dashboard', '/admin', '/instructor', '/login', '/register', '/reset-password'];

export function SiteHeader() {
  const pathname = usePathname() ?? '/';
  const { session } = useSupabaseAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isAuthenticated = Boolean(session?.user);
  const dashboardHref = workspaceHrefForRole(session?.user?.user_metadata?.role as string | undefined);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  if (hiddenOn.some((path) => pathname.startsWith(path))) {
    return null;
  }

  return (
    <header className={`site-header ${scrolled || menuOpen ? 'is-scrolled' : ''}`}>
      <div className="container site-header__inner">
        <Brand subtitle="Learning Platform" />

        <nav className="site-header__nav d-none d-lg-flex" aria-label="Main">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="site-header__link">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="d-flex align-items-center gap-2 ms-auto ms-lg-0">
          <ThemeToggle />
          {isAuthenticated ? (
            <Link href={dashboardHref} className="btn btn-primary d-none d-sm-inline-flex">
              <LayoutDashboard size={16} /> Go to Dashboard <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-link d-none d-sm-inline-flex">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary d-none d-sm-inline-flex">
                Get started <ArrowRight size={16} />
              </Link>
            </>
          )}
          <button
            type="button"
            className="btn-icon d-lg-none"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div className="site-header__mobile d-lg-none">
          <nav className="d-grid gap-1 mb-3" aria-label="Mobile">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className="nav-item-link" onClick={() => setMenuOpen(false)}>
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="d-grid gap-2">
            {isAuthenticated ? (
              <Link href={dashboardHref} className="btn btn-primary" onClick={() => setMenuOpen(false)}>
                <LayoutDashboard size={16} /> Go to Dashboard <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-outline-secondary" onClick={() => setMenuOpen(false)}>
                  Sign in
                </Link>
                <Link href="/register" className="btn btn-primary" onClick={() => setMenuOpen(false)}>
                  Get started <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
