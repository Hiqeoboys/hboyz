import Link from 'next/link';
import { cn } from '@/lib/utils';

interface HiqeoBrandMarkProps {
  size?: 'sm' | 'md';
  showWordmark?: boolean;
  variant?: 'dark' | 'light';
  className?: string;
}

export function HiqeoBrandMark({
  size = 'sm',
  showWordmark = true,
  variant = 'dark',
  className,
}: HiqeoBrandMarkProps) {
  const iconSize = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';
  const iconPx = size === 'sm' ? 20 : 24;
  const textSize = size === 'sm' ? 'text-[13px]' : 'text-[15px]';
  const logoSrc =
    variant === 'light'
      ? '/brand/logo_dark_transparent.png'
      : '/brand/logo_light_transparent.png';
  const textColor = variant === 'light' ? 'text-obsidian' : 'text-frost';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <img
        src={logoSrc}
        alt=""
        aria-hidden="true"
        width={iconPx}
        height={iconPx}
        className={cn(iconSize, 'aspect-square object-contain shrink-0')}
      />
      {showWordmark && (
        <span
          className={cn(
            'font-sans font-extrabold tracking-[0.14em] leading-none uppercase',
            textColor,
            textSize
          )}
        >
          HIQEO
        </span>
      )}
    </span>
  );
}

export function HiqeoLogoLink({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Hiqeo Beranda"
      className={cn('inline-flex items-center rounded-full py-1 px-0.5', className)}
    >
      <HiqeoBrandMark />
    </Link>
  );
}
