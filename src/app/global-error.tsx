'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import * as Sentry from '@sentry/nextjs';
import Error from "next/error";
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      Sentry.captureException(error);
    }
  }, [error]);

  return (
    <html lang="id" className="dark">
      <body className="font-sans bg-[#080B12] text-[#EEF2F7] min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-[#161B27] border border-white/15 p-7 shadow-2xl">
          <div className="w-11 h-11 rounded-xl bg-sosCrimson/15 border border-sosCrimson/30 flex items-center justify-center text-sosCrimson">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-xl font-extrabold tracking-tight text-frost">
            Terjadi kendala sistem
          </h1>
          <p className="mt-2 text-sm text-slateMuted leading-relaxed">
            Halaman mengalami gangguan tak terduga. Laporan teknis tercatat otomatis bila pemantauan aktif.
          </p>
          {error.digest && (
            <p className="mt-3 text-xs font-mono text-slateMuted">
              Ref: {error.digest}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="min-h-[44px] px-5 rounded-xl bg-alpineTeal text-obsidian text-sm font-bold inline-flex items-center gap-2 hover:bg-alpineTeal/90 transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Muat ulang</span>
            </button>
            <Link
              href="/"
              className="min-h-[44px] px-5 rounded-xl border border-white/15 text-frost text-sm font-semibold inline-flex items-center hover:bg-white/5 transition-colors"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
