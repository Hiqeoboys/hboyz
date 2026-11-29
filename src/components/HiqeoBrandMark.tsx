import Link from 'next/link';
import { cn } from '@/lib/utils';

interface HiqeoBrandMarkProps {
  size?: 'sm' | 'md';
  showWordmark?: boolean;
  className?: string;
}

export function HiqeoBrandMark({
  size = 'sm',
  showWordmark = true,
  className,
}: HiqeoBrandMarkProps) {
  const iconSize = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';
  const textSize = size === 'sm' ? 'text-[13px]' : 'text-[15px]';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        className={cn(iconSize, 'text-frost shrink-0')}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M3 18L8.5 7L13 13.5L16.5 10L21 18"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16.5" cy="6" r="1.75" stroke="currentColor" strokeWidth="1.75" />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            'font-sans font-extrabold tracking-[0.14em] text-frost leading-none uppercase',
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
