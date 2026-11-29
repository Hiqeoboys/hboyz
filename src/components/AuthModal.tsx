'use client';

import React, { useEffect, useRef } from 'react';
import { LogOut, ShieldCheck, X } from 'lucide-react';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';
import { useHiqeoAuth } from '@/components/AuthProvider';

export function AuthModal() {
  const {
    user,
    profile,
    hasActivePlus,
    activePlanId,
    authModalOpen,
    authModalContext,
    errorMessage,
    supabaseReady,
    closeAuthModal,
    signInWithProvider,
    signOut,
  } = useHiqeoAuth();

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!authModalOpen) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email ||
    'Akun Hiqeo';

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeAuthModal();
      }}
    >
      <div className="w-full max-w-[440px] rounded-[24px] bg-surface border border-white/15 p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <HiqeoBrandMark />
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeAuthModal}
            aria-label="Tutup dialog akun"
            className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-slateMuted hover:text-frost hover:border-white/30 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <h2
          id="auth-modal-title"
          className="mt-5 font-sans font-extrabold text-[24px] tracking-tight text-frost"
        >
          {user ? 'Akun Hiqeo Tersinkron' : 'Masuk ke Hiqeo'}
        </h2>
        <p className="mt-2 text-sm text-slateMuted leading-relaxed">
          {authModalContext ||
            (user
              ? 'Status Hiqeo Plus dan data akun tersinkron langsung dengan aplikasi Android & iOS.'
              : 'Gunakan akun Google atau Apple yang sama dengan aplikasi mobile untuk menyinkronkan langganan Hiqeo Plus.')}
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl bg-sosCrimson/10 border border-sosCrimson/40 px-4 py-3 text-xs text-frost leading-relaxed"
          >
            {errorMessage}
          </div>
        )}

        {user ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl bg-obsidian/70 border border-white/10 p-4 space-y-2">
              <div className="text-sm font-bold text-frost truncate">{displayName}</div>
              {user.email && (
                <div className="text-xs font-mono text-slateMuted truncate">{user.email}</div>
              )}
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-alpineTeal pt-1">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {hasActivePlus ? `Hiqeo Plus (${activePlanId})` : 'Hiqeo Free'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void signOut();
                closeAuthModal();
              }}
              className="w-full min-h-[48px] rounded-full border border-white/20 text-frost text-sm font-semibold flex items-center justify-center gap-2 hover:bg-white/5 transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Keluar dari Akun</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => void signInWithProvider('google')}
              className="w-full min-h-[48px] rounded-full bg-alabaster hover:bg-white text-ctaInk font-bold text-sm px-5 flex items-center justify-center transition-colors"
            >
              Masuk dengan Google
            </button>
            <button
              type="button"
              onClick={() => void signInWithProvider('apple')}
              className="w-full min-h-[48px] rounded-full bg-transparent hover:bg-white/5 text-frost border border-white/20 font-semibold text-sm px-5 flex items-center justify-center transition-colors"
            >
              Masuk dengan Apple
            </button>
            {!supabaseReady && (
              <p className="pt-2 text-xs text-slateMuted text-center leading-relaxed">
                Autentikasi aktif setelah NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY dikonfigurasi.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
