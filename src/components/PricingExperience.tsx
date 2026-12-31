'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ExternalLink, LogOut, RefreshCw, X } from 'lucide-react';
import { useHiqeoAuth } from '@/components/AuthProvider';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { HIQEO_PLANS, type HiqeoPlanDefinition } from '@/data/hiqeo-content';
import { formatIndonesianDate, isLifetimePlanId } from '@/lib/api/types';
import { cn } from '@/lib/utils';

interface ManageSubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  accountLabel: string;
  planName: string;
  expiryText: string;
  onRefresh: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

function ManageSubscriptionModal({
  open,
  onClose,
  accountLabel,
  planName,
  expiryText,
  onRefresh,
  onSignOut,
}: ManageSubscriptionModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-sub-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[460px] rounded-[24px] bg-surface border border-white/15 p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slateMuted">
              KELOLA LANGGANAN
            </span>
            <h2
              id="manage-sub-title"
              className="mt-1 font-sans font-extrabold text-[22px] tracking-tight text-frost"
            >
              {planName}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog kelola langganan"
            className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-slateMuted hover:text-frost hover:border-white/30 transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl bg-obsidian/80 border border-white/10 p-4 space-y-2">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-slateMuted">Akun tersinkron</span>
            <span className="font-mono text-frost truncate max-w-[240px]">{accountLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-slateMuted">Masa berlaku</span>
            <span className="font-mono text-emeraldCheck">{expiryText}</span>
          </div>
        </div>

        <p className="mt-4 text-xs text-slateMuted leading-relaxed">
          Perpanjangan atau pembatalan paket tahunan dikelola langsung melalui Google Play Store
          atau Apple App Store sesuai perangkat tempat pembelian dilakukan.
        </p>

        <div className="mt-5 space-y-2.5">
          <a
            href="https://play.google.com/store/account/subscriptions"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[46px] px-4 rounded-xl bg-obsidian border border-white/15 hover:border-white/35 flex items-center justify-between text-sm font-semibold text-frost transition-colors"
          >
            <span>Kelola via Google Play Store</span>
            <ExternalLink className="w-4 h-4 text-slateMuted" aria-hidden="true" />
          </a>

          <a
            href="https://apps.apple.com/account/subscriptions"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[46px] px-4 rounded-xl bg-obsidian border border-white/15 hover:border-white/35 flex items-center justify-between text-sm font-semibold text-frost transition-colors"
          >
            <span>Kelola via Apple App Store</span>
            <ExternalLink className="w-4 h-4 text-slateMuted" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            className="min-h-[44px] px-4 rounded-xl border border-white/15 hover:border-white/30 inline-flex items-center gap-2 text-xs font-semibold text-frost transition-colors disabled:opacity-60"
          >
            <RefreshCw
              className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')}
              aria-hidden="true"
            />
            <span>{refreshing ? 'Memuat...' : 'Sinkron Status'}</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              await onSignOut();
              onClose();
            }}
            className="min-h-[44px] px-4 rounded-xl border border-warning/40 hover:bg-warning/10 inline-flex items-center gap-2 text-xs font-semibold text-frost transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 text-warningText" aria-hidden="true" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </div>
    </div>
  );
}

type PlanAction = { label: string; href: string } | { label: string; onClick: () => void };

