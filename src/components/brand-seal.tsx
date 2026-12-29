import { ACADEMY } from '@/lib/constants';

interface BrandSealProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  tone?: 'default' | 'inverse';
}

const SIZE_MAP = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-20 w-20',
} as const;

export function BrandSeal({ size = 'md', showWordmark = true, tone = 'default' }: BrandSealProps) {
  const titleColor = tone === 'inverse' ? 'text-white' : 'text-[var(--text-primary)]';
  const subColor = tone === 'inverse' ? 'text-[#f3cf7a]' : 'text-[var(--brand-gold)]';

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`${SIZE_MAP[size]} shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] bg-[#c9c9c9] ring-2 ring-[var(--brand-gold)]/20`}
      >
        <img
          src="/logo.png"
          alt={`${ACADEMY.name} crest`}
          className="h-full w-full scale-[1.08] object-cover object-top"
          loading={size === 'lg' ? 'eager' : 'lazy'}
        />
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-tight">
          <span className={`font-display text-[15px] font-extrabold tracking-tight ${titleColor}`}>
            {ACADEMY.name}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-[0.12em] ${subColor}`}>
            Ambattur &middot; Chennai
          </span>
        </span>
      )}
    </span>
  );
}
