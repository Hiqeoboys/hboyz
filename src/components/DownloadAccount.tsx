'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useHiqeoAuth } from '@/components/AuthProvider';
import { SITE_CONFIG } from '@/config/site';

/** Tampil saat `/download/android` mengembalikan pengunjung karena tautan APK belum dipasang. */
export function ApkUnavailableNotice() {
  const [apkUnavailable, setApkUnavailable] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setApkUnavailable(params.get('apk') === 'belum-tersedia');
  }, []);

  if (!apkUnavailable) return null;

  return (
    <div
      role="status"
      className="rounded-2xl bg-zoneClimb/10 border border-zoneClimb/35 px-5 py-4 flex items-start gap-3 text-sm text-frost"
    >
      <AlertCircle className="w-5 h-5 text-zoneClimb shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p className="font-bold">Berkas APK {SITE_CONFIG.androidApkVersion} belum bisa diunduh</p>
        <p className="mt-1 text-xs sm:text-sm text-slateMuted leading-relaxed">
          Tautan unduhan sedang diperbarui. Coba lagi nanti, atau tulis ke{' '}
          <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="text-frost underline underline-offset-4">
            {SITE_CONFIG.contactEmail}
          </a>
          .
        </p>
      </div>
    </div>
  );
}

export function AccountStatusButton() {
  const { user, openAuthModal } = useHiqeoAuth();

  return (
    <button
      type="button"
      onClick={() =>
        openAuthModal(
          user
            ? 'Akun Anda sudah terhubung dengan web Hiqeo dan siap dipakai di aplikasi.'
            : 'Masuk dengan Google atau Apple untuk menyiapkan akun sebelum memasang aplikasi Hiqeo.',
        )
      }
      className="min-h-[48px] px-6 rounded-full border border-white/15 hover:border-white/35 text-frost font-semibold text-sm inline-flex items-center transition-colors"
    >
      {user ? 'Cek Status Akun' : 'Siapkan Akun Hiqeo'}
    </button>
  );
}