export function PricingExperience() {
  const {
    user,
    profile,
    activePlanId,
    hasActivePlus,
    loading,
    errorMessage,
    openAuthModal,
    refreshProfile,
    signOut,
  } = useHiqeoAuth();

  const [manageOpen, setManageOpen] = useState(false);

  const displayName =
    profile?.full_name ||
    user?.full_name ||
    user?.email ||
    'Akun Hiqeo';

  const accountInitial = displayName.trim().charAt(0).toUpperCase() || 'H';

  const activePlanLabel =
    HIQEO_PLANS.find((plan) => plan.id === activePlanId)?.name ?? 'Hiqeo Free';

  const formattedExpiry = formatIndonesianDate(profile?.plus_expires_at ?? null);
  const expirySummary = isLifetimePlanId(profile?.plus_plan_id)
    ? 'Aktif Seumur Hidup'
    : formattedExpiry
      ? `Berlaku hingga ${formattedExpiry}`
      : 'Aktif · Tersinkron';

  const highlightedPlanId = hasActivePlus ? activePlanId : 'tahunan';

  const actionFor = (plan: HiqeoPlanDefinition): PlanAction => {
    const isFree = plan.id === 'free';
    if (user && hasActivePlus) {
      return isFree
        ? { label: 'Buka Peta Offline', href: '/peta-offline' }
        : { label: 'Kelola Langganan', onClick: () => setManageOpen(true) };
    }
    if (user) {
      return isFree
        ? { label: 'Jelajahi Peta Jalur', href: '/peta-offline' }
        : { label: 'Aktivasi di Aplikasi', href: '/unduh' };
    }
    return isFree
      ? {
          label: 'Mulai Gratis',
          onClick: () =>
            openAuthModal(
              'Masuk dengan Google atau Apple untuk menyinkronkan peta jalur dan riwayat pendakian gratis.',
            ),
        }
      : {
          label: 'Masuk Google & Apple',
          onClick: () =>
            openAuthModal(
              `Masuk dengan Google atau Apple yang sama dengan perangkat Anda untuk mengecek atau mengaktifkan ${plan.name}.`,
            ),
        };
  };

  return (
    <section
      aria-labelledby="pricing-page-title"
      className="min-h-[100dvh] bg-obsidian micro-dot-grid flex flex-col px-5 sm:px-8 pt-24 pb-10 lg:pb-6"
    >
      <div className="w-full max-w-[1240px] mx-auto my-auto flex flex-col gap-6 lg:gap-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-10">
          <div className="max-w-[640px]">
            <h1
              id="pricing-page-title"
              className="font-sans font-extrabold text-[30px] lg:text-[34px] leading-[1.1] tracking-[-0.03em] text-frost"
            >
              Pilih Paket Pendakian
            </h1>
            <p className="mt-2 text-sm text-slateMuted leading-relaxed">
              Rekam GPS, SOS, dan 1 peta offline tetap gratis selamanya. Semua paket Hiqeo Plus membuka
              peta offline tanpa batas dan cuaca rute per pos.
            </p>
          </div>

          {/* Account slot: fixed minimum height so the cards do not move while the status loads */}
          <div className="min-h-[48px] flex flex-wrap lg:flex-nowrap items-center gap-3 lg:shrink-0">
            {loading ? (
              <div
                role="status"
                aria-label="Memuat status akun Hiqeo"
                className="flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-white/10 animate-pulse" />
                <div className="space-y-2">
                  <div className="h-3.5 w-36 rounded bg-white/10 animate-pulse" />
                  <div className="h-3 w-48 rounded bg-white/10 animate-pulse" />
                </div>
              </div>
            ) : errorMessage ? (
              <div role="alert" className="flex flex-wrap items-center gap-3">
                <p className="text-sm text-warningText">{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => void refreshProfile()}
                  className="min-h-[44px] px-4 rounded-full bg-secondary border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors"
                >
                  Coba Lagi
                </button>
              </div>
            ) : user ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal(
                      hasActivePlus
                        ? undefined
                        : 'Akun Google/Apple Anda sudah terhubung ke paket Hiqeo Free.',
                    )
                  }
                  aria-label={`Pengaturan akun ${displayName}`}
                  className="min-h-[48px] min-w-0 flex items-center gap-3 rounded-full pr-3 text-left hover:bg-white/5 transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-sm font-bold text-frost shrink-0">
                    {accountInitial}
                  </span>
                  <span className={cn('min-w-0 max-w-[220px]', !hasActivePlus && 'lg:max-w-[140px] xl:max-w-[220px]')}>
                    <span className="block text-sm font-bold text-frost truncate">{displayName}</span>
                    <span
                      className={cn(
                        'block text-xs truncate',
                        hasActivePlus ? 'text-emeraldCheck' : 'text-slateMuted',
                      )}
                    >
                      {hasActivePlus ? expirySummary : user.email || 'Akun Hiqeo Free'}
                    </span>
                  </span>
                </button>
                {!hasActivePlus && (
                  <button
                    type="button"
                    onClick={() => void refreshProfile()}
                    className="min-h-[44px] px-4 rounded-full bg-secondary border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Cek Status Pembayaran</span>
                  </button>
                )}
              </>
            ) : (
              <TransitionLink
                href="/unduh"
                className="min-h-[48px] px-6 rounded-full bg-secondary border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors inline-flex items-center"
              >
                Unduh Aplikasi
              </TransitionLink>
            )}
          </div>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {HIQEO_PLANS.map((plan) => {
            const highlighted = plan.id === highlightedPlanId;
            const isActive = Boolean(user) && activePlanId === plan.id;
            const action = actionFor(plan);
            const actionProps = {
              'aria-label': `${action.label}: ${plan.name}`,
              className: cn(
                'mt-auto w-full min-h-[48px] px-4 rounded-full text-sm font-bold inline-flex items-center justify-center text-center transition-colors',
                highlighted
                  ? 'bg-alabaster text-ctaInk hover:bg-alabaster/90'
                  : 'bg-secondary text-frost border border-white/15 hover:border-white/35',
              ),
            };

            return (
              <li
                key={plan.id}
                className={cn(
                  'rounded-[24px] border p-5 lg:p-4 xl:p-5 flex flex-col',
                  highlighted ? 'bg-card border-alabaster/60' : 'bg-surface border-white/10',
                )}
              >
                <div className="min-h-[24px] flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold leading-tight tracking-tight text-frost">
                    <span className="sr-only">Paket </span>
                    {plan.tabLabel}
                  </h2>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emeraldCheck">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Paket Aktifmu
                    </span>
                  )}
                </div>

                <p className="mt-3 text-[30px] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-frost">
                  <span className="text-base font-bold tracking-normal text-slateMuted">Rp </span>
                  {plan.priceDisplay}
                </p>
                <p className="mt-1.5 text-xs text-slateMuted">{plan.periodLabel}</p>
                <p className="mt-3 text-[13px] leading-snug text-frost lg:min-h-[36px]">{plan.note}</p>

                <ul className="mt-4 mb-5 pt-4 border-t border-white/10 flex flex-col gap-3 lg:gap-[clamp(8px,1.5dvh,14px)]">
                  {plan.benefits.map((benefit) => (
                    <li key={benefit.title} className="flex items-start gap-2.5">
                      <Check
                        className="w-4 h-4 mt-0.5 text-emeraldCheck shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-sm lg:text-[13px] font-semibold leading-snug text-frost">
                          {benefit.title}
                        </p>
                        {/* Four columns on one screen leave no room for the details; screen readers still get them */}
                        <p className="mt-0.5 text-[13px] leading-relaxed text-slateMuted lg:sr-only">
                          {benefit.subtitle}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                {plan.id === 'pelajar' && (
                  <p className="mb-4 text-xs leading-snug text-slateMuted">
                    Verifikasi kartu dilakukan di aplikasi.
                  </p>
                )}

                {'href' in action ? (
                  <TransitionLink href={action.href} {...actionProps}>
                    {action.label}
                  </TransitionLink>
                ) : (
                  <button type="button" onClick={action.onClick} {...actionProps}>
                    {action.label}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <ManageSubscriptionModal
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        accountLabel={user?.email || displayName}
        planName={activePlanLabel}
        expiryText={expirySummary}
        onRefresh={refreshProfile}
        onSignOut={signOut}
      />
    </section>
  );
}
