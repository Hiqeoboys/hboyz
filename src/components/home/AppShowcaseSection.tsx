'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, ShieldCheck, Smartphone, X } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';
import { cn } from '@/lib/utils';

type WaitlistPlatform = 'App Store (iOS)' | 'Google Play (Android)' | 'iOS & Android';

const INSTALL_STEPS = [
  {
    step: '01',
    title: 'Unduh berkas APK resmi',
    detail:
      'Ketuk tombol "Unduh Hiqeo untuk Android (.apk)" di halaman ini hingga berkas selesai tersimpan di folder Download perangkat.',
  },
  {
    step: '02',
    title: 'Izinkan pemasangan dari browser',
    detail:
      'Buka berkas APK. Jika Android menampilkan peringatan keamanan browser, ketuk Setelan lalu aktifkan "Izinkan dari sumber ini".',
  },
  {
    step: '03',
    title: 'Pasang & unduh peta sebelum naik',
    detail:
      'Selesaikan instalasi, masuk dengan akun Google jika ingin sinkronisasi riwayat, lalu unduh peta gunung tujuan saat masih terhubung Wi-Fi.',
  },
] as const;

export function AppShowcaseSection() {
  const [guideOpen, setGuideOpen] = useState(false);
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistPlatform, setWaitlistPlatform] = useState<WaitlistPlatform>('iOS & Android');
  const [waitlistFeedback, setWaitlistFeedback] = useState<string | null>(null);
  const [waitlistError, setWaitlistError] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const guideCloseRef = useRef<HTMLButtonElement | null>(null);
  const waitlistCloseRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!guideOpen) return;
    guideCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideOpen]);

  useEffect(() => {
    if (!waitlistOpen) return;
    waitlistCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setWaitlistOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [waitlistOpen]);

  function handleWaitlistSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanEmail = waitlistEmail.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setWaitlistError('Masukkan alamat email yang valid agar kabar rilis bisa dikirim.');
      setWaitlistFeedback(null);
      return;
    }

    setWaitlistError(null);
    const subject = encodeURIComponent(`Notifikasi Rilis Hiqeo (${waitlistPlatform})`);
    const body = encodeURIComponent(
      `Halo tim Hiqeo,\n\nMohon kabari saya ketika aplikasi Hiqeo tersedia di ${waitlistPlatform}.\nEmail saya: ${cleanEmail}\n`
    );
    window.location.href = `mailto:${SITE_CONFIG.contactEmail}?subject=${subject}&body=${body}`;
    setWaitlistFeedback(
      `Draf pendaftaran dibuka di aplikasi email Anda ke ${SITE_CONFIG.contactEmail} untuk ${waitlistPlatform}.`
    );
  }

  async function handleCopyContactEmail() {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.contactEmail);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      setCopiedEmail(false);
    }
  }

  return (
    <section
      id="unduh"
      aria-labelledby="unduh-heading"
      className="scroll-mt-24 bg-obsidian border-b border-white/[0.06] py-20 sm:py-28 px-5 sm:px-8 lg:px-16"
    >
      <div className="max-w-[1312px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* Left: Phone Mockup over Obsidian with single subtle emerald rim light */}
        <div className="lg:col-span-5 relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-[260px] h-[420px] sm:w-[300px] sm:h-[480px] rounded-full bg-emeraldBrand/15 blur-3xl"
          />
          <img
            data-app-mockup
            src="/images/hiqeo-app-mockup.png"
            alt="Antarmuka aplikasi mobile Hiqeo yang menampilkan ringkasan elevasi puncak, jarak pendakian, dan panduan pemula"
            width={720}
            height={1280}
            className="relative w-full max-w-[270px] sm:max-w-[310px] lg:max-w-[330px] h-auto drop-shadow-[0_28px_64px_rgba(0,0,0,0.8)] select-none"
          />
        </div>

        {/* Right: Release Editorial Copy & Direct Download Hub */}
        <div className="lg:col-span-7 space-y-6 max-w-[640px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-emeraldBrand/35 bg-emeraldBrand/10 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-emeraldBrand">
            <span className="w-1.5 h-1.5 rounded-full bg-emeraldBrand" aria-hidden="true" />
            <span>{SITE_CONFIG.androidReleaseBadge}</span>
          </div>

          <h2
            id="unduh-heading"
            className="font-sans font-extrabold text-[34px] sm:text-[46px] lg:text-[56px] leading-[1.05] tracking-[-0.03em] text-frost"
          >
            Sinyal boleh hilang. Arah jangan.
          </h2>

          <p className="text-[15px] sm:text-base text-slateMuted leading-relaxed">
            Aplikasi navigasi gunung offline Hiqeo sudah siap dipakai mendaki hari ini. Simpan
            kontur jalur sebelum berangkat, rekam jejak GPS di memori lokal tanpa kuota, dan
            pandu langkah balik Anda satu ketukan saat kabut turun.
          </p>

          <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
            <a
              href="/download/android"
              className="min-h-[52px] px-7 rounded-full bg-emeraldBrand hover:bg-[#0EA572] active:scale-[0.99] text-obsidian font-bold text-sm sm:text-[15px] inline-flex items-center justify-center gap-2.5 transition-all"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Unduh Hiqeo untuk Android (.apk)</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setWaitlistError(null);
                setWaitlistFeedback(null);
                setWaitlistOpen(true);
              }}
              className="min-h-[52px] px-6 rounded-full bg-surface border border-white/15 hover:border-white/30 text-frost font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Smartphone className="w-4 h-4 text-slateMuted shrink-0" aria-hidden="true" />
              <span>Segera Hadir di App Store &amp; Playstore</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
            <span className="font-mono text-xs text-slateMuted">{SITE_CONFIG.androidMeta}</span>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-alpineTeal hover:text-frost underline underline-offset-4 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Panduan Instalasi APK</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal 1: Panduan Instalasi APK */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apk-guide-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setGuideOpen(false);
          }}
        >
          <div className="w-full max-w-[540px] max-h-[90vh] overflow-y-auto rounded-[24px] bg-surface border border-white/15 p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-emeraldBrand">
                  {SITE_CONFIG.androidMeta}
                </p>
                <h3
                  id="apk-guide-title"
                  className="mt-1.5 font-sans font-extrabold text-xl sm:text-2xl tracking-tight text-frost"
                >
                  Panduan Instalasi APK Android
                </h3>
              </div>
              <button
                ref={guideCloseRef}
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Tutup panduan instalasi APK"
                className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-slateMuted hover:text-frost hover:border-white/30 transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="space-y-3">
              {INSTALL_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="rounded-2xl bg-obsidian/80 border border-white/10 p-4 flex items-start gap-3.5"
                >
                  <span className="font-mono text-xs font-bold text-emeraldBrand pt-0.5 shrink-0">
                    {item.step}
                  </span>
                  <div>
                    <h4 className="text-sm font-bold text-frost">{item.title}</h4>
                    <p className="mt-1 text-xs sm:text-sm text-slateMuted leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="rounded-2xl bg-emeraldBrand/10 border border-emeraldBrand/30 p-4 flex items-start gap-3">
              <ShieldCheck
                className="w-5 h-5 text-emeraldBrand shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs sm:text-sm text-frost/90 leading-relaxed">
                <strong className="font-bold text-frost">Catatan Verifikasi Keamanan:</strong>{' '}
                Hanya pasang berkas APK yang diunduh langsung dari tautan resmi Hiqeo. Setelah
                terpasang, matikan kembali izin &ldquo;Sumber Tidak Dikenal&rdquo; pada pengaturan
                browser demi menjaga keamanan perangkat Anda.
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <a
                href="/download/android"
                className="min-h-[48px] px-6 rounded-full bg-emeraldBrand hover:bg-[#0EA572] text-obsidian font-bold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Mulai Unduh APK</span>
              </a>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="min-h-[48px] px-5 rounded-full border border-white/15 hover:border-white/30 text-sm font-semibold text-frost transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Waitlist App Store & Play Store */}
      {waitlistOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="store-waitlist-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setWaitlistOpen(false);
          }}
        >
          <div className="w-full max-w-[480px] rounded-[24px] bg-surface border border-white/15 p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-alpineTeal">
                  ANTREAN RILIS TOKO APLIKASI
                </p>
                <h3
                  id="store-waitlist-title"
                  className="mt-1.5 font-sans font-extrabold text-xl sm:text-2xl tracking-tight text-frost"
                >
                  Segera di App Store &amp; Play Store
                </h3>
              </div>
              <button
                ref={waitlistCloseRef}
                type="button"
                onClick={() => setWaitlistOpen(false)}
                aria-label="Tutup dialog kabar rilis toko aplikasi"
                className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-slateMuted hover:text-frost hover:border-white/30 transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slateMuted leading-relaxed">
              Pendaftaran publik di Google Play Store dan Apple App Store sedang dalam tahap
              peninjauan rilis. Pengguna Android sudah dapat mengunduh APK Beta hari ini melalui
              tautan resmi di halaman utama.
            </p>

            <form onSubmit={handleWaitlistSubmit} className="space-y-4">
              <fieldset className="space-y-2">
                <legend className="font-mono text-[11px] uppercase tracking-[0.14em] text-slateMuted">
                  Perangkat Utama Anda
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      'iOS & Android',
                      'App Store (iOS)',
                      'Google Play (Android)',
                    ] as WaitlistPlatform[]
                  ).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setWaitlistPlatform(option)}
                      className={cn(
                        'min-h-[44px] px-3 rounded-xl border text-xs font-semibold transition-colors',
                        waitlistPlatform === option
                          ? 'bg-emeraldBrand/15 border-emeraldBrand/45 text-emeraldBrand'
                          : 'bg-obsidian/70 border-white/10 text-slateMuted hover:text-frost'
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="waitlist-email-input"
                  className="block font-mono text-[11px] uppercase tracking-[0.14em] text-slateMuted mb-1.5"
                >
                  Email Notifikasi Rilis
                </label>
                <input
                  id="waitlist-email-input"
                  type="email"
                  value={waitlistEmail}
                  onChange={(event) => setWaitlistEmail(event.target.value)}
                  placeholder="nama@email.com"
                  className="w-full min-h-[46px] rounded-xl bg-obsidian border border-white/15 px-3.5 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                />
              </div>

              {waitlistError && (
                <p role="alert" className="text-xs text-sosCrimson">
                  {waitlistError}
                </p>
              )}

              {waitlistFeedback && (
                <div
                  role="status"
                  className="rounded-xl bg-emeraldBrand/10 border border-emeraldBrand/35 px-3.5 py-3 text-xs text-frost leading-relaxed"
                >
                  {waitlistFeedback}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  className="min-h-[46px] px-5 rounded-full bg-alabaster hover:bg-white text-ctaInk font-bold text-sm transition-colors"
                >
                  Kabari Saat Rilis
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyContactEmail()}
                  className="min-h-[46px] px-4 rounded-full border border-white/15 hover:border-white/30 text-xs font-mono text-frost inline-flex items-center gap-1.5 transition-colors"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emeraldBrand" aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slateMuted" aria-hidden="true" />
                      <span>Salin {SITE_CONFIG.contactEmail}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
