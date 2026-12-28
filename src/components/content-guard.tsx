'use client';

import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';

interface ContentGuardProps {
  watermarkText: string;
  children: ReactNode;
}

/**
 * View-only content protection wrapper for E-materials and online quizzes (PRD v2.2 #9).
 * Deters copying, printing, context-menu saving, and casual screenshots via tiled
 * forensic watermarking + blur overlay on tab/window blur.
 *
 * NOTE: Web browsers cannot guarantee blocking OS-level screenshots or a second camera.
 */
export function ContentGuard({ watermarkText, children }: ContentGuardProps) {
  const [obscured, setObscured] = useState(false);

  useEffect(() => {
    function handleVisibility() {
      setObscured(document.hidden);
    }
    function handleBlur() {
      setObscured(true);
    }
    function handleFocus() {
      setObscured(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      const mod = event.ctrlKey || event.metaKey;
      if (event.key === 'PrintScreen') {
        setObscured(true);
        setTimeout(() => setObscured(false), 1800);
        return;
      }
      if (mod && (key === 'p' || key === 's' || key === 'c')) {
        event.preventDefault();
      }
    }

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const tiles = Array.from({ length: 12 }, (_, idx) => idx);

  return (
    <div
      className="protected-surface relative overflow-hidden rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
    >
      <div className={`transition-[filter] duration-150 ${obscured ? 'blur-lg select-none' : ''}`}>
        {children}
      </div>

      {/* Diagonal forensic watermark overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid grid-cols-2 gap-12 overflow-hidden p-8 opacity-[0.09] sm:grid-cols-3"
      >
        {tiles.map((id) => (
          <div
            key={id}
            className="flex -rotate-24 items-center justify-center whitespace-nowrap font-mono-num text-[11px] font-medium tracking-wide text-[var(--text-primary)]"
          >
            {watermarkText}
          </div>
        ))}
      </div>

      {obscured && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-canvas)]/85 p-6 text-center">
          <div className="max-w-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5">
            <ShieldAlert className="mx-auto h-6 w-6 text-[var(--brand-gold)]" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
              Protected Content Paused
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Return focus to this window to continue viewing. Downloading and printing are
              disabled.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
