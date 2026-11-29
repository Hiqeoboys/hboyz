import Link from 'next/link';
import { ShieldX, ArrowLeft, LogOut } from 'lucide-react';
import { signOutAdminAction } from '@/app/admin/(dashboard)/actions';
import { HiqeoBrandMark } from '@/components/HiqeoBrandMark';

export function AdminAccessDenied({
  userEmail,
  role,
}: {
  userEmail: string | null;
  role: string;
}) {
  return (
    <main className="min-h-screen bg-obsidian text-frost flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-surface border border-white/10 p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <HiqeoBrandMark />
          <span className="px-2.5 py-1 rounded-md bg-sosCrimson/15 border border-sosCrimson/35 text-[11px] font-mono uppercase tracking-[0.14em] text-sosCrimson">
            HTTP 403
          </span>
        </div>

        <div className="mt-6 w-11 h-11 rounded-xl bg-sosCrimson/15 border border-sosCrimson/30 flex items-center justify-center text-sosCrimson">
          <ShieldX className="w-5 h-5" aria-hidden="true" />
        </div>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-frost">
          Access Denied
        </h1>
        <p className="mt-2 text-sm text-slateMuted leading-relaxed">
          Akun Anda terautentikasi, namun tidak memiliki izin operasional pada panel admin Hiqeo.
        </p>

        <div className="mt-4 rounded-xl bg-obsidian/70 border border-white/10 px-4 py-3 space-y-1 text-xs font-mono">
          <div className="text-slateMuted">
            Akun: <span className="text-frost">{userEmail ?? 'Terautentikasi'}</span>
          </div>
          <div className="text-slateMuted">
            Role aktif: <span className="text-frost">{role}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <form action={signOutAdminAction}>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-alabaster text-ctaInk text-sm font-bold inline-flex items-center gap-2 hover:bg-white transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Ganti Akun</span>
            </button>
          </form>
          <Link
            href="/"
            className="min-h-[44px] px-4 rounded-xl border border-white/15 text-frost text-sm font-semibold inline-flex items-center gap-2 hover:bg-white/5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Beranda Publik</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
