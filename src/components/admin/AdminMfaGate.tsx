'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';

function readCsrfCookie(): string {
  if (typeof document === 'undefined') return '';
  const names = ['__Host-hiqeo_admin_csrf', 'hiqeo_admin_csrf'];
  const pairs = document.cookie.split(';');
  for (const name of names) {
    for (const part of pairs) {
      const idx = part.indexOf('=');
      if (idx <= 0) continue;
      if (part.slice(0, idx).trim() === name) {
        return decodeURIComponent(part.slice(idx + 1).trim());
      }
    }
  }
  return '';
}

export function AdminMfaGate({
  userEmail,
  mfaEnrolled = true,
}: {
  userEmail: string | null;
  mfaEnrolled?: boolean;
}) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleVerify(event: React.FormEvent) {
    event.preventDefault();
    const clean = code.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(clean)) {
      setErrorMsg('Masukkan 6 digit kode TOTP dari aplikasi autentikator Anda.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const csrfToken = readCsrfCookie();
      const res = await fetch('/api/admin/mfa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Hiqeo-Csrf': csrfToken,
        },
        body: JSON.stringify({ code: clean, method: 'totp' }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        sessionEnded?: boolean;
      } | null;
      if (!res.ok) {
        // Signed out in another tab: the session (and its CSRF cookie) is gone while this screen stays open.
        if (payload?.sessionEnded || !csrfToken) {
          window.location.assign('/admin/login?error=session_expired');
          return;
        }
        setErrorMsg(payload?.error || 'Kode MFA tidak valid atau kedaluwarsa.');
        return;
      }
      window.location.assign('/admin');
    } catch {
      setErrorMsg('Gagal menghubungi server verifikasi MFA.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.replace('/admin/login');
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-obsidian text-frost flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[420px] rounded-2xl bg-surface border border-white/10 p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <HiqeoBrandMark />
          <span className="px-2.5 py-1 rounded-md bg-secondary border border-white/15 text-[11px] font-mono uppercase tracking-[0.14em] text-frost">
            MFA Required
          </span>
        </div>

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-frost">
          Verifikasi Dua Faktor
        </h1>
        <p className="mt-2 text-sm text-slateMuted leading-relaxed">
          {mfaEnrolled
            ? `Masukkan 6 digit kode TOTP untuk melanjutkan sesi admin${userEmail ? ` (${userEmail})` : ''}.`
            : 'Akun admin Anda belum mendaftarkan faktor TOTP/Passkey. Hubungi administrator infrastruktur untuk enrollment MFA sebelum mengakses panel produksi.'}
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-xl bg-warning/10 border border-warning/35 px-4 py-3 text-xs text-frost leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        {mfaEnrolled && (
          <form onSubmit={handleVerify} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-mfa-code"
                className="block text-xs font-mono uppercase tracking-[0.12em] text-slateMuted mb-1.5"
              >
                Kode TOTP (6 Digit)
              </label>
              <input
                id="admin-mfa-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full min-h-[48px] rounded-xl bg-obsidian border border-white/15 px-3.5 text-center font-mono text-lg tracking-[0.35em] text-frost placeholder:text-slateMuted focus:border-alabaster"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || code.length !== 6}
              className="w-full min-h-[46px] rounded-xl bg-alabaster text-ctaInk text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-alabaster/90 transition-colors disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Verifikasi MFA</span>
            </button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-white/10">
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-2 text-xs font-medium text-slateMuted hover:text-frost transition-colors min-h-[44px]"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Keluar dan ganti akun</span>
          </button>
        </div>
      </div>
    </main>
  );
}
