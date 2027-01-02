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
  const titleColor = tone === 'inverse' ? 'text-white' : 'text-[var(--swa-navy)] dark:text-white';
  const subColor = tone === 'inverse' ? 'text-[var(--swa-saffron)]' : 'text-[var(--text-muted)]';

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`${SIZE_MAP[size]} relative shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] bg-white`}
      >
        <img
          src="/logo.png"
          alt={`${ACADEMY.name} crest`}
          width={44}
          height={44}
          decoding="sync"
          loading="eager"
          className="h-full w-full scale-[1.06] object-cover object-top"
        />
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-tight">
          <span
            className={`font-display text-[15px] font-bold tracking-tight whitespace-nowrap ${titleColor}`}
          >
            {ACADEMY.name}
          </span>
          <span
            className={`text-[10px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap ${subColor}`}
          >
            Ambattur &middot; Chennai
          </span>
        </span>
      )}
    </span>
  );
}
