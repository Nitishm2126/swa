import { ACADEMY } from '@/lib/constants';

interface BrandSealProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

const SIZE_MAP = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-24 w-24',
} as const;

/**
 * Clean framing of the authentic Skill Wings Academy crest (`public/logo.png`).
 * Cropped cleanly to remove the clipped bottom tagline until a transparent SVG/PNG is supplied.
 */
export function BrandSeal({ size = 'md', showWordmark = true }: BrandSealProps) {
  return (
    <span className="inline-flex items-center gap-3">
      <span
        className={`${SIZE_MAP[size]} shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] bg-[#c9c9c9]`}
      >
        <img
          src="/logo.png"
          alt={`${ACADEMY.name} crest`}
          className="h-full w-full object-cover object-top scale-[1.08]"
          loading={size === 'lg' ? 'eager' : 'lazy'}
        />
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-tight">
          <span className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)]">
            {ACADEMY.name}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--brand-gold)]">
            Ambattur · Chennai
          </span>
        </span>
      )}
    </span>
  );
}
