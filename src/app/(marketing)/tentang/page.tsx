import { ArrowRight, Compass, Mail, ShieldCheck } from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { JsonLd } from '@/components/JsonLd';
import { SiteFooter } from '@/components/SiteFooter';
import { LegalTable } from '@/components/legal/LegalPrimitives';
import { SITE_CONFIG } from '@/config/site';
import { APP_COMPARISON, COMPARISON_CHECKED_ON, COVERAGE_NOTE } from '@/data/comparison';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Tentang Hiqeo, Navigasi Gunung Offline Indonesia',
  description:
    'Hiqeo adalah aplikasi Android untuk mendaki tanpa sinyal: peta jalur, rekam GPS, panduan kembali ke jalur, dan SOS yang tetap gratis untuk semua akun.',
  path: '/tentang',
});

export default function TentangPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <JsonLd crumbs={[{ name: 'Tentang', path: '/tentang' }]} />
      <section
        aria-labelledby="tentang-title"
        className="bg-obsidian micro-dot-grid pt-28 pb-20 sm:pt-32 sm:pb-24 px-5 sm:px-8"
      >
        <div className="max-w-[920px] mx-auto space-y-10">
          <div className="space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slateMuted">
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
              <div className="inline-flex items-center gap-2 font-mono text-xs text-alabaster">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>KESELAMATAN BUKAN FITUR BERBAYAR</span>
              </div>
              <h2 className="font-sans font-bold text-xl text-frost">
                Fitur inti gratis selamanya
              </h2>
              <p className="text-sm text-slateMuted leading-relaxed">
                Satu peta offline aktif, perekaman GPS, fitur Kembali ke Jalur, serta SOS Hybrid
                radius 5 km dan panggilan 112/Basarnas 115 tidak pernah dikunci di balik langganan.
              </p>
            </article>

            <article className="rounded-[24px] bg-surface border border-white/10 p-6 sm:p-7 space-y-3">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-alabaster">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>KURASI JALUR INDONESIA</span>
              </div>
              <h2 className="font-sans font-bold text-xl text-frost">
                Info jalur dengan tanggal cek
              </h2>
              <p className="text-sm text-slateMuted leading-relaxed">
                Setiap informasi jalur mulai dari elevasi pos, perkiraan HTM, kebijakan guide,
                hingga status buka atau tutup dirawat terstruktur agar relevan sebelum naik.
              </p>
            </article>
          </div>

          <section aria-labelledby="perbandingan-title" className="pt-6">
            <h2
              id="perbandingan-title"
              className="font-sans font-bold text-2xl tracking-tight text-frost"
            >
              Hiqeo dibandingkan AllTrails, Gaia GPS, dan Strava
            </h2>
            <p className="mt-3 mb-5 max-w-[700px] text-sm sm:text-base text-slateMuted leading-relaxed">
              {COVERAGE_NOTE} Bedanya yang lain ada pada syarat memakai peta tanpa internet, dicek{' '}
              {COMPARISON_CHECKED_ON} di halaman bantuan masing-masing.
            </p>
            <LegalTable
              caption="Syarat memakai peta offline di empat aplikasi"
              headers={['Aplikasi', 'Peta atau rute offline', 'Sumber']}
              rows={APP_COMPARISON.map(({ app, offline, source }) => [
                app,
                offline,
                source ? (
                  <a
                    key={app}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-frost underline underline-offset-4"
                  >
                    {source.label}
                  </a>
                ) : (
                  <TransitionLink
                    key={app}
                    href="/langganan"
                    className="text-frost underline underline-offset-4"
                  >
                    Harga Hiqeo
                  </TransitionLink>
                ),
              ])}
            />
          </section>

          <div className="rounded-[24px] bg-surface border border-white/12 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-slateMuted">
                <Mail className="w-4 h-4 text-alabaster" aria-hidden="true" />
                <span>HUBUNGI TIM HIQEO</span>
              </div>
              <p className="text-sm text-frost font-semibold">
                Punya koreksi jalur, masukan bug beta, atau pertanyaan kemitraan basecamp?
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={`mailto:${SITE_CONFIG.contactEmail}`}
                className="min-h-[46px] px-5 rounded-full bg-alabaster hover:bg-alabaster/90 text-ctaInk font-bold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <span>Kirim Email</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <TransitionLink
                href="/unduh"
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
