import type { Metadata } from 'next';
import { SiteFooter } from '@/components/SiteFooter';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi | Hiqeo',
  description:
    'Penjelasan bagaimana Hiqeo menangani data akun, rekaman GPS offline di perangkat, dan dokumen verifikasi pelajar.',
};

export default function PrivasiPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <section
        aria-labelledby="privasi-title"
        className="bg-obsidian micro-dot-grid pt-28 pb-20 sm:pt-32 sm:pb-24 px-5 sm:px-8"
      >
        <div className="max-w-[820px] mx-auto space-y-8">
          <header className="space-y-3 border-b border-white/10 pb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-alpineTeal">
              KEBIJAKAN PRIVASI
            </p>
            <h1
              id="privasi-title"
              className="font-sans font-extrabold text-[32px] sm:text-[44px] leading-[1.08] tracking-[-0.03em] text-frost"
            >
              Data perjalanan tetap di tangan Anda
            </h1>
            <p className="text-xs font-mono text-slateMuted">Pembaruan terakhir: Desember 2026</p>
          </header>

          <div className="space-y-7 text-sm sm:text-[15px] text-slateMuted leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-sans font-bold text-lg text-frost">
                1. Rekaman Lokasi &amp; Jejak GPS Offline
              </h2>
              <p>
                Saat Anda merekam pendakian di aplikasi Hiqeo, koordinat GPS, elevasi, dan waktu
                perjalanan disimpan secara lokal pada basis data SQLite di perangkat Anda. Hiqeo
                tidak melacak lokasi perangkat di latar belakang saat sesi tracking tidak aktif.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-sans font-bold text-lg text-frost">
                2. Fitur SOS Hybrid &amp; Sinkronisasi Akun
              </h2>
              <p>
                Koordinat Anda hanya dikirim ke server ketika Anda masuk dengan akun untuk
                mencadangkan riwayat pendakian atau ketika Anda secara sengaja menggeser slider SOS
                untuk mengirim peringatan ke sesama pengguna Hiqeo dalam radius 5 km dan kontak
                darurat Anda.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-sans font-bold text-lg text-frost">
                3. Akun, Verifikasi Mahasiswa &amp; Keamanan Log
              </h2>
              <p>
                Autentikasi Google/Apple dikelola melalui server otorisasi mandiri Hiqeo
                dengan verifikasi token resmi penyedia identitas. Foto KTM atau kartu
                pelajar untuk verifikasi Paket Mahasiswa disimpan di bucket privat yang hanya dapat
                diakses peninjau terotorisasi melalui tautan sementara. Pelaporan error aplikasi
                menggunakan pembersih otomatis agar token, kata sandi, dan isi pesan tidak tercatat.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-sans font-bold text-lg text-frost">4. Permintaan Hapus Data</h2>
              <p>
                Anda dapat mengajukan penghapusan akun beserta riwayat pendakian yang tersinkron di
                server kapan saja dengan menghubungi{' '}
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
