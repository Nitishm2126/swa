'use client';

import { useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { ContentGuard } from './content-guard';

interface MaterialReaderButtonProps {
  materialId: string;
  title: string;
  watermarkText: string;
}

/**
 * Opens an entitled E-material stream inside a watermarked view-only modal.
 * Zero download button, toolbar hidden, no-store streaming enforced server-side.
 */
export function MaterialReaderButton({
  materialId,
  title,
  watermarkText,
}: MaterialReaderButtonProps) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-press inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--brand-blue)] px-3 text-xs font-bold text-white hover:bg-[var(--brand-blue-hover)] dark:text-[#080e18]"
      >
        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
        Open Reader
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="animate-modal-in flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-rule)] px-4 py-3">
          <h3 className="truncate font-display text-sm font-bold text-[var(--text-primary)] sm:text-base">
            {title}
          </h3>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close reader"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-hidden p-2">
          <ContentGuard watermarkText={watermarkText}>
            <iframe
              title={title}
              src={`/api/materials/${materialId}/view#toolbar=0&navpanes=0&scrollbar=1`}
              className="h-[74vh] w-full bg-white"
            />
          </ContentGuard>
        </div>
      </div>
    </div>
  );
}
