import { SITE_CONFIG } from '@/config/site';
import { GPX_CATALOG } from './gpx-catalog';
import { HIQEO_PLANS, type HiqeoPlanId } from './hiqeo-content';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

function price(id: HiqeoPlanId): string {
  return `Rp ${HIQEO_PLANS.find((plan) => plan.id === id)?.priceDisplay}`;
}

const TRAIL_COUNT = GPX_CATALOG.length;
const MOUNTAIN_COUNT = new Set(GPX_CATALOG.map((trail) => trail.mountain)).size;

/** Dipakai beranda, JSON-LD, dan llms-full.txt, jadi jawabannya hanya ditulis di sini. */
export const HIKER_FAQS: readonly FaqItem[] = [
  {
    id: 'tanpa-sinyal',
    question: 'Apakah Hiqeo bisa dipakai di gunung tanpa sinyal?',
    answer:
      'Bisa, asalkan peta gunungnya sudah diunduh sebelum berangkat. GPS ponsel menerima sinyal satelit langsung, tanpa kartu SIM atau paket data. Peta 2D, 3D, dan satelit, kompas, rekam jejak, serta panduan kembali ke jalur tetap bekerja di mode pesawat. Yang butuh internet: unduhan peta, prakiraan cuaca terbaru, dan siaran SOS radius 5 km.',
  },
  {
    id: 'keluar-jalur',
    question: 'Bagaimana cara kembali ke jalur saat tersesat?',
    answer:
      'Hiqeo membandingkan posisi GPS dengan jalur yang diunduh. Peringatan muncul setelah Anda berada lebih dari 40 meter dari jalur selama 5 detik, dan batas itu melebar saat akurasi GPS menurun. Panduan kembali lalu menunjukkan arah dan jarak ke jalur, atau menuntun balik lewat jejak rekaman Anda sendiri. Semuanya berjalan tanpa internet.',
  },
  {
    id: 'sos-offline',
    question: 'Apa yang terjadi saat SOS dipakai tanpa internet?',
    answer:
      'Hiqeo menyiapkan SMS untuk kontak darurat berisi koordinat GPS, elevasi, dan tautan peta. Layar SOS juga membuka panggilan ke 112 dan Basarnas 115. Keduanya tetap butuh sinyal seluler. Saat ponsel terhubung internet, peringatan ikut dikirim ke kontak darurat dan pengguna Hiqeo dalam radius sekitar 5 km. Fitur SOS gratis untuk semua akun.',
  },
  {
    id: 'plus-pelajar',
    question: 'Apa beda Hiqeo gratis, Hiqeo Plus, dan paket Pelajar?',
    answer: `Akun gratis mendapat rekam GPS, panduan kembali ke jalur, SOS, 1 peta offline aktif, dan 3 impor Strava. Starter (${price('starter')} untuk 3 hari, sekali bayar) menambah peta offline tanpa batas, cuaca per pos, dan estimasi waktu serta logistik. Pelajar (${price('pelajar')} per tahun) dan Tahunan (${price('tahunan')} per tahun) juga membuka analitik, rekap tahunan, dan fitur komunitas. Paket Pelajar diverifikasi lewat email sekolah atau kampus, atau foto kartu pelajar.`,
  },
  {
    id: 'unduh-apk',
    question: 'Bagaimana cara memasang APK Hiqeo di Android?',
    answer: `Unduh berkas APK ${SITE_CONFIG.androidApkVersion} (${SITE_CONFIG.androidApkSize}) dari halaman unduh hiqeo.com, buka berkasnya, lalu izinkan pemasangan dari browser saat Android memintanya. Setelah terpasang, masuk dengan akun Google dan unduh peta gunung tujuan lewat Wi-Fi. Hiqeo belum tersedia di Play Store, jadi pasang hanya APK dari tautan resmi ini dan matikan lagi izin sumber tidak dikenal.`,
  },
  {
    id: 'kompatibilitas-hp',
    question: 'HP apa yang bisa menjalankan Hiqeo?',
    answer: `Hiqeo berjalan di ponsel Android 8.0 ke atas dengan prosesor arm64 dan GPS. Berkas APK berukuran ${SITE_CONFIG.androidApkSize}. Siapkan juga ruang untuk peta: satu paket peta gunung bisa melebihi 100 MB karena memuat peta topografi, citra satelit, dan data medan 3D. Versi iPhone belum tersedia.`,
  },
  {
    id: 'aplikasi-lain',
    question: 'Apa beda Hiqeo dengan AllTrails, Gaia GPS, dan Strava?',
    answer: `Hiqeo hanya memuat gunung Indonesia: ${TRAIL_COUNT} jalur di ${MOUNTAIN_COUNT} gunung, dengan nama dan elevasi pos. Akun gratisnya sudah bisa menyimpan 1 peta offline. AllTrails, Gaia GPS, dan Strava mencakup lebih banyak negara, tetapi unduhan peta atau rute offline di ketiganya membutuhkan paket berbayar. Hiqeo juga menyediakan SOS ke 112 dan 115. Saat ini Hiqeo baru ada di Android.`,
  },
  {
    id: 'privasi-lokasi',
    question: 'Apakah lokasi saya dikirim terus-menerus ke server?',
    answer:
      'Tidak terus-menerus. Rekaman pendakian disimpan di ponsel dulu, lalu disinkronkan ke akun Anda saat ada internet. Selama aplikasi terbuka atau merekam, Hiqeo mengirim posisi terakhir paling sering tiap 10 menit supaya Anda bisa menerima SOS dari pendaki dalam radius 5 km. Koordinat juga dikirim saat Anda sendiri menggeser tombol SOS.',
  },
];
