'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Grid2x2, User as UserIcon, X } from 'lucide-react';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { useHiqeoAuth } from '@/components/AuthProvider';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { index: '01', label: 'Beranda', href: '/' },
  { index: '02', label: 'Fitur Utama', href: '/fitur' },
  { index: '03', label: 'Eksplorasi & Peta Offline', href: '/eksplorasi' },
  { index: '04', label: 'Langganan (Hiqeo Plus)', href: '/langganan' },
] as const;

export function HiqeoHeader() {
  const pathname = usePathname();
  const { user, profile, openAuthModal } = useHiqeoAuth();
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const hoverTimerRef = useRef<number | null>(null);

  const clearHoverTimer = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const handleMouseEnter = () => {
    clearHoverTimer();
    setOpen(true);
  };

  const handleMouseLeave = () => {
    clearHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 160);
  };

  const accountLabel =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email ||
    'Akun Hiqeo';

  const tooltipText = user ? accountLabel : 'Masuk';

  const initialLetter =
    (profile?.full_name?.trim().charAt(0).toUpperCase() ||
      user?.email?.trim().charAt(0).toUpperCase() ||
      (user?.user_metadata?.full_name as string | undefined)?.trim().charAt(0).toUpperCase()) ??
    'H';

  return (
    <header className="fixed top-4 md:top-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100vw-24px)] max-w-[560px]">
      <div
        ref={containerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="liquid-glass-pill w-full rounded-[24px] px-4 md:px-5"
      >
        {/* Top bar row */}
        <div className="flex items-center justify-between gap-2 w-full h-[48px] shrink-0">
          <TransitionLink
            href="/"
            aria-label="Hiqeo Beranda"
            className="inline-flex items-center rounded-full py-1 pr-2 min-h-[44px]"
          >
            <HiqeoBrandMark />
          </TransitionLink>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <TransitionLink
              href="/#unduh"
              className="min-h-[44px] px-3.5 sm:px-4 rounded-full bg-emeraldBrand hover:bg-[#0EA572] text-obsidian font-bold text-xs inline-flex items-center justify-center transition-colors shrink-0"
            >
              <span className="sm:hidden">Unduh</span>
              <span className="hidden sm:inline">Unduh Aplikasi</span>
            </TransitionLink>
            <button
              type="button"
              aria-label={open ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={open}
              aria-controls="hiqeo-nav-dropdown"
              onClick={() => setOpen((prev) => !prev)}
              className="w-11 h-11 rounded-full flex items-center justify-center text-frost/85 hover:text-frost hover:bg-white/10 transition-colors"
            >
              {open ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Grid2x2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label={user ? `Akun: ${accountLabel}` : 'Masuk dengan Google atau Apple'}
                title={tooltipText}
                onClick={() => openAuthModal()}
                className="peer w-11 h-11 rounded-full flex items-center justify-center text-frost/85 hover:text-frost hover:bg-white/10 transition-colors"
              >
                {user ? (
                  <span className="w-7 h-7 rounded-full bg-[#111927] border-[1.5px] border-alpineTeal text-alpineTeal text-[11px] font-bold flex items-center justify-center">
                    {initialLetter}
                  </span>
                ) : (
                  <UserIcon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <span
                aria-hidden="true"
                className="pointer-events-none opacity-0 peer-hover:opacity-100 peer-focus-visible:opacity-100 transition-opacity duration-150 motion-reduce:transition-none absolute right-0 top-full mt-2 z-50 max-w-[160px] truncate whitespace-nowrap rounded-lg bg-[#0B0F19] border border-white/15 px-2.5 py-1 font-mono text-[11px] text-frost shadow-lg"
              >
                {tooltipText}
              </span>
            </div>
          </div>
        </div>

        {/* Merged Liquid Glass Dropdown Panel */}
        <div
          id="hiqeo-nav-dropdown"
          aria-hidden={!open}
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
            open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
          )}
        >
          <div className="overflow-hidden">
            <div className="pt-1 pb-4 w-full">
              <div className="w-full border-t border-white/10 my-3" />

              <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <TransitionLink
                      key={item.href}
                      href={item.href}
                      tabIndex={open ? 0 : -1}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors',
                        isActive ? 'bg-white/[0.07]' : 'hover:bg-white/[0.05]'
                      )}
                    >
                      <span className="flex items-center gap-4">
                        <span className="font-mono text-xs text-slateMuted">{item.index}</span>
                        <span className="font-sans font-bold text-base md:text-[17px] text-frost">
                          {item.label}
                        </span>
                      </span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full bg-alpineTeal shrink-0"
                        />
                      )}
                    </TransitionLink>
                  );
                })}
              </nav>

              <div className="w-full border-t border-white/10 my-3.5" />

              <TransitionLink
                href="/#unduh"
                tabIndex={open ? 0 : -1}
                onClick={() => setOpen(false)}
                className="w-full min-h-[44px] rounded-full bg-alabaster hover:bg-white text-ctaInk text-[13px] font-bold px-5 flex items-center justify-center transition-colors"
              >
                Unduh Aplikasi
              </TransitionLink>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
