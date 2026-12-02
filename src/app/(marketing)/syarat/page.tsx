import type { Metadata } from 'next';
import { SiteFooter } from '@/components/SiteFooter';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Syarat & Ketentuan | Hiqeo',
  description:
    'Ketentuan penggunaan aplikasi navigasi Hiqeo, batasan keselamatan pendakian lapangan, dan pengelolaan langganan Hiqeo Plus.',
};

export default function SyaratPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <section
        aria-labelledby="syarat-title"
        className="bg-obsidian micro-dot-grid pt-28 pb-20 sm:pt-32 sm:pb-24 px-5 sm:px-8"
      >
        <div className="max-w-[820px] mx-auto space-y-8">
          <header className="space-y-3 border-b border-white/10 pb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-alpineTeal">
              SYARAT &amp; KETENTUAN
            </p>
            <h1
              id="syarat-title"
              className="font-sans font-extrabold text-[32px] sm:text-[44px] leading-[1.08] tracking-[-0.03em] text-frost"
            >
              Ketentuan Penggunaan &amp; Keselamatan Lapangan
            </h1>
            <p className="text-xs font-mono text-slateMuted">Pembaruan terakhir: Desember 2026</p>
          </header>

          <div className="space-y-7 text-sm sm:text-[15px] text-slateMuted leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-sans font-bold text-lg text-frost">
                1. Alat Bantu Navigasi, Bukan Pengganti Prosedur Resmi
              </h2>
              <p>
                Hiqeo menyediakan peta topografi, rute GPX, estimasi waktu, dan informasi jalur
                sebagai alat bantu perencanaan serta navigasi. Hiqeo tidak menggantikan registrasi
                resmi basecamp/taman nasional, arahan petugas lapangan, perlengkapan pendakian
                standar, maupun keputusan keselamatan di gunung.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-sans font-bold text-lg text-frost">
                2. Keterbatasan Fitur SOS Hybrid
              </h2>
              <p>
                Pengiriman peringatan SOS ke sesama pengguna Hiqeo dalam radius 5 km membutuhkan
                koneksi internet perangkat. Saat tidak ada paket data, panggilan darurat bebas pulsa
                112 / Basarnas 115 dan pengiriman draf SMS GPS tetap bergantung pada ketersediaan
                jaringan seluler operator serta daya baterai perangkat.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-sans font-bold text-lg text-frost">
                3. Rilis Beta Android &amp; Langganan Hiqeo Plus
              </h2>
              <p>
                Rilis APK publik beta dapat menerima pembaruan berkala selama penyempurnaan menuju
                distribusi penuh di Play Store dan App Store. Paket Starter berlaku satu kali selama
                72 jam tanpa perpanjangan otomatis, sedangkan paket langganan tahunan mengikuti
                ketentuan penagihan toko aplikasi resmi atau verifikasi pelajar.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-sans font-bold text-lg text-frost">4. Pertanyaan Layanan</h2>
              <p>
                Untuk pelaporan masalah akun atau klarifikasi informasi jalur gunung, hubungi{' '}
                <a
                  href={`mailto:${SITE_CONFIG.contactEmail}`}
                  className="text-alpineTeal hover:text-frost underline underline-offset-4"
                >
                  {SITE_CONFIG.contactEmail}
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
