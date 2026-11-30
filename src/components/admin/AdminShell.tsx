'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  ExternalLink,
  Flag,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Mountain,
  ScrollText,
  Siren,
  X,
} from 'lucide-react';
import { signOutAdminAction } from '@/app/admin/(dashboard)/actions';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';
import type { AdminProfile } from '@/lib/admin/types';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/admin/mountains', label: 'Info Gunung', icon: Mountain, exact: false },
  { href: '/admin/reports', label: 'Reports', icon: Flag, exact: false },
  { href: '/admin/verifications', label: 'Verifications', icon: GraduationCap, exact: false },
  { href: '/admin/sos', label: 'SOS Audit Log', icon: Siren, exact: false },
  { href: '/admin/audit', label: 'Activity Log', icon: ScrollText, exact: false },
] as const;

export function AdminShell({
  profile,
  children,
}: {
  profile: AdminProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (pendingHref === null) return;
    const timer = window.setTimeout(() => setPendingHref(null), 8000);
    return () => window.clearTimeout(timer);
  }, [pendingHref]);

  const activePath = pendingHref ?? pathname;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const displayName = profile.full_name?.trim() || (profile.username ? `@${profile.username}` : 'Admin Hiqeo');

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5">
          <HiqeoBrandMark />
          <span className="px-2 py-0.5 rounded bg-alpineTeal/15 border border-alpineTeal/30 text-[10px] font-mono uppercase tracking-[0.14em] text-alpineTeal">
            OPS
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup navigasi admin"
          className="lg:hidden min-w-[44px] min-h-[44px] -mr-2 rounded-lg flex items-center justify-center text-slateMuted hover:text-frost hover:bg-white/5"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Navigasi Panel Admin" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = item.exact
            ? activePath === item.href
            : activePath === item.href || activePath.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                setMobileOpen(false);
                if (pathname !== item.href) {
                  setPendingHref(item.href);
                }
              }}
              className={cn(
                'min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors',
                isActive
                  ? 'bg-alpineTeal/15 text-alpineTeal border border-alpineTeal/30'
                  : 'text-slateMuted hover:text-frost hover:bg-white/5 border border-transparent'
              )}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3 shrink-0">
        <div className="rounded-xl bg-obsidian/70 border border-white/10 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-frost truncate">{displayName}</span>
            <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-mono uppercase text-alpineTeal shrink-0">
              {profile.role}
            </span>
          </div>
          {profile.username && (
            <div className="mt-1 text-[11px] font-mono text-slateMuted truncate">
              @{profile.username}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="flex-1 min-h-[44px] px-3 rounded-xl border border-white/10 text-xs font-semibold text-slateMuted hover:text-frost hover:bg-white/5 inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Situs Web</span>
          </Link>
          <form action={signOutAdminAction} className="flex-1">
            <button
              type="submit"
              className="w-full min-h-[44px] px-3 rounded-xl border border-white/10 text-xs font-semibold text-slateMuted hover:text-sosCrimson hover:border-sosCrimson/30 hover:bg-sosCrimson/5 inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-obsidian text-frost flex">
      {pendingHref !== null && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-alpineTeal/20 pointer-events-none overflow-hidden"
        >
          <div className="h-full w-2/3 bg-alpineTeal animate-pulse" />
        </div>
      )}
      <aside className="hidden lg:block w-64 shrink-0 bg-surface border-r border-white/10 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi admin"
        >
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-surface border-r border-white/10 h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden h-16 px-4 bg-surface border-b border-white/10 flex items-center justify-between sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka navigasi admin"
            className="min-w-[44px] min-h-[44px] -ml-2 rounded-xl flex items-center justify-center text-frost hover:bg-white/5"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <HiqeoBrandMark />
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-alpineTeal">
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{profile.role.toUpperCase()}</span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
