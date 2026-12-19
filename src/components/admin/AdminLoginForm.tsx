'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, KeyRound, Loader2, ShieldAlert } from 'lucide-react';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';
import { buildOAuthStartUrl } from '@/lib/api/client';

export function AdminLoginForm({
  apiReady,
  missingBffSecret = false,
  initialError,
}: {
  apiReady: boolean;
  missingBffSecret?: boolean;
  initialError: string | null;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState<'email' | 'google' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);

  async function handleEmailLogin(event: React.FormEvent) {
    event.preventDefault();
    if (!apiReady) {
      setErrorMsg('Konfigurasi API backend belum aktif di environment.');
      return;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('Masukkan email dan kata sandi akun admin.');
      return;
    }

    setSubmitting('email');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        mfaRequired?: boolean;
      } | null;
      if (!res.ok) {
        setErrorMsg(payload?.error || 'Gagal masuk. Periksa kredensial Anda.');
        return;
      }
      if (payload?.mfaRequired) {
        router.refresh();
        return;
      }
      router.replace('/admin');
      router.refresh();
    } catch {
      setErrorMsg('Koneksi ke server autentikasi gagal.');
    } finally {
      setSubmitting(null);
    }
  }

  function handleGoogleLogin() {
    if (!apiReady) {
      setErrorMsg(
        missingBffSecret
          ? 'Konfigurasi BFF_HMAC_SECRET server belum aktif.'
          : 'Konfigurasi HIQEO_API_BASE_URL belum aktif di server.',
      );
      return;
    }
    const startUrl = buildOAuthStartUrl('google', '/admin');
    setSubmitting('google');
    setErrorMsg(null);
    window.location.assign(startUrl);
  }

  return (
    <main className="min-h-screen bg-obsidian text-frost flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[420px] rounded-2xl bg-surface border border-white/10 p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <HiqeoBrandMark />
          <span className="px-2.5 py-1 rounded-md bg-alpineTeal/10 border border-alpineTeal/25 text-[11px] font-mono uppercase tracking-[0.14em] text-alpineTeal">
            Ops Admin
          </span>
        </div>

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-frost">
          Masuk Panel Operasional
        </h1>
        <p className="mt-2 text-sm text-slateMuted leading-relaxed">
          Akses dibatasi pada akun dengan peran <code className="font-mono text-frost">admin</code>{' '}
          atau <code className="font-mono text-frost">moderator</code>.
        </p>

        {!apiReady && (
          <div className="mt-4 rounded-xl bg-amber-400/10 border border-amber-400/30 px-4 py-3 text-xs text-frost flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {missingBffSecret ? (
                <>
                  Setel <code className="font-mono">BFF_HMAC_SECRET</code> pada environment server
                  Next.js terlebih dahulu.
                </>
              ) : (
                <>
                  Setel <code className="font-mono">HIQEO_API_BASE_URL</code> (dan{' '}
                  <code className="font-mono">NEXT_PUBLIC_API_BASE_URL</code>) terlebih dahulu.
                </>
              )}
            </span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-xl bg-sosCrimson/10 border border-sosCrimson/35 px-4 py-3 text-xs text-frost leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-mono uppercase tracking-[0.12em] text-slateMuted mb-1.5"
            >
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ops@hiqeo.id"
              className="w-full min-h-[44px] rounded-xl bg-obsidian border border-white/15 px-3.5 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-mono uppercase tracking-[0.12em] text-slateMuted mb-1.5"
            >
              Kata Sandi
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full min-h-[44px] rounded-xl bg-obsidian border border-white/15 px-3.5 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
            />
          </div>

          <button
            type="submit"
            disabled={submitting !== null || !apiReady}
            className="w-full min-h-[46px] rounded-xl bg-alabaster text-ctaInk text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-white transition-colors disabled:opacity-50"
          >
            {submitting === 'email' ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Masuk dengan Email</span>
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-slateMuted">
            atau
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <button
          type="button"
          disabled={submitting !== null || !apiReady}
          onClick={handleGoogleLogin}
          className="w-full min-h-[46px] rounded-xl border border-white/15 bg-obsidian/60 text-frost text-sm font-semibold inline-flex items-center justify-center gap-2.5 hover:bg-white/5 transition-colors disabled:opacity-50"
        >
          {submitting === 'google' && (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          )}
          <span>Lanjutkan dengan Google</span>
        </button>

        <div className="mt-6 pt-5 border-t border-white/10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slateMuted hover:text-frost transition-colors min-h-[44px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke situs utama</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
