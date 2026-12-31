import { Download } from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { AccountStatusButton, ApkUnavailableNotice } from '@/components/DownloadAccount';
import { JsonLd } from '@/components/JsonLd';
import { SiteFooter } from '@/components/SiteFooter';
import { SITE_CONFIG } from '@/config/site';
import { GPX_CATALOG } from '@/data/gpx-catalog';
import { INSTALL_STEPS } from '@/data/install-steps';
import { MOBILE_APP } from '@/lib/jsonld';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Unduh APK Hiqeo untuk Android 8.0+',
  description: `Unduh APK Hiqeo ${SITE_CONFIG.androidApkVersion} (${SITE_CONFIG.androidApkSize}) untuk Android 8.0 ke atas. Baca syarat perangkat, tiga langkah pemasangan, dan persiapan sebelum mendaki.`,
  path: '/unduh',
});

const REQUIREMENTS = [
  { label: 'Sistem', value: 'Android 8.0 ke atas' },
  { label: 'Prosesor', value: 'arm64 (64-bit)' },
  { label: 'Ukuran APK', value: SITE_CONFIG.androidApkSize },
  { label: 'Ruang untuk peta', value: 'Bisa lebih dari 100 MB per gunung' },
  { label: 'Akun', value: 'Wajib masuk, gratis dengan akun Google' },
  { label: 'iPhone', value: 'Belum tersedia' },
] as const;

const BEFORE_HIKE = [
  {
    title: 'Unduh peta gunung tujuan',
    detail: `Pilih dari ${GPX_CATALOG.length} jalur lalu simpan petanya lewat Wi-Fi. Akun gratis bisa menyimpan 1 peta aktif.`,
  },
  {
    title: 'Izinkan akses lokasi',
    detail: 'Hiqeo butuh lokasi untuk merekam jejak dan memberi peringatan saat Anda keluar jalur.',
  },
  {
    title: 'Isi kontak darurat',
    detail: 'Nomor ini menerima SMS berisi koordinat GPS dan elevasi saat Anda memakai SOS.',
  },
] as const;

export default function UnduhPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <JsonLd crumbs={[{ name: 'Unduh', path: '/unduh' }]} nodes={[MOBILE_APP]} />
      <div className="w-full max-w-[1040px] mx-auto px-5 sm:px-8 pt-28 pb-20 sm:pt-32 sm:pb-24 space-y-14">
        <ApkUnavailableNotice />

        <header className="max-w-[700px]">
          <h1 className="font-sans font-extrabold text-[34px] sm:text-[48px] leading-[1.08] tracking-[-0.03em] text-frost">
            Unduh Hiqeo untuk Android
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slateMuted leading-relaxed">
            Hiqeo {SITE_CONFIG.androidApkVersion} gratis dan berjalan di ponsel Android 8.0 ke atas.
            Aplikasinya belum ada di Play Store, jadi pasang lewat berkas APK resmi di bawah ini.
            Siapkan saat masih ada internet, karena akun dan peta harus diunduh sebelum naik.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
            <a
              href="/download/android"
              className="min-h-[52px] px-7 rounded-full bg-alabaster hover:bg-alabaster/90 text-ctaInk font-bold text-sm sm:text-[15px] inline-flex items-center gap-2.5 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Unduh Hiqeo untuk Android (.apk)</span>
            </a>
            <span className="text-sm text-slateMuted">
              {SITE_CONFIG.androidApkVersion}, {SITE_CONFIG.androidApkSize}
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <section aria-labelledby="pasang-apk-title" className="lg:col-span-7">
            <h2
              id="pasang-apk-title"
              className="font-sans font-bold text-2xl tracking-tight text-frost"
            >
              Cara memasang APK Hiqeo
            </h2>
            <ol className="mt-4">
              {INSTALL_STEPS.map((item) => (
                <li key={item.step} className="py-5 border-t border-white/10 flex gap-5">
                  <span aria-hidden="true" className="font-mono text-sm font-bold text-alabaster pt-0.5">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-frost">{item.title}</h3>
                    <p className="mt-1 text-sm text-slateMuted leading-relaxed">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="py-5 border-t border-white/10 text-sm text-slateMuted leading-relaxed">
              Pasang hanya APK dari hiqeo.com. Setelah selesai, matikan lagi izin sumber tidak
              dikenal di pengaturan browser.
            </p>
          </section>

          <section aria-labelledby="syarat-perangkat-title" className="lg:col-span-5">
            <div className="rounded-[24px] bg-surface p-6 sm:p-7">
              <h2 id="syarat-perangkat-title" className="font-sans font-bold text-xl text-frost">
                Syarat perangkat
              </h2>
              <dl className="mt-4 space-y-3.5">
                {REQUIREMENTS.map((item) => (
                  <div key={item.label} className="flex justify-between gap-6 text-sm">
                    <dt className="text-slateMuted shrink-0">{item.label}</dt>
                    <dd className="text-right font-semibold text-frost">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        </div>

        <section aria-labelledby="sebelum-berangkat-title">
          <h2
            id="sebelum-berangkat-title"
            className="font-sans font-bold text-2xl tracking-tight text-frost"
          >
            Sebelum berangkat
          </h2>
          <ul className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-x-10 gap-y-6">
            {BEFORE_HIKE.map((item) => (
              <li key={item.title}>
                <h3 className="text-base font-bold text-frost">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slateMuted leading-relaxed">{item.detail}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <TransitionLink
              href="/gunung"
              className="min-h-[48px] px-6 rounded-full border border-white/15 hover:border-white/35 text-frost font-semibold text-sm inline-flex items-center transition-colors"
            >
              Lihat Daftar Gunung
            </TransitionLink>
            <AccountStatusButton />
          </div>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
