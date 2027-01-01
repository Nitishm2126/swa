'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';

interface RevealProps {
  variant?: 'fade-up' | 'fade-in' | 'image';
  delayMs?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Progressive-enhancement scroll reveal using IntersectionObserver.
 * Content remains visible without JS or under prefers-reduced-motion.
 */
export function Reveal({
  variant = 'fade-up',
  delayMs = 0,
  className = '',
  children,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      el.setAttribute('data-reveal-state', 'visible');
      return;
    }

    // Do not hide elements already visible on initial load
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.setAttribute('data-reveal-state', 'visible');
      return;
    }

    el.setAttribute('data-reveal-state', 'hidden');

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.setAttribute('data-reveal-state', 'visible');
            observer.unobserve(el);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const variantClass =
    variant === 'image' ? 'swa-reveal-image' : variant === 'fade-up' ? 'swa-reveal-fade-up' : '';

  return (
    <div
      ref={ref}
      className={`swa-reveal ${variantClass} ${className}`}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}
