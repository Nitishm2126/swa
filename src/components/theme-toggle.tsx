'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    document.documentElement.style.colorScheme = next ? 'dark' : 'light';
    try {
      localStorage.setItem('swa-theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={mounted && dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={mounted && dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="portal-btn h-9 w-9 p-0 border border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
    >
      {mounted && dark ? (
        <Sun className="h-4 w-4 text-[var(--status-warn)]" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
