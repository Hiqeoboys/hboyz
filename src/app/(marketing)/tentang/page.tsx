import type { Metadata } from 'next';
import { ArrowRight, Compass, Mail, ShieldCheck } from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { SiteFooter } from '@/components/SiteFooter';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Tentang Hiqeo | Navigasi Gunung Offline Indonesia',
  description:
    'Mengenal prinsip offline-first Hiqeo untuk menjaga arah perjalanan, data elevasi, dan keselamatan inti pendaki di Indonesia.',
};

export default function TentangPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <section
        aria-labelledby="tentang-title"
        className="bg-obsidian micro-dot-grid pt-28 pb-20 sm:pt-32 sm:pb-24 px-5 sm:px-8"
      >
        <div className="max-w-[920px] mx-auto space-y-10">
          <div className="space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-alpineTeal">
              TENTANG HIQEO
            </p>
            <h1
              id="tentang-title"
              className="font-sans font-extrabold text-[34px] sm:text-[48px] leading-[1.08] tracking-[-0.03em] text-frost"
            >
              Alat navigasi yang tetap bekerja ketika menara seluler tertinggal jauh di bawah.
            </h1>
            <p className="text-sm sm:text-base text-slateMuted leading-relaxed max-w-[700px]">
              Di gunung Indonesia, jaringan internet lebih sering absen daripada hadir. Hiqeo
              dibangun dengan prinsip offline-first: peta jalur, kontur elevasi, perekaman jejak
              GPS, panduan balik jalur, hingga tombol darurat 112/115 dirancang berjalan mandiri
              langsung di perangkat.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <article className="rounded-[24px] bg-surface border border-white/10 p-6 sm:p-7 space-y-3">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-emeraldBrand">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>KESELAMATAN BUKAN FITUR BERBAYAR</span>
              </div>
              <h2 className="font-sans font-bold text-xl text-frost">
                Fitur inti gratis selamanya
              </h2>
              <p className="text-sm text-slateMuted leading-relaxed">
                Akses peta offline dasar, perekaman GPS, fitur Kembali ke Jalur, serta SOS Hybrid
                radius 5 km dan panggilan 112/Basarnas 115 tidak pernah dikunci di balik langganan.
              </p>
            </article>

            <article className="rounded-[24px] bg-surface border border-white/10 p-6 sm:p-7 space-y-3">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-alpineTeal">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>KURASI JALUR INDONESIA</span>
              </div>
              <h2 className="font-sans font-bold text-xl text-frost">
                Data lapangan yang terverifikasi
              </h2>
              <p className="text-sm text-slateMuted leading-relaxed">
                Setiap informasi jalur mulai dari elevasi pos, perkiraan HTM, kebijakan guide,
                hingga status buka atau tutup dirawat terstruktur agar relevan sebelum naik.
              </p>
            </article>
          </div>

          <div className="rounded-[24px] bg-surface border border-white/12 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-slateMuted">
                <Mail className="w-4 h-4 text-alpineTeal" aria-hidden="true" />
                <span>HUBUNGI TIM HIQEO</span>
              </div>
              <p className="text-sm text-frost font-semibold">
                Punya koreksi jalur, masukan bug beta, atau pertanyaan kemitraan basecamp?
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={`mailto:${SITE_CONFIG.contactEmail}`}
                className="min-h-[46px] px-5 rounded-full bg-emeraldBrand hover:bg-[#0EA572] text-obsidian font-bold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <span>Kirim Email</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <TransitionLink
                href="/#unduh"
                className="min-h-[46px] px-5 rounded-full border border-white/15 hover:border-white/30 text-sm font-semibold text-frost inline-flex items-center transition-colors"
              >
                <span>Unduh Aplikasi</span>
              </TransitionLink>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
