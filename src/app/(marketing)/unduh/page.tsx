'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Download,
  HardDriveDownload,
  Layers,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useHiqeoAuth } from '@/components/AuthProvider';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { SITE_CONFIG } from '@/config/site';
import { GPX_CATALOG } from '@/data/gpx-catalog';

const READINESS_CHECKLIST = [
  {
    icon: HardDriveDownload,
    title: '1. Unduh Peta Jalur Sebelum Berangkat',
    detail:
      `Pilih gunung tujuan dari ${GPX_CATALOG.length} paket GPX resmi lalu unduh tile topografi Zoom 8 hingga 16 saat masih terhubung Wi-Fi.`,
  },
  {
    icon: ShieldCheck,
    title: '2. Masuk dengan Akun Google atau Apple',
    detail:
      'Gunakan akun yang sama di web dan ponsel agar status Hiqeo Plus serta kartu riwayat pendakian tersinkron otomatis.',
  },
  {
    icon: Compass,
    title: '3. Siapkan Izin GPS & Kontak Darurat',
    detail:
      'Pastikan izin lokasi Always/When In Use dan kontak darurat aktif agar Backtracking, notifikasi 5 km, panggilan 112 / Basarnas 115, dan SMS GPS siap digunakan.',
  },
] as const;

export default function UnduhPage() {
  const { user, openAuthModal } = useHiqeoAuth();
  const [apkUnavailable, setApkUnavailable] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setApkUnavailable(params.get('apk') === 'belum-tersedia');
  }, []);

  return (
    <section
      aria-labelledby="download-page-title"
      className="min-h-screen bg-obsidian micro-dot-grid pt-28 pb-20 sm:pt-32 sm:pb-24 px-5 sm:px-8"
    >
      <div className="max-w-[1040px] mx-auto space-y-10">
        {apkUnavailable && (
          <div
            role="status"
            className="rounded-2xl bg-safetyOrange/10 border border-safetyOrange/35 px-5 py-4 flex items-start gap-3 text-sm text-frost"
          >
            <AlertCircle className="w-5 h-5 text-safetyOrange shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold">Berkas APK rilis {SITE_CONFIG.androidApkVersion} belum ditautkan</p>
              <p className="mt-1 text-xs sm:text-sm text-slateMuted leading-relaxed">
                Tautan unduhan langsung sedang diperbarui dari server distribusi. Sementara menunggu,
                Anda tetap dapat menyiapkan akun Hiqeo dan meninjau daftar peta jalur offline di
                bawah ini.
              </p>
            </div>
          </div>
        )}

        <div className="max-w-[700px]">
          <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-alpineTeal">
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>APLIKASI PENDAMPING ANDROID &amp; IOS</span>
          </span>
          <h1
            id="download-page-title"
            className="mt-3 font-sans font-extrabold text-[34px] sm:text-[48px] leading-[1.08] tracking-[-0.03em] text-frost"
          >
            Siapkan Hiqeo di Ponsel Sebelum Naik Gunung
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slateMuted leading-relaxed">
            Seluruh peta offline Mapbox v11, rekaman trek GPS di SQLite lokal, kompas
            backtracking, serta SOS Hybrid radius 5 km, 112 / 115, dan SMS koordinat GPS berjalan
            native di aplikasi mobile Hiqeo 2.0.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="/download/android"
              className="min-h-[48px] px-6 rounded-full bg-emeraldBrand hover:bg-[#0EA572] text-obsidian font-bold text-sm inline-flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Unduh Hiqeo untuk Android (.apk)</span>
            </a>
            <span className="font-mono text-xs text-slateMuted">{SITE_CONFIG.androidMeta}</span>
          </div>
        </div>

        {/* Platform & Sync Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-[28px] bg-surface border border-white/12 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-slateMuted">
                <Layers className="w-3.5 h-3.5 text-alpineTeal" aria-hidden="true" />
                <span>ARSITEKTUR OFFLINE-FIRST</span>
              </div>
              <h2 className="mt-3 font-sans font-bold text-2xl tracking-tight text-frost">
                Sinkron Akun &amp; Persiapan Lapangan
              </h2>
              <p className="mt-2.5 text-sm text-slateMuted leading-relaxed">
                Aplikasi mobile membaca profil akun Google atau Apple langsung dari basis data
                Hiqeo. Masuk sekarang dari web untuk memverifikasi status Hiqeo Plus Anda sebelum
                rilis publik Play Store dan App Store.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-obsidian/70 border border-white/10 p-4">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slateMuted">
                    ANDROID MINIMUM
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-frost">Android 10+</div>
                </div>
                <div className="rounded-2xl bg-obsidian/70 border border-white/10 p-4">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slateMuted">
                    IOS MINIMUM
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-frost">iOS 15+</div>
                </div>
                <div className="rounded-2xl bg-obsidian/70 border border-white/10 p-4">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slateMuted">
                    DATABASE LOKAL
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-frost">SQLite Offline</div>
                </div>
                <div className="rounded-2xl bg-obsidian/70 border border-white/10 p-4">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slateMuted">
                    KARTU PENDAKIAN
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-frost">PNG 1080x1350</div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  openAuthModal(
                    user
                      ? 'Akun Anda sudah terhubung dengan web Hiqeo dan siap disinkronkan di aplikasi mobile.'
                      : 'Masuk dengan Google atau Apple untuk menyiapkan akun sebelum menginstal aplikasi Hiqeo.',
                  )
                }
                className="min-h-[48px] px-6 rounded-full bg-alabaster text-ctaInk font-bold text-sm hover:bg-white transition-colors inline-flex items-center gap-2"
              >
                <span>{user ? 'Cek Status Akun' : 'Masuk Google & Apple'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <TransitionLink
                href="/peta-offline"
                className="min-h-[48px] px-5 rounded-full border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors inline-flex items-center"
              >
                <span>Telusuri {GPX_CATALOG.length} Rute GPX</span>
              </TransitionLink>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[28px] bg-surface border border-white/12 p-6 sm:p-8 space-y-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-alpineTeal">
              CHECKLIST PRA-PENDAKIAN
            </div>
            <div className="space-y-5">
              {READINESS_CHECKLIST.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl bg-obsidian/70 border border-white/10 p-4 flex items-start gap-3.5"
                  >
                    <Icon className="w-5 h-5 text-alpineTeal shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <h2 className="text-sm font-bold text-frost">{item.title}</h2>
                      <p className="mt-1 text-xs text-slateMuted leading-relaxed">{item.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
