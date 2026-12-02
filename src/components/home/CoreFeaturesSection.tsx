import React from 'react';
import { ArrowUpRight, Compass, Layers, Route } from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';

export function CoreFeaturesSection() {
  return (
    <section
      id="fitur"
      aria-labelledby="fitur-heading"
      className="scroll-mt-24 bg-obsidian border-b border-white/[0.06] py-20 sm:py-24 px-5 sm:px-8 lg:px-16"
    >
      <div className="max-w-[1312px] mx-auto space-y-12">
        <div className="max-w-[660px]">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-alpineTeal">
            FUNGSI INTI DI LAPANGAN
          </p>
          <h2
            id="fitur-heading"
            className="mt-2.5 font-sans font-extrabold text-[30px] sm:text-[42px] leading-[1.08] tracking-[-0.03em] text-frost"
          >
            Dibangun untuk medan tanpa sinyal
          </h2>
          <p className="mt-3.5 text-sm sm:text-base text-slateMuted leading-relaxed">
            Setiap modul dirancang agar navigasi dasar, pencegahan tersesat, dan rujukan data jalur
            tetap bekerja penuh di dalam tas ponsel saat jaringan seluler putus total.
          </p>
        </div>

        {/* Asymmetric 3-Card Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Card 1: Kembali ke Jalur (Gratis Selamanya) */}
          <article className="lg:col-span-7 rounded-[24px] bg-surface border border-white/10 p-6 sm:p-8 flex flex-col justify-between gap-7 hover:-translate-y-0.5 hover:border-white/20 transition-all">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 font-mono text-xs text-slateMuted">
                  <Route className="w-4 h-4 text-emeraldBrand" aria-hidden="true" />
                  <span>01 · KESELAMATAN INTI</span>
                </span>
                <span className="rounded-full bg-emeraldBrand/12 border border-emeraldBrand/35 px-3 py-1 font-mono text-[11px] font-semibold text-emeraldBrand">
                  Gratis Selamanya
                </span>
              </div>

              <h3 className="font-sans font-extrabold text-2xl sm:text-[26px] tracking-tight text-frost">
                Kembali ke Jalur
              </h3>

              <p className="text-sm sm:text-[15px] text-slateMuted leading-relaxed max-w-[540px]">
                Rekam jejak GPS Anda secara lokal di SQLite tanpa kuota data. Saat kabut turun atau
                Anda menyimpang dari jalur, aktifkan panduan balik jejak dengan satu ketukan untuk
                menyusuri koordinat yang sudah Anda lewati.
              </p>
            </div>

            <div className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-safetyOrange/12 border border-safetyOrange/35 px-2.5 py-1 font-mono text-[11px] text-safetyOrange">
                  Alert Keluar Jalur &gt; 50 m
                </span>
                <span className="rounded-lg bg-obsidian/80 border border-white/10 px-2.5 py-1 font-mono text-[11px] text-frost/85">
                  SOS Hybrid 112 / 115 &amp; SMS GPS
                </span>
              </div>

              <TransitionLink
                href="/protokol-sos"
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-frost hover:text-alpineTeal transition-colors"
              >
                <span>Detail Protokol SOS</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </TransitionLink>
            </div>
          </article>

          {/* Card 2: Peta Offline 2D, 3D & Satelit */}
          <article className="lg:col-span-5 rounded-[24px] bg-surface border border-white/10 p-6 sm:p-8 flex flex-col justify-between gap-7 hover:-translate-y-0.5 hover:border-white/20 transition-all">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 font-mono text-xs text-slateMuted">
                  <Layers className="w-4 h-4 text-alpineTeal" aria-hidden="true" />
                  <span>02 · TOPOGRAFI LOKAL</span>
                </span>
                <span className="font-mono text-[11px] text-slateMuted">ZOOM 8-16</span>
              </div>

              <h3 className="font-sans font-extrabold text-2xl sm:text-[26px] tracking-tight text-frost">
                Peta Offline 2D, 3D &amp; Satelit
              </h3>

              <p className="text-sm sm:text-[15px] text-slateMuted leading-relaxed">
                Unduh kontur elevasi, lokasi pos pendakian, dan titik mata air ke penyimpanan HP
                sebelum berangkat. Seluruh lapisan peta tetap bisa digeser dan diputar penuh saat
                perangkat berada dalam mode pesawat.
              </p>
            </div>

            <div className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-xs text-slateMuted">
                Simpan per gunung hingga 250 km2
              </span>
              <TransitionLink
                href="/fitur"
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-alpineTeal hover:text-frost transition-colors"
              >
                <span>Pratinjau 3D Rinjani</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </TransitionLink>
            </div>
          </article>

          {/* Card 3: Informasi Gunung Terverifikasi */}
          <article className="lg:col-span-12 rounded-[24px] bg-surface border border-white/10 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center hover:-translate-y-0.5 hover:border-white/20 transition-all">
            <div className="lg:col-span-7 space-y-3.5">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-slateMuted">
                <Compass className="w-4 h-4 text-alpineTeal" aria-hidden="true" />
                <span>03 · DATA JALUR TERKURASI</span>
              </div>

              <h3 className="font-sans font-extrabold text-2xl sm:text-[26px] tracking-tight text-frost">
                Informasi Gunung Terverifikasi
              </h3>

              <p className="text-sm sm:text-[15px] text-slateMuted leading-relaxed max-w-[620px]">
                Rencana pendakian disusun dari data terukur, bukan perkiraan kasar. Lihat cuaca per
                ketinggian pos, estimasi durasi yang menyesuaikan beban carrier dan ritme jalan,
                perkiraan HTM, syarat perizinan, hingga status buka atau tutup jalur terkini.
              </p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
              <div className="rounded-2xl bg-obsidian/75 border border-white/10 px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-xs text-slateMuted">Cuaca Per Elevasi</span>
                <span className="font-mono text-xs font-bold text-frost">-0,65°C / 100 m</span>
              </div>
              <div className="rounded-2xl bg-obsidian/75 border border-white/10 px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-xs text-slateMuted">Estimasi Waktu Dinamis</span>
                <span className="font-mono text-xs font-bold text-alpineTeal">
                  Beban &amp; Laju Jalan
                </span>
              </div>
              <div className="rounded-2xl bg-obsidian/75 border border-white/10 px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-xs text-slateMuted">HTM, Syarat &amp; Status</span>
                <span className="font-mono text-xs font-bold text-emeraldBrand">
                  Sinkron Panel Admin
                </span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
