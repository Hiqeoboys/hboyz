import type { Metadata } from 'next';
import {
  ArrowRight,
  BellRing,
  LocateFixed,
  MessageSquare,
  PhoneCall,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { GPX_CATALOG } from '@/data/gpx-catalog';

export const metadata: Metadata = {
  title: 'Protokol SOS Hybrid 5 km & 112',
  description:
    'Rincian alur aktivasi geser slider SOS untuk notifikasi radius 5 km dan kontak darurat saat online, serta panggilan 112, Basarnas 115, dan SMS koordinat GPS saat offline.',
};

const ACTIVATION_STEPS = [
  {
    step: '01',
    icon: SlidersHorizontal,
    title: 'Geser Slider SOS Anti Salah Sentuh',
    metric: 'GESER SLIDER',
    description:
      'Aktivasi menggunakan slider geser yang disengaja untuk mencegah pemicu palsu saat ponsel berada di dalam tas carrier atau saku jaket selama perjalanan.',
  },
  {
    step: '02',
    icon: BellRing,
    title: 'Notifikasi Darurat Radius 5 km (Online)',
    metric: 'RADIUS 5 KM',
    description:
      'Saat koneksi data tersedia, sistem langsung mengirim notifikasi darurat beserta titik koordinat ke sesama pengguna Hiqeo dalam radius 5 km dan kontak darurat terdaftar.',
  },
  {
    step: '03',
    icon: PhoneCall,
    title: 'Panggilan Bebas Pulsa 112 & Basarnas 115',
    metric: '112 & 115',
    description:
      'Saat tidak ada paket internet, langsung buka panggilan darurat bebas pulsa ke Layanan Darurat Nasional 112 dan Basarnas 115 dengan panel koordinat siap baca.',
  },
  {
    step: '04',
    icon: MessageSquare,
    title: 'Opsi SMS Koordinat GPS Tanpa Internet',
    metric: 'SMS GPS',
    description:
      'Membaca koordinat GPS perangkat dari sesi aktif atau titik valid terakhir, lalu menyiapkan draf SMS berisi lintang, bujur, dan elevasi ke kontak darurat tanpa internet.',
  },
] as const;

export default function ProtokolSosPage() {
  return (
    <section
      aria-labelledby="sos-page-title"
      className="min-h-screen bg-obsidian micro-dot-grid pt-28 pb-20 sm:pt-32 sm:pb-24 px-5 sm:px-8"
    >
      <div className="max-w-[1120px] mx-auto space-y-12">
        <div className="max-w-[740px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-sosCrimson/40 bg-sosCrimson/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-sosCrimson">
            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
            <span>PROTOKOL KESELAMATAN HIQEO</span>
          </div>

          <h1
            id="sos-page-title"
            className="mt-4 font-sans font-extrabold text-[34px] sm:text-[50px] leading-[1.06] tracking-[-0.03em] text-frost"
          >
            SOS Hybrid Radius 5 km, 112 &amp; SMS GPS
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slateMuted leading-relaxed">
            Fitur keselamatan inti ini tersedia gratis untuk semua pengguna Hiqeo tanpa langganan.
            Geser slider SOS untuk mengirim notifikasi darurat saat online, atau langsung hubungi
            112 / Basarnas 115 serta kirim SMS koordinat GPS ketika jaringan data tidak tersedia.
          </p>
        </div>

        {/* Telemetry Overview Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-surface border border-white/10 p-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slateMuted">
              AKTIVASI DARURAT
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-frost">Geser SOS</div>
            <p className="mt-1 text-xs text-slateMuted">Slider anti salah sentuh</p>
          </div>
          <div className="rounded-2xl bg-surface border border-white/10 p-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slateMuted">
              SIARAN ONLINE
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-alpineTeal">Radius 5 km</div>
            <p className="mt-1 text-xs text-slateMuted">Pengguna sekitar &amp; kontak darurat</p>
          </div>
          <div className="rounded-2xl bg-surface border border-white/10 p-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slateMuted">
              PANGGILAN OFFLINE
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-sosCrimson">112 &amp; 115</div>
            <p className="mt-1 text-xs text-slateMuted">Bebas pulsa tanpa paket data</p>
          </div>
          <div className="rounded-2xl bg-surface border border-white/10 p-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slateMuted">
              CADANGAN LOKASI
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-frost">SMS GPS</div>
            <p className="mt-1 text-xs text-slateMuted">Koordinat &amp; elevasi siap kirim</p>
          </div>
        </div>

        {/* 4 Protocol Steps */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ACTIVATION_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.step}
                className="rounded-[24px] bg-surface border border-white/10 p-6 sm:p-7 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 font-mono text-xs text-alpineTeal tracking-[0.16em]">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>TAHAP {item.step}</span>
                    </span>
                    <span className="rounded-full border border-white/12 bg-obsidian/70 px-3 py-1 font-mono text-[11px] text-frost">
                      {item.metric}
                    </span>
                  </div>
                  <h2 className="mt-4 font-sans font-bold text-xl tracking-tight text-frost">
                    {item.title}
                  </h2>
                  <p className="mt-2.5 text-sm text-slateMuted leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Honest Operational Disclaimer */}
        <div className="rounded-[24px] bg-surface border border-sosCrimson/35 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-[700px] space-y-2">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-sosCrimson">
              <LocateFixed className="w-4 h-4" aria-hidden="true" />
              <span>BATASAN OPERASIONAL LAPANGAN</span>
            </div>
            <p className="text-sm text-slateMuted leading-relaxed">
              Notifikasi radius 5 km dan pengiriman peringatan ke server memerlukan sambungan
              internet. Saat tanpa internet, panggilan bebas pulsa 112 / Basarnas 115 dan opsi SMS
              koordinat GPS tetap bergantung pada ketersediaan sinyal seluler operator. Tetap lapor
              pos resmi dan bawa perlengkapan keselamatan standar di setiap pendakian.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <TransitionLink
              href="/peta-offline"
              className="min-h-[48px] px-6 rounded-full bg-alabaster text-ctaInk font-bold text-sm hover:bg-white transition-colors inline-flex items-center gap-2"
            >
              <span>Lihat {GPX_CATALOG.length} Peta Jalur</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </TransitionLink>
            <TransitionLink
              href="/unduh"
              className="min-h-[48px] px-5 rounded-full border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors inline-flex items-center"
            >
              <span>Unduh Aplikasi</span>
            </TransitionLink>
          </div>
        </div>
      </div>
    </section>
  );
}
