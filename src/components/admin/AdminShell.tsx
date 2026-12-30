'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  ChartColumn,
  Database,
  ExternalLink,
  Flag,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Mountain,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import { signOutAdminAction } from '@/app/admin/(dashboard)/actions';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';
import type { AdminProfile } from '@/lib/admin/types';
import { cn } from '@/lib/utils';

interface NavItemDef {
  href: string;
  label: string;
  icon: React.ComponentType<{
    className?: string;
    strokeWidth?: number;
    'aria-hidden'?: React.AriaAttributes['aria-hidden'];
  }>;
  exact: boolean;
  adminOnly?: boolean;
}

const NAV_GROUPS: ReadonlyArray<{ label: string; items: readonly NavItemDef[] }> = [
  {
    label: 'Operasional',
    items: [
      { href: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
      { href: '/admin/statistics', label: 'Statistik', icon: ChartColumn, exact: false, adminOnly: true },
      { href: '/admin/mountains', label: 'Info Gunung', icon: Mountain, exact: false },
      { href: '/admin/reports', label: 'Reports', icon: Flag, exact: false },
      { href: '/admin/verifications', label: 'Verifications', icon: GraduationCap, exact: false },
    ],
  },
  {
    label: 'Keamanan & Data',
    items: [
      { href: '/admin/sos', label: 'SOS Audit Log', icon: Siren, exact: false },
      { href: '/admin/monitoring', label: 'Monitoring & Log', icon: ShieldAlert, exact: false },
      { href: '/admin/database', label: 'Database Explorer', icon: Database, exact: false, adminOnly: true },
      { href: '/admin/audit', label: 'Activity Log', icon: ScrollText, exact: false },
    ],
  },
];

export function AdminShell({
  profile,
  children,
}: {
  profile: AdminProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement | null>(null);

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
      if (e.key === 'Escape') {
        setMobileOpen(false);
        mobileMenuTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const closeMobile = () => {
    setMobileOpen(false);
    window.requestAnimationFrame(() => mobileMenuTriggerRef.current?.focus());
  };

  const displayName =
    profile.full_name?.trim() || (profile.username ? `@${profile.username}` : 'Admin Hiqeo');

  const renderSidebarContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full">
      <div
        className={cn(
          'h-16 flex items-center border-b border-white/10 shrink-0',
          isCompact ? 'px-2 justify-center' : 'px-5 justify-between',
        )}
      >
        {!isCompact && (
          <div className="flex items-center gap-2.5 min-w-0">
            <HiqeoBrandMark />
            <span className="px-2 py-0.5 rounded bg-secondary border border-white/15 text-[10px] font-mono uppercase tracking-[0.12em] text-frost shrink-0">
              OPS
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Perluas bilah navigasi' : 'Ringkas bilah navigasi'}
          title={collapsed ? 'Perluas navigasi' : 'Ringkas navigasi'}
          className="hidden lg:inline-flex min-w-[44px] min-h-[44px] rounded-lg items-center justify-center text-slateMuted hover:text-frost hover:bg-white/5 transition-colors"
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={closeMobile}
          aria-label="Tutup navigasi admin"
          className="lg:hidden min-w-[44px] min-h-[44px] -mr-2 rounded-lg flex items-center justify-center text-slateMuted hover:text-frost hover:bg-white/5"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav
        aria-label="Navigasi Panel Admin"
        className="flex-1 px-2.5 py-4 space-y-5 overflow-y-auto"
      >
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.adminOnly || profile.role === 'admin',
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label} className="space-y-1">
              {!isCompact ? (
                <div className="px-3 pb-1 text-[11px] font-mono uppercase tracking-[0.08em] text-slateMuted">
                  {group.label}
                </div>
              ) : (
                <div className="h-px mx-2 mb-2 bg-white/10" aria-hidden="true" />
              )}
              {visibleItems.map((item) => {
                const isActive = item.exact
                  ? activePath === item.href
                  : activePath === item.href || activePath.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={isCompact ? item.label : undefined}
                    title={isCompact ? item.label : undefined}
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
                      'relative min-h-[44px] rounded-xl flex items-center text-sm transition-colors border',
                      isCompact ? 'justify-center px-2' : 'gap-3 px-3.5',
                      isActive
                        ? 'bg-alabaster/15 text-alabaster border-alabaster/35 font-bold'
                        : 'text-slateMuted hover:text-frost hover:bg-white/5 active:bg-white/10 border-transparent font-medium',
                    )}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-alabaster"
                      />
                    )}
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={isActive ? 2.1 : 1.75} aria-hidden="true" />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2.5 shrink-0">
        {!isCompact && (
          <div className="rounded-xl bg-obsidian/70 border border-white/10 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-frost truncate">{displayName}</span>
              <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-mono uppercase text-slateMuted shrink-0">
                {profile.role}
              </span>
            </div>
            {profile.username && (
              <div className="mt-1 text-[11px] font-mono text-slateMuted truncate">
                @{profile.username}
              </div>
            )}
          </div>
        )}

        <div className={cn('flex gap-2', isCompact ? 'flex-col items-center' : 'items-center')}>
          <Link
            href="/"
            aria-label={isCompact ? 'Buka Situs Web' : undefined}
            title={isCompact ? 'Situs Web' : undefined}
            className={cn(
              'min-h-[44px] rounded-xl border border-white/10 text-xs font-semibold text-slateMuted hover:text-frost hover:bg-white/5 inline-flex items-center justify-center gap-1.5 transition-colors',
              isCompact ? 'w-11' : 'flex-1 px-3',
            )}
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!isCompact && <span>Situs Web</span>}
          </Link>
          <form action={signOutAdminAction} className={isCompact ? 'w-11' : 'flex-1'}>
            <button
              type="submit"
              aria-label={isCompact ? 'Keluar dari panel admin' : undefined}
              title={isCompact ? 'Keluar' : undefined}
              className={cn(
                'w-full min-h-[44px] rounded-xl border border-white/10 text-xs font-semibold text-slateMuted hover:text-warningText hover:border-warning/30 hover:bg-warning/5 inline-flex items-center justify-center gap-1.5 transition-colors',
                isCompact ? 'px-0' : 'px-3',
              )}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {!isCompact && <span>Keluar</span>}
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
          className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-alabaster/20 pointer-events-none overflow-hidden"
        >
          <div className="h-full w-2/3 bg-alabaster" />
        </div>
      )}

      <aside
        className={cn(
          'hidden lg:block shrink-0 bg-surface border-r border-white/10 sticky top-0 h-screen transition-[width] duration-150',
          collapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        {renderSidebarContent(collapsed)}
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
            onClick={closeMobile}
          />
          <aside className="relative w-72 max-w-[85vw] bg-surface border-r border-white/10 h-full z-10">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden h-16 px-4 bg-surface border-b border-white/10 flex items-center justify-between sticky top-0 z-30">
          <button
            ref={mobileMenuTriggerRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            aria-label="Buka menu navigasi admin"
            className="min-h-[44px] px-2.5 -ml-2 rounded-xl inline-flex items-center gap-2 text-sm font-semibold text-frost hover:bg-white/5"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
            <span>Menu</span>
          </button>
          <HiqeoBrandMark />
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-alabaster">
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{profile.role.toUpperCase()}</span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
