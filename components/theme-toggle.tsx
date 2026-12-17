'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type Theme = 'light' | 'dark';

export function ThemeToggle({ className = 'btn-icon' }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    const readTheme = (): Theme =>
      document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light';
    setTheme(readTheme());

    const onThemeChange = (event: Event) => {
      const detail = (event as CustomEvent<Theme>).detail;
      setTheme(detail === 'dark' || detail === 'light' ? detail : readTheme());
    };
    window.addEventListener('sf-theme-change', onThemeChange);
    return () => window.removeEventListener('sf-theme-change', onThemeChange);
  }, []);

  function toggle() {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-bs-theme', next);
    try {
      localStorage.setItem('sf-theme', next);
    } catch {
      // Storage can be unavailable (private mode); the theme still applies for this page view.
    }
    setTheme(next);
    window.dispatchEvent(new CustomEvent<Theme>('sf-theme-change', { detail: next }));
  }

  const label = theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme';

  return (
    <button type="button" className={className} onClick={toggle} aria-label={label} title={label}>
      {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}
