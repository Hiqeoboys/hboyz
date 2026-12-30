'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';

export const inputClass =
  'w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted aria-[invalid=true]:border-warning disabled:opacity-50';
export const primaryButton =
  'min-h-[44px] px-5 rounded-xl bg-alabaster text-ctaInk text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-alabaster/90 transition-colors disabled:opacity-50 disabled:pointer-events-none';
export const secondaryButton =
  'min-h-[44px] px-4 rounded-xl border border-white/15 text-sm font-semibold text-frost inline-flex items-center justify-center gap-2 hover:bg-white/5 transition-colors disabled:opacity-50 disabled:pointer-events-none';

/**
 * Laci di atas `<dialog>` bawaan browser: fokus terkunci di dalamnya, Escape menutup,
 * dan fokus kembali ke tombol pembukanya.
 */
export function AdminDrawer({
  title,
  subtitle,
  dirty = false,
  busy = false,
  onClose,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Ada isian yang belum tersimpan, jadi menutup harus bertanya dulu. */
  dirty?: boolean;
  /** Penyimpanan sedang berjalan, jadi laci belum boleh ditutup. */
  busy?: boolean;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [asking, setAsking] = useState(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open) dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // Judul berganti di setiap langkah, dan tombol yang baru ditekan sudah tidak ada.
  useEffect(() => titleRef.current?.focus(), [title]);

  useEffect(() => {
    if (!dirty) {
      setAsking(false);
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const requestClose = () => {
    if (busy) return;
    if (dirty) setAsking(true);
    else onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-drawer-title"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      // Browser tetap menutup paksa pada Escape kedua yang beruntun.
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      className="admin-drawer-in fixed inset-y-0 left-auto right-0 !m-0 h-dvh max-h-none w-full max-w-2xl bg-surface text-frost border-l border-white/10 backdrop:bg-black/70"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            <h2
              ref={titleRef}
              id="admin-drawer-title"
              tabIndex={-1}
              className="text-lg font-extrabold text-frost break-words !outline-none"
            >
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs font-mono text-slateMuted break-all">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={busy}
            aria-label="Tutup"
            className="-mr-2 -mt-1 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slateMuted hover:text-frost hover:bg-white/5"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        {asking && (
          <div role="alert" className="border-b border-white/10 bg-warning/10 px-5 py-3 space-y-3">
            <p className="text-sm text-frost">Ada perubahan yang belum disimpan. Buang perubahannya?</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={onClose} className={secondaryButton}>
                Buang perubahan
              </button>
              <button type="button" autoFocus onClick={() => setAsking(false)} className={primaryButton}>
                Lanjut mengubah
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 px-5 py-4">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}

export function DrawerAlert({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-xl bg-warning/10 p-3.5 flex items-start gap-2.5 text-sm text-frost">
      <AlertCircle className="w-4 h-4 text-warningText shrink-0 mt-0.5" aria-hidden="true" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

/** Isi laci dimuat ulang setiap kali dibuka. */
export const loadFailed = (message: string | undefined) =>
  `${(message ?? 'Server tidak menjawab').replace(/\.$/, '')}. Tutup panel ini lalu buka lagi untuk mencoba ulang.`;

export function DrawerLoading({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="py-12 text-center text-sm text-slateMuted animate-pulse">
      {children}
    </p>
  );
}
