'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ExternalLink,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useHiqeoAuth } from '@/components/AuthProvider';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { PriceOdometer } from '@/components/PriceOdometer';
import { HIQEO_PLANS, HiqeoPlanId } from '@/data/hiqeo-content';
import { formatIndonesianDate, isLifetimePlanId } from '@/lib/supabase/types';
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
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-alpineTeal">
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
            className="min-h-[44px] px-4 rounded-xl border border-sosCrimson/40 hover:bg-sosCrimson/10 inline-flex items-center gap-2 text-xs font-semibold text-frost transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 text-sosCrimson" aria-hidden="true" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </div>
    </div>
  );
}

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

  const [manualTab, setManualTab] = useState<HiqeoPlanId | null>(null);
  const [manageOpen, setManageOpen] = useState(false);

  const selectedTabId: HiqeoPlanId =
    manualTab ?? (user && hasActivePlus ? activePlanId : 'free');
  const selectedPlan =
    HIQEO_PLANS.find((plan) => plan.id === selectedTabId) ?? HIQEO_PLANS[0];

  const isViewingActivePlan =
    Boolean(user) &&
    ((hasActivePlus && activePlanId === selectedPlan.id) ||
      (!hasActivePlus && selectedPlan.id === 'free'));

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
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

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % HIQEO_PLANS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + HIQEO_PLANS.length) % HIQEO_PLANS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = HIQEO_PLANS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetPlan = HIQEO_PLANS[nextIndex];
      setManualTab(targetPlan.id);
      const targetButton = document.getElementById(`plan-tab-${targetPlan.id}`);
      targetButton?.focus();
    }
  };

  return (
    <section
      aria-labelledby="pricing-page-title"
      className="min-h-screen bg-obsidian micro-dot-grid pt-28 pb-20 sm:pt-32 sm:pb-24 px-5 sm:px-8"
    >
      <div className="max-w-[780px] mx-auto">
        <div className="text-center max-w-[580px] mx-auto">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-alpineTeal">
            LANGGANAN & PAKET HIQEO
          </p>
          <h1
            id="pricing-page-title"
            className="mt-3 font-sans font-extrabold text-[34px] sm:text-[46px] leading-[1.08] tracking-[-0.03em] text-frost"
          >
            Pilih Paket Pendakian
          </h1>
          <p className="mt-3.5 text-sm sm:text-base text-slateMuted leading-relaxed">
            Peta offline, tracking GPS, dan SOS Hybrid tetap gratis selamanya. Tingkatkan ke Hiqeo
            Plus untuk prakiraan cuaca per pos dan analitik medan lengkap.
          </p>
        </div>

        {/* 4 Segmented Plan Tabs */}
        <div className="mt-8 flex justify-center">
          <div
            role="tablist"
            aria-label="Pilihan paket Hiqeo"
            className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full bg-surface border border-white/12 p-1.5"
          >
            {HIQEO_PLANS.map((plan, index) => {
              const isSelected = plan.id === selectedPlan.id;
              const isUserSubscribedPlan =
                Boolean(user) && hasActivePlus && activePlanId === plan.id;

              return (
                <button
                  key={plan.id}
                  id={`plan-tab-${plan.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls="pricing-plan-panel"
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setManualTab(plan.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={cn(
                    'min-h-[44px] px-4 sm:px-5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors',
                    isSelected
                      ? 'bg-alabaster text-ctaInk'
                      : 'text-slateMuted hover:text-frost',
                  )}
                >
                  <span>{plan.tabLabel}</span>
                  {isUserSubscribedPlan && (
                    <span
                      className={cn(
                        'w-2 h-2 rounded-full',
                        isSelected ? 'bg-ctaInk' : 'bg-emeraldCheck',
                      )}
                      aria-label="Paket aktif"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Single Centered 720px Matte Pricing Card */}
        <div
          id="pricing-plan-panel"
          role="tabpanel"
          aria-labelledby={`plan-tab-${selectedPlan.id}`}
          className="mt-8 max-w-[720px] mx-auto rounded-[28px] bg-surface border border-white/12 p-6 sm:p-10 shadow-2xl"
        >
          {/* Synced Account / Loading / Error Bar */}
          {loading ? (
            <div
              className="mb-6 rounded-2xl bg-obsidian/70 border border-white/10 p-4 flex items-center justify-between gap-4"
              aria-label="Memuat status akun Hiqeo"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/10 animate-pulse" />
                <div className="space-y-2">
                  <div className="h-3.5 w-36 rounded bg-white/10 animate-pulse" />
                  <div className="h-3 w-48 rounded bg-white/10 animate-pulse" />
                </div>
              </div>
              <div className="h-6 w-24 rounded-full bg-white/10 animate-pulse" />
            </div>
          ) : errorMessage ? (
            <div
              role="alert"
              className="mb-6 rounded-2xl bg-sosCrimson/10 border border-sosCrimson/40 p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <p className="text-xs sm:text-sm text-frost leading-relaxed">{errorMessage}</p>
              <button
                type="button"
                onClick={() => void refreshProfile()}
                className="min-h-[40px] px-3.5 rounded-full border border-white/20 text-xs font-semibold text-frost hover:border-white/40 transition-colors"
              >
                Coba Lagi
              </button>
            </div>
          ) : user ? (
            <div className="mb-6 rounded-2xl bg-obsidian/80 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-full bg-emeraldCheck/15 border border-emeraldCheck/40 flex items-center justify-center font-mono text-sm font-bold text-emeraldCheck shrink-0">
                  {accountInitial}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-frost truncate">{displayName}</div>
                  <div className="text-xs text-slateMuted truncate">
                    {user.email || (hasActivePlus ? activePlanLabel : 'Akun Hiqeo Free')}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {hasActivePlus ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emeraldCheck/12 border border-emeraldCheck/35 px-3 py-1 font-mono text-[11px] font-medium text-emeraldCheck">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{expirySummary}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-white/15 px-3 py-1 font-mono text-[11px] text-slateMuted">
                    Status: Free
                  </span>
                )}
              </div>
            </div>
          ) : null}

          {/* Plan Header & Active Pill */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slateMuted">
                {selectedPlan.overline}
              </p>
              <h2 className="mt-1.5 font-sans font-extrabold text-[26px] sm:text-[32px] tracking-tight text-frost">
                {selectedPlan.name}
              </h2>
            </div>

            {isViewingActivePlan && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emeraldCheck/15 border border-emeraldCheck/40 px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-emeraldCheck">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Paket Aktifmu</span>
              </span>
            )}
          </div>

          {/* Rolling Price Odometer */}
          <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <PriceOdometer
              value={selectedPlan.priceDisplay}
              className="text-[44px] sm:text-[58px] font-bold text-frost"
            />
            <span className="font-mono text-xs sm:text-sm text-slateMuted">
              {selectedPlan.periodLabel}
            </span>
          </div>
          <p className="mt-2.5 text-sm text-slateMuted">{selectedPlan.note}</p>

          {selectedPlan.id === 'pelajar' && (
            <p className="mt-2 text-xs text-alpineTeal">
              Verifikasi kartu pelajar atau mahasiswa dilakukan langsung di dalam aplikasi Hiqeo.
            </p>
          )}

          <div className="my-7 border-t border-white/10" />

          {/* Complete Benefits List */}
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slateMuted">
              FITUR TERMASUK DALAM PAKET
            </p>
            <ul className="mt-4 space-y-4">
              {selectedPlan.benefits.map((benefit) => (
                <li key={benefit.title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-emeraldCheck/12 border border-emeraldCheck/30 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 text-emeraldCheck" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm sm:text-[15px] font-semibold text-frost leading-snug">
                      {benefit.title}
                    </div>
                    <p className="mt-0.5 text-xs sm:text-sm text-slateMuted leading-relaxed">
                      {benefit.subtitle}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Card Footer Actions */}
          <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            {user && hasActivePlus ? (
              <>
                <button
                  type="button"
                  onClick={() => setManageOpen(true)}
                  className="min-h-[48px] px-7 rounded-full bg-alabaster text-ctaInk font-bold text-sm hover:bg-white transition-colors inline-flex items-center gap-2"
                >
                  <span>Kelola Langganan</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <TransitionLink
                  href="/peta-offline"
                  className="min-h-[48px] px-6 rounded-full border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors inline-flex items-center gap-2"
                >
                  <span>Buka Peta Offline</span>
                </TransitionLink>
              </>
            ) : user && !hasActivePlus && selectedPlan.id === 'free' ? (
              <>
                <TransitionLink
                  href="/peta-offline"
                  className="min-h-[48px] px-7 rounded-full bg-alabaster text-ctaInk font-bold text-sm hover:bg-white transition-colors inline-flex items-center gap-2"
                >
                  <span>Jelajahi 29 Peta Jalur GPX</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </TransitionLink>
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal('Akun Google/Apple Anda sudah terhubung ke paket Hiqeo Free.')
                  }
                  className="min-h-[48px] px-5 rounded-full border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors"
                >
                  Pengaturan Akun
                </button>
              </>
            ) : user && !hasActivePlus ? (
              <>
                <TransitionLink
                  href="/unduh"
                  className="min-h-[48px] px-7 rounded-full bg-alabaster text-ctaInk font-bold text-sm hover:bg-white transition-colors inline-flex items-center gap-2"
                >
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  <span>Aktivasi di Aplikasi Hiqeo</span>
                </TransitionLink>
                <button
                  type="button"
                  onClick={() => void refreshProfile()}
                  className="min-h-[48px] px-5 rounded-full border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cek Status Pembayaran</span>
                </button>
              </>
            ) : selectedPlan.id === 'free' ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal(
                      'Masuk dengan Google atau Apple untuk menyinkronkan peta jalur dan riwayat pendakian gratis.',
                    )
                  }
                  className="min-h-[48px] px-7 rounded-full bg-alabaster text-ctaInk font-bold text-sm hover:bg-white transition-colors inline-flex items-center gap-2"
                >
                  <span>Mulai Gratis</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <TransitionLink
                  href="/unduh"
                  className="min-h-[48px] px-6 rounded-full border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors inline-flex items-center gap-2"
                >
                  <span>Unduh Aplikasi</span>
                </TransitionLink>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal(
                      `Masuk dengan Google atau Apple yang sama dengan perangkat Anda untuk mengecek atau mengaktifkan ${selectedPlan.name}.`,
                    )
                  }
                  className="min-h-[48px] px-7 rounded-full bg-alabaster text-ctaInk font-bold text-sm hover:bg-white transition-colors inline-flex items-center gap-2"
                >
                  <span>Masuk Google & Apple</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <TransitionLink
                  href="/unduh"
                  className="min-h-[48px] px-6 rounded-full border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors inline-flex items-center gap-2"
                >
                  <span>Unduh Aplikasi</span>
                </TransitionLink>
              </>
            )}
          </div>
        </div>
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
