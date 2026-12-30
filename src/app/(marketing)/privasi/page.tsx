import type { Metadata } from 'next';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { LegalLayout, type LegalTocItem } from '@/components/legal/LegalLayout';
import {
  LegalCallout,
  LegalList,
  LegalParagraph,
  LegalSection,
  LegalSubSection,
  LegalTable,
} from '@/components/legal/LegalPrimitives';
import { LEGAL_CONFIG } from '@/lib/legal-config';

const PRIVACY_DESCRIPTION =
  'Kebijakan Privasi resmi Hiqeo yang dikelola PT. SOL INVICTUS TERRA sesuai UU PDP Indonesia, mencakup lokasi GPS offline, mode anonim, verifikasi pelajar, SOS darurat, sub-prosesor, dan penghapusan akun.';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi | Hiqeo',
  description: PRIVACY_DESCRIPTION,
  alternates: {
    canonical: `${LEGAL_CONFIG.websiteUrl}${LEGAL_CONFIG.routes.privacy}`,
  },
  openGraph: {
    title: 'Kebijakan Privasi | Hiqeo',
    description: PRIVACY_DESCRIPTION,
    url: `${LEGAL_CONFIG.websiteUrl}${LEGAL_CONFIG.routes.privacy}`,
    siteName: LEGAL_CONFIG.brandName,
    locale: 'id_ID',
    type: 'article',
  },
};

const TOC: readonly LegalTocItem[] = [
  { id: 'pendahuluan', number: '01', title: 'Pendahuluan & Ruang Lingkup' },
  { id: 'data-yang-dikumpulkan', number: '02', title: 'Data Pribadi yang Dikumpulkan' },
  { id: 'tujuan-dasar-hukum', number: '03', title: 'Tujuan & Dasar Hukum (UU PDP)' },
  { id: 'pembagian-data', number: '04', title: 'Pembagian Data & Sub-prosesor' },
  { id: 'keamanan-retensi', number: '05', title: 'Keamanan, Retensi & Hapus Akun' },
  { id: 'transfer-lintas-batas', number: '06', title: 'Transfer Data Lintas Batas' },
  { id: 'privasi-anak', number: '07', title: 'Privasi Anak dan Remaja' },
  { id: 'hak-subjek-data', number: '08', title: 'Hak Subjek Data (UU PDP)' },
  { id: 'kontak-perubahan', number: '09', title: 'Perubahan & Kontak Resmi' },
] as const;

const PROCESSING_MATRIX_ROWS = [
  [
    'Membuat akun, memvalidasi sesi masuk (Google, Apple, atau email), dan menyinkronkan profil serta status Hiqeo Plus antarperangkat.',
    'Data Akun dan Profil, pengenal autentikasi OAuth pihak ketiga, serta riwayat status paket langganan.',
    'Pelaksanaan Perjanjian (Pasal 20 ayat (2) huruf b UU PDP)',
  ],
  [
    'Menjalankan perekaman aktivitas mendaki, turun gunung, dan jogging, navigasi peta topografi offline, peringatan keluar jalur (> 50 m), fitur auto-complete jalur, serta penghitungan metrik (VAM, ACWR, elevasi, dan kalori).',
    'Data Lokasi Presisi, Lokasi Latar Belakang (selama sesi aktif), dan Data Aktivitas atau Metrik (.gpx, .tcx, .fit).',
    'Persetujuan Eksplisit izin lokasi perangkat dan Pelaksanaan Perjanjian',
  ],
  [
    'Mengirim dan menerima peringatan SOS Darurat radius 5 km serta meneruskan koordinat kejadian kepada Kontak Darurat maupun pengguna di sekitar lokasi (termasuk saat mode anonim jika izin lokasi dan notifikasi aktif).',
    'Koordinat GPS terkini atau terakhir yang valid, ID perangkat non-permanen, token FCM/APNs, dan Kontak Darurat SOS.',
    'Kepentingan Vital Subjek Data (Pasal 20 ayat (2) huruf d UU PDP) dan Persetujuan Eksplisit',
  ],
  [
    'Memeriksa kelayakan tarif Paket Pelajar/Mahasiswa melalui verifikasi email institusi atau peninjauan dokumen manual.',
    'Hash kriptografis email akademik, nama domain institusi, kode OTP sementara, dan unggahan foto KTM/kartu pelajar.',
    'Pelaksanaan Perjanjian dan Persetujuan Eksplisit saat pengajuan verifikasi',
  ],
  [
    'Memproses transaksi langganan Hiqeo Plus (Starter, Pelajar, Tahunan, Ultima), memulihkan pembelian, dan menjaga batas kuota gratis.',
    'Pengenal transaksi toko aplikasi atau penyedia pembayaran, status paket, dan ID perangkat non-permanen untuk kuota offline.',
    'Pelaksanaan Perjanjian dan Kepentingan Sah untuk pencegahan penyalahgunaan',
  ],
  [
    'Menampilkan kiriman Jejak, foto pendakian, komentar, grup komunitas, dan Leaderboard tahunan sesuai pengaturan privasi akun Anda.',
    'Konten yang Anda bagikan, nama tampilan atau username, foto profil, dan ringkasan metrik aktivitas.',
    'Pelaksanaan Perjanjian dan Persetujuan Pengguna',
  ],
  [
    'Menangani laporan bug dan moderasi komunitas, menjaga keamanan API, mencegah spoofing GPS, serta memantau stabilitas aplikasi dan situs web.',
    'Log server teknis, diagnostik error Sentry (tersaring otomatis), dan korespondensi dukungan pelanggan.',
    'Kepentingan Sah untuk keandalan, keamanan, dan integritas layanan (Pasal 20 ayat (2) huruf f UU PDP)',
  ],
  [
    'Memenuhi permintaan sah aparat penegak hukum, otoritas SAR resmi, atau kewajiban perpajakan dan pembukuan yang berlaku.',
    'Data transaksi, log autentikasi terkait, atau koordinat SOS yang dibutuhkan untuk penanganan darurat maupun perintah hukum.',
    'Kewajiban Hukum (Pasal 20 ayat (2) huruf c UU PDP)',
  ],
] as const;

const SUBPROCESSOR_ROWS = [
  [
    'Amazon Web Services (AWS)',
    'Infrastruktur server komputasi, API (api.hiqeo.com), serta basis data relasional untuk autentikasi, profil, komunitas, SOS, dan sinkronisasi jejak.',
    'Data akun, jejak tersinkron, data komunitas, status langganan, dan log permintaan API.',
  ],
  [
    'Cloudflare (R2 & CDN)',
    'Penyimpanan objek untuk foto Jejak, avatar, paket peta/GPX, bucket privat terpisah bagi dokumen verifikasi pelajar, serta perlindungan lalu lintas jaringan CDN.',
    'Media pengguna, dokumen verifikasi sementara (akses terbatas), dan metadata jaringan CDN.',
  ],
  [
    'Mapbox',
    'Penyediaan ubin peta topografi vektor dan satelit, kontur elevasi 2D/3D, serta pengelolaan unduhan paket peta offline di perangkat.',
    'Koordinat area peta (bounding box) yang diunduh dan telemetri SDK peta sesuai konfigurasi.',
  ],
  [
    'Firebase Cloud Messaging (Google LLC) & Apple APNs (Apple Inc.)',
    'Pengantaran notifikasi push ke perangkat Android dan iOS, termasuk penyebaran siaran peringatan SOS Darurat radius 5 km dan balasan komunitas.',
    'Token push perangkat (FCM/APNs) dan muatan pesan notifikasi terkait.',
  ],
  [
    'Resend',
    'Pengiriman email transaksional resmi, termasuk kode OTP verifikasi email akademik dan pemberitahuan penting akun.',
    'Alamat email tujuan untuk pengiriman pesan terkait serta status pengantaran email.',
  ],
  [
    'Sentry',
    'Pemantauan galat aplikasi mobile dan situs web (hiqeo.com) dengan penyaring otomatis (scrubSentryEvent) yang menghapus token, kata sandi, email, telepon, koordinat, dan isi obrolan.',
    'Jejak error (stack trace), versi aplikasi, tipe perangkat atau peramban, serta sesi diagnostik tersaring.',
  ],
  [
    'Open-Meteo',
    'Sumber prakiraan cuaca rute per pos dan puncak berdasarkan elevasi gunung yang sedang Anda buka.',
    'Koordinat geografis jalur atau pos gunung saja, tanpa mengirim nama, email, maupun identitas akun.',
  ],
  [
    'Google LLC, Apple Inc., & Penyedia Pembayaran Resmi',
    'Autentikasi masuk (Google Sign-In dan Sign in with Apple) serta validasi transaksi pembelian (Google Play Billing, Apple IAP, dan gerbang pembayaran resmi).',
    'Token identitas OAuth dan token verifikasi tanda terima transaksi (tanpa nomor kartu lengkap di server Hiqeo).',
  ],
] as const;

export default function PrivasiPage() {
  return (
    <LegalLayout
      activeDoc="privacy"
      title="Kebijakan Privasi Hiqeo"
      summary="Penjelasan resmi mengenai cara PT. SOL INVICTUS TERRA mengumpulkan, memakai, melindungi, dan menghapus Data Pribadi di ekosistem Hiqeo sesuai UU PDP Indonesia serta ketentuan toko aplikasi."
      toc={TOC}
      quickJump={{
        id: 'hapus-akun',
        label: 'Langsung ke Panduan Hapus Akun',
        tone: 'accent',
      }}
    >
      {/* 01. Pendahuluan & Ruang Lingkup */}
      <LegalSection id="pendahuluan" number="01" title="Pendahuluan & Ruang Lingkup">
        <LegalParagraph>
          Kebijakan Privasi ini berlaku bagi seluruh pengguna situs web{' '}
          <span className="font-mono text-frost">{LEGAL_CONFIG.websiteDomain}</span>, aplikasi
          seluler Hiqeo di Android dan iOS, antarmuka pemrograman aplikasi (API), fitur komunitas,
          serta saluran komunikasi resmi kami (selanjutnya disebut &ldquo;Layanan&rdquo;). Layanan
          tersebut dikelola oleh{' '}
          <strong className="text-frost">{LEGAL_CONFIG.legalEntity}</strong>, badan hukum pemilik
          merek <strong className="text-frost">{LEGAL_CONFIG.brandName}</strong> (&ldquo;Hiqeo&rdquo;
          atau &ldquo;kami&rdquo;).
        </LegalParagraph>
        <LegalParagraph>
          Berdasarkan Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Pelindungan Data
          Pribadi (&ldquo;UU PDP&rdquo;) dan Undang-Undang Informasi dan Transaksi Elektronik
          (&ldquo;UU ITE&rdquo;) beserta peraturan pelaksananya, {LEGAL_CONFIG.legalEntity} bertindak
          sebagai <strong className="text-frost">Pengendali Data Pribadi</strong> atas setiap
          pemrosesan Data Pribadi yang dijelaskan di halaman ini. Dokumen ini juga disusun agar
          pengguna maupun peninjau Google Play Store dan Apple App Store mendapat gambaran utuh
          mengenai praktik data Hiqeo.
        </LegalParagraph>
        <LegalParagraph>
          Saat Anda membuka situs web, memasang aplikasi, memakai navigasi dalam mode anonim, atau
          mendaftarkan akun, Anda mengakui telah membaca dan memahami Kebijakan Privasi ini. Jika
          Anda tidak menyetujui ketentuan di dalamnya, hentikan penggunaan Layanan atau sesuaikan
          izin akses aplikasi pada pengaturan perangkat Anda.
        </LegalParagraph>
      </LegalSection>

      {/* 02. Data Pribadi yang Dikumpulkan */}
      <LegalSection id="data-yang-dikumpulkan" number="02" title="Data Pribadi yang Dikumpulkan">
        <LegalParagraph>
          Hiqeo menerapkan prinsip pembatasan data: kami hanya memproses data yang diperlukan untuk
          menjalankan navigasi gunung offline, fitur keselamatan perjalanan, interaksi komunitas, dan
          pengelolaan langganan.
        </LegalParagraph>

        <LegalSubSection id="data-diberikan-langsung" title="2.1 Data yang Anda Berikan Langsung">
          <LegalList
            items={[
              <>
                <strong className="text-frost">Data Akun dan Profil:</strong> nama lengkap, nama
                pengguna (<span className="italic">username</span>), alamat email, kata sandi yang
                disimpan dalam bentuk <span className="italic">hash</span> kriptografis searah
                (bukan teks biasa), tanggal lahir ketika Anda mengisinya untuk kelengkapan profil
                atau validasi usia, serta foto profil maupun bingkai avatar pilihan Anda.
              </>,
              <>
                <strong className="text-frost">Data Verifikasi Pelajar dan Mahasiswa:</strong>{' '}
                alamat email akademik berdomain institusi pendidikan (misalnya{' '}
                <span className="font-mono text-frost">.ac.id</span> atau{' '}
                <span className="font-mono text-frost">.edu</span>) yang hanya disimpan pada server
                sebagai <span className="italic">hash</span> kriptografis, nama domain institusi,
                kode verifikasi OTP sementara, serta dokumen pendukung berupa foto Kartu Tanda
                Mahasiswa (KTM) atau kartu pelajar yang diunggah ke ruang penyimpanan (
                <span className="italic">bucket</span>) privat dengan akses terbatas bagi peninjau
                resmi melalui tautan bertanda tangan berdurasi singkat.
              </>,
              <>
                <strong className="text-frost">
                  Konten Buatan Pengguna (<span className="italic">User-Generated Content</span>):
                </strong>{' '}
                kiriman Jejak pendakian, foto rute, komentar, pesan di grup komunitas, catatan
                kondisi jalur, dan laporan moderasi yang Anda kirimkan di dalam platform.
              </>,
              <>
                <strong className="text-frost">Kontak Darurat SOS:</strong> nama dan nomor telepon
                kontak darurat yang Anda daftarkan agar dapat menerima siaran lokasi atau draf SMS
                koordinat GPS ketika fitur SOS dipicu.
              </>,
              <>
                <strong className="text-frost">Data Langganan dan Pembayaran:</strong> status paket
                aktif (<span className="font-mono text-frost">Free</span>,{' '}
                <span className="font-mono text-frost">Starter</span>,{' '}
                <span className="font-mono text-frost">Pelajar</span>,{' '}
                <span className="font-mono text-frost">Tahunan</span>, atau{' '}
                <span className="font-mono text-frost">Ultima</span>), pengenal validasi transaksi,
                dan tanggal berakhirnya masa aktif paket. Seluruh pembayaran diproses oleh Google Play
                Billing, Apple In-App Purchase (IAP), atau gerbang pembayaran resmi mitra kami.
                Hiqeo tidak mengumpulkan, memproses, maupun menyimpan nomor kartu kredit atau kartu
                debit lengkap serta kode CVV Anda.
              </>,
              <>
                <strong className="text-frost">Data Dukungan Pelanggan:</strong> isi email, laporan
                koreksi jalur, tangkapan layar, atau lampiran yang Anda kirim saat menghubungi{' '}
                <a
                  href={`mailto:${LEGAL_CONFIG.supportEmail}`}
                  className="text-frost hover:text-slateMuted underline underline-offset-4"
                >
                  {LEGAL_CONFIG.supportEmail}
                </a>{' '}
                atau{' '}
                <a
                  href={`mailto:${LEGAL_CONFIG.privacyEmail}`}
                  className="text-frost hover:text-slateMuted underline underline-offset-4"
                >
                  {LEGAL_CONFIG.privacyEmail}
                </a>
                .
              </>,
            ]}
          />
        </LegalSubSection>

        <LegalSubSection
          id="data-penggunaan-layanan"
          title="2.2 Data dari Penggunaan Layanan (Termasuk Data Spesifik)"
        >
          <LegalParagraph>
            Sebagian informasi di bawah ini termasuk Data Pribadi yang bersifat spesifik menurut
            Pasal 4 UU PDP atau izin sensitif sistem operasi Android dan iOS karena menyangkut posisi
            geografis serta aktivitas fisik pengguna di luar ruang:
          </LegalParagraph>
          <LegalList
            items={[
              <>
                <strong className="text-frost">
                  Data Lokasi Presisi dan Lokasi Latar Belakang (
                  <span className="italic">Background Location</span>):
                </strong>{' '}
                aplikasi membaca koordinat GPS presisi (lintang, bujur, elevasi, kecepatan, dan
                akurasi) ketika Anda menyalakan sesi perekaman mendaki, turun gunung, atau jogging,
                memakai navigasi peta offline, mengaktifkan peringatan keluar jalur (jarak deviasi di
                atas 50 meter), memakai fitur <span className="italic">auto-complete</span> jalur,
                maupun memicu SOS Darurat. Titik perjalanan direkam terlebih dahulu ke basis data
                SQLite di perangkat agar tetap bekerja saat ponsel berada di mode pesawat. Jika izin
                lokasi latar belakang Anda aktifkan, perekaman tetap berjalan saat layar ponsel
                terkunci selama sesi aktif atau pendengar siaga SOS dinyalakan. Hiqeo tidak melacak
                posisi di latar belakang ketika seluruh sesi perekaman berhenti dan siaga SOS tidak
                aktif.
              </>,
              <>
                <strong className="text-frost">Data Aktivitas dan Metrik Perjalanan:</strong> rute
                perjalanan, jarak tempuh, ketinggian puncak (mdpl), total tanjakan dan turunan,
                durasi bergerak, kecepatan dan <span className="italic">pace</span>, jumlah langkah
                bila sensor diizinkan, perkiraan kebutuhan air dan kalori, metrik VAM serta ACWR, dan
                berkas rute yang Anda unggah sendiri dalam format{' '}
                <span className="font-mono text-frost">.gpx</span>,{' '}
                <span className="font-mono text-frost">.tcx</span>, atau{' '}
                <span className="font-mono text-frost">.fit</span> (maksimal 20 MB per berkas).
              </>,
              <>
                <strong className="text-frost">
                  Data Perangkat dan Penggunaan Anonim (Tanpa Login):
                </strong>{' '}
                Anda dapat memakai navigasi dasar Hiqeo tanpa membuat atau masuk ke akun. Pada mode
                anonim ini, sistem memproses pengenal perangkat non-permanen, token notifikasi push
                (FCM/APNs), catatan kuota lokal (termasuk batas 1 paket peta offline aktif dan batas
                3 impor Strava pada paket gratis), serta koordinat lokasi perangkat jika Anda
                mengizinkan akses lokasi agar perangkat anonim Anda tetap dapat menerima siaran
                peringatan SOS Darurat radius 5 km di sekitar kejadian.
              </>,
              <>
                <strong className="text-frost">
                  Data Teknis, Log Server, dan Diagnostik Galat:
                </strong>{' '}
                model perangkat, versi sistem operasi, versi aplikasi, catatan kegagalan koneksi,
                serta laporan error melalui Sentry. Sebelum laporan dikirim ke Sentry, penyaring
                privasi otomatis (<span className="font-mono text-frost">scrubSentryEvent</span>)
                menghapus kata sandi, token sesi, token FCM, email, nomor telepon, koordinat GPS
                mentah, dan cuplikan isi pesan obrolan.
              </>,
              <>
                <strong className="text-frost">Cookie dan Penyimpanan Lokal Web:</strong> ketika
                membuka <span className="font-mono text-frost">{LEGAL_CONFIG.websiteDomain}</span>,
                peramban menyimpan cookie sesi terenkripsi jika Anda masuk akun serta konteks
                diagnostik error. Rincian daftarnya tersedia di{' '}
                <TransitionLink
                  href={LEGAL_CONFIG.routes.cookies}
                  className="text-frost hover:text-slateMuted underline underline-offset-4"
                >
                  Kebijakan Cookie
                </TransitionLink>
                .
              </>,
            ]}
          />
        </LegalSubSection>

        <LegalSubSection id="data-pihak-ketiga" title="2.3 Data yang Diperoleh dari Pihak Ketiga">
          <LegalList
            items={[
              <>
                <strong className="text-frost">Autentikasi Google dan Apple:</strong> jika Anda
                masuk memakai akun Google atau Apple, Hiqeo menerima alamat email, nama tampilan,
                pengenal unik penyedia (<span className="italic">OAuth subject ID</span>), serta
                foto profil bila tersedia sesuai cakupan izin (<span className="font-mono text-frost">scope</span>)
                yang Anda setujui pada layar penyedia identitas.
              </>,
              <>
                <strong className="text-frost">Impor Aktivitas Strava dan Berkas Eksternal:</strong>{' '}
                jika Anda menautkan akun Strava atau mengunggah berkas ekspor aktivitas dari layanan
                lain, Hiqeo hanya memproses metadata aktivitas (judul, jenis olahraga, jarak,
                elevasi, durasi, dan titik GPS) yang Anda pilih untuk diimpor ke riwayat pendakian.
              </>,
            ]}
          />
        </LegalSubSection>
      </LegalSection>

      {/* 03. Tabel Tujuan & Dasar Hukum Pemrosesan (UU PDP) */}
      <LegalSection
        id="tujuan-dasar-hukum"
        number="03"
        title="Tujuan Pemrosesan & Dasar Hukum (UU PDP)"
      >
        <LegalParagraph>
          Hiqeo memproses Data Pribadi berdasarkan dasar pemrosesan yang sah menurut Pasal 20 ayat
          (2) UU PDP, yakni pelaksanaan perjanjian, persetujuan eksplisit subjek data, kepentingan
          vital, kepentingan sah pengendali data, atau kewajiban hukum:
        </LegalParagraph>
        <LegalTable
          caption="Matriks Tujuan Pemrosesan Data Pribadi dan Dasar Hukum UU PDP di Hiqeo"
          headers={['Tujuan Pemrosesan', 'Kategori Data Pribadi', 'Dasar Hukum (UU PDP)']}
          rows={PROCESSING_MATRIX_ROWS}
          minWidthClass="min-w-[680px]"
        />
      </LegalSection>

      {/* 04. Pembagian & Pengungkapan Data Pribadi */}
      <LegalSection id="pembagian-data" number="04" title="Pembagian Data & Sub-prosesor">
        <LegalCallout
          variant="info"
          label="KOMITMEN TANPA PENJUALAN DATA"
          title="Hiqeo tidak menjual Data Pribadi Anda kepada siapa pun"
        >
          <p>
            Hiqeo tidak menjual, menyewakan, atau memperdagangkan Data Pribadi Anda kepada pialang
            data maupun jaringan iklan tertarget lintas situs. Aplikasi Hiqeo juga tidak membaca,
            mengunggah, ataupun menyinkronkan daftar kontak telepon perangkat Anda ke server kami.
          </p>
        </LegalCallout>

        <LegalSubSection id="visibilitas-sos" title="4.1 Visibilitas Komunitas & Penyebaran Sinyal SOS">
          <LegalList
            items={[
              <>
                <strong className="text-frost">Komunitas, Profil, dan Leaderboard:</strong> kiriman
                Jejak, foto, komentar, keikutsertaan grup komunitas, serta posisi Anda di Leaderboard
                dapat dilihat oleh pengguna Hiqeo lain sesuai pengaturan visibilitas dan aktivitas
                yang Anda bagikan. Rekaman GPS yang hanya tersimpan di perangkat atau belum
                dibagikan ke publik tidak ditayangkan ke pengguna lain.
              </>,
              <>
                <strong className="text-frost">Siaran Darurat SOS Hybrid:</strong> ketika Anda
                menggeser slider SOS saat perangkat terhubung ke internet, sistem meneruskan
                koordinat lokasi, waktu kejadian, dan informasi akun terkait kepada Kontak Darurat
                yang Anda daftarkan serta perangkat pengguna Hiqeo aktif (termasuk mode anonim) di
                radius 5 km dari titik kejadian untuk mempercepat respons pertolongan pertama.
              </>,
            ]}
          />
        </LegalSubSection>

        <LegalSubSection id="daftar-subprosesor" title="4.2 Mitra Pemroses Teknologi (Sub-prosesor)">
          <LegalParagraph>
            Untuk menjaga keandalan Layanan, Hiqeo bekerja sama dengan mitra infrastruktur dan
            layanan teknologi berikut berdasarkan perjanjian kerahasiaan serta pelindungan data:
          </LegalParagraph>
          <LegalTable
            caption="Daftar Mitra Teknologi dan Sub-prosesor Resmi Hiqeo"
            headers={['Mitra / Sub-prosesor', 'Peran Layanan dalam Hiqeo', 'Data yang Diproses']}
            rows={SUBPROCESSOR_ROWS}
            minWidthClass="min-w-[680px]"
          />
        </LegalSubSection>

        <LegalSubSection id="pengungkapan-hukum" title="4.3 Situasi Darurat SAR, Hukum & Korporasi">
          <LegalList
            items={[
              <>
                <strong className="text-frost">Keselamatan Jiwa dan Operasi SAR:</strong> Hiqeo dapat
                membagikan koordinat terakhir yang tercatat serta informasi relevan kepada otoritas
                pencarian dan pertolongan resmi (yaitu Basarnas, BPBD, pengelola taman nasional, atau
                petugas basecamp) jika dibutuhkan segera untuk merespons laporan orang hilang atau
                keadaan darurat di gunung.
              </>,
              <>
                <strong className="text-frost">Kepatuhan Hukum:</strong> kami dapat mengungkapkan data
                secara terbatas untuk memenuhi perintah pengadilan yang sah, panggilan hukum yang
                mengikat, atau permintaan resmi aparat penegak hukum di Indonesia.
              </>,
              <>
                <strong className="text-frost">Aksi Korporasi:</strong> jika di kemudian hari terjadi
                penggabungan usaha, akuisisi, restrukturisasi, atau pengalihan aset yang melibatkan{' '}
                {LEGAL_CONFIG.legalEntity}, kami akan memberi tahu pengguna terdampak terlebih dahulu
                sesuai Pasal 48 UU PDP sebelum Data Pribadi dialihkan ke pengendali baru dengan
                standar pelindungan yang setara.
              </>,
            ]}
          />
        </LegalSubSection>
      </LegalSection>

      {/* 05. Keamanan, Masa Penyimpanan & Penghapusan Akun */}
      <LegalSection
        id="keamanan-retensi"
        number="05"
        title="Keamanan Data, Retensi & Penghapusan Akun"
      >
        <LegalSubSection id="pengamanan-teknis" title="5.1 Pengamanan Teknis & Organisasi">
          <LegalParagraph>
            Hiqeo menerapkan pengamanan teknis dan organisasi untuk melindungi Data Pribadi dari
            akses tidak sah, kebocoran, perubahan, maupun pemusnahan tanpa izin:
          </LegalParagraph>
          <LegalList
            items={[
              'Seluruh pertukaran data antara aplikasi, situs web, dan API dienkripsi selama pengiriman memakai protokol HTTPS/TLS modern.',
              'Kata sandi akun dan alamat email akademik untuk verifikasi pelajar disimpan sebagai hash kriptografis searah.',
              'Cookie sesi autentikasi pada situs web dilindungi atribut HttpOnly, SameSite=Lax, serta Secure di lingkungan produksi.',
              'Dokumen foto KTM atau kartu pelajar ditempatkan pada penyimpanan privat dengan kendali akses berbasis peran, dan hanya dapat dibuka oleh peninjau berwenang melalui tautan bertanda tangan berdurasi terbatas.',
              'Jika terjadi kegagalan pelindungan Data Pribadi yang berdampak terhadap data Anda, kami wajib menyampaikan pemberitahuan tertulis kepada Anda dan otoritas terkait paling lambat 3 x 24 jam sesuai Pasal 46 UU PDP.',
            ]}
          />
        </LegalSubSection>

        <LegalSubSection id="masa-penyimpanan" title="5.2 Masa Penyimpanan (Retensi) Data">
          <LegalParagraph>
            Kami hanya menyimpan Data Pribadi selama akun Anda aktif atau selama dibutuhkan untuk
            memenuhi tujuan pemrosesan yang sah:
          </LegalParagraph>
          <LegalList
            items={[
              <>
                <strong className="text-frost">Data Akun, Profil, dan Riwayat Tersinkron:</strong>{' '}
                disimpan selama akun aktif hingga Anda menjalankan penghapusan akun atau mengajukan
                permintaan penghapusan kepada kami.
              </>,
              <>
                <strong className="text-frost">Data Verifikasi Pelajar/Mahasiswa:</strong> foto
                dokumen KTM hanya ditinjau untuk memverifikasi kelayakan tarif pelajar dan dibatasi
                masa simpannya setelah proses peninjauan atau masa manfaat verifikasi berakhir.
                Catatan status tarif tetap disimpan seperlunya untuk arsip riwayat langganan.
              </>,
              <>
                <strong className="text-frost">Data Lokal Perangkat (SQLite &amp; Cache Peta):</strong>{' '}
                tetap berada di penyimpanan ponsel selama aplikasi terpasang atau sampai Anda
                menghapus data aplikasi dan paket peta offline.
              </>,
              <>
                <strong className="text-frost">Log Keamanan dan Transaksi:</strong> catatan audit
                keamanan dan bukti transaksi langganan dapat disimpan lebih lama sesuai ketentuan
                perpajakan, pembukuan, dan pencegahan penipuan di Indonesia.
              </>,
            ]}
          />
        </LegalSubSection>

        <LegalCallout
          id="hapus-akun"
          variant="action"
          label="PENGHAPUSAN AKUN PERMANEN (GOOGLE PLAY DATA SAFETY)"
          title="Cara Menghapus Akun dan Data Hiqeo Anda"
        >
          <p>
            Anda dapat menghapus akun Hiqeo beserta data profil dan riwayat pendakian yang tersinkron
            di server kami kapan saja melalui salah satu dari dua jalur resmi berikut:
          </p>

          <div className="space-y-2 pt-1">
            <p className="font-semibold text-frost">
              Cara 1: Penghapusan Mandiri dari Dalam Aplikasi Hiqeo
            </p>
            <ol className="list-decimal pl-5 space-y-1.5 text-sm leading-relaxed text-slateMuted">
              <li>Buka aplikasi Hiqeo di perangkat Android atau iOS lalu pastikan Anda sudah masuk.</li>
              <li>
                Masuk ke halaman <strong className="text-frost">Akun</strong> melalui bar navigasi.
              </li>
              <li>
                Gulir ke bagian bawah pengaturan akun lalu ketuk tombol{' '}
                <strong className="text-frost">Hapus akun</strong>.
              </li>
              <li>
                Pada dialog konfirmasi, ketik kata <span className="font-mono text-frost">HAPUS</span>{' '}
                (atau tunggu hitungan mundur 5 detik), lalu tekan tombol konfirmasi penghapusan.
              </li>
            </ol>
          </div>

          <div className="space-y-2 pt-1">
            <p className="font-semibold text-frost">
              Cara 2: Permintaan Melalui Email (Jika Aplikasi Tidak Terpasang atau Terkendala Akses)
            </p>
            <p className="text-sm leading-relaxed text-slateMuted">
              Kirim email dari alamat email yang terdaftar pada akun Hiqeo Anda ke{' '}
              <a
                href={`mailto:${LEGAL_CONFIG.privacyEmail}?subject=Permintaan%20Penghapusan%20Akun%20Hiqeo`}
                className="text-frost hover:text-slateMuted underline underline-offset-4"
              >
                {LEGAL_CONFIG.privacyEmail}
              </a>{' '}
              dengan subjek <span className="font-mono text-frost">Permintaan Penghapusan Akun Hiqeo</span>{' '}
              serta sertakan username atau metode login (Google/Apple) agar kami dapat memverifikasi
              kepemilikan akun sebelum mengeksekusi penghapusan.
            </p>
          </div>

          <div className="rounded-xl bg-surface border border-white/12 p-4 space-y-1.5 text-sm text-slateMuted">
            <p className="font-semibold text-frost">
              Estimasi Pembersihan Permanen: {LEGAL_CONFIG.accountPurgeWindow}
            </p>
            <p className="leading-relaxed">
              Begitu dikonfirmasi, sesi Anda langsung diputus dan akun dinonaktifkan dari layanan
              aktif. Data akun, jejak tersinkron, foto, serta salinan cadangan terenkripsi akan
              dihapus permanen dari sistem produksi dan cadangan dalam waktu{' '}
              <strong className="text-frost">{LEGAL_CONFIG.accountPurgeWindow}</strong>, kecuali
              catatan transaksi keuangan atau audit hukum yang wajib disimpan sementara menurut
              peraturan perundang-undangan Indonesia. Penghapusan akun Hiqeo tidak membatalkan
              otomatis tagihan langganan toko aplikasi, sehingga penghentian langganan berulang harus
              dilakukan langsung melalui Google Play Store atau Apple App Store.
            </p>
          </div>

          <div className="pt-1 flex flex-wrap gap-3">
            <a
              href={`mailto:${LEGAL_CONFIG.privacyEmail}?subject=Permintaan%20Penghapusan%20Akun%20Hiqeo`}
              className="min-h-[44px] px-5 rounded-xl bg-alabaster hover:bg-alabaster/90 text-ctaInk text-sm font-bold inline-flex items-center transition-colors"
            >
              Ajukan Hapus Akun via Email
            </a>
          </div>
        </LegalCallout>
      </LegalSection>

      {/* 06. Transfer Data Lintas Batas */}
      <LegalSection id="transfer-lintas-batas" number="06" title="Transfer Data Lintas Batas">
        <LegalParagraph>
          Infrastruktur komputasi awan dan mitra teknologi yang dipakai Hiqeo (yaitu AWS,
          Cloudflare, Mapbox, Google/FCM, Apple, Resend, dan Sentry) dapat mengoperasikan pusat data
          di luar wilayah Republik Indonesia, termasuk kawasan Asia Pasifik, Amerika Serikat, atau
          wilayah operasional sub-prosesor lainnya.
        </LegalParagraph>
        <LegalParagraph>
          Setiap pengiriman Data Pribadi ke luar Indonesia mengikuti ketentuan Pasal 56 UU PDP dengan
          memastikan negara tujuan maupun penyedia penerima menerapkan standar pelindungan data yang
          setara atau lebih tinggi melalui enkripsi data, kontrol akses terukur, serta perjanjian
          pemrosesan data tertulis yang mengikat.
        </LegalParagraph>
      </LegalSection>

      {/* 07. Privasi Anak dan Remaja */}
      <LegalSection id="privasi-anak" number="07" title="Privasi Anak dan Remaja">
        <LegalParagraph>
          Layanan Hiqeo tidak ditujukan bagi anak di bawah usia 13 tahun, dan kami tidak mengumpulkan
          Data Pribadi dari siapa pun di bawah batas usia tersebut.
        </LegalParagraph>
        <LegalParagraph>
          Pengguna berusia 13 tahun hingga di bawah 18 tahun hanya dapat mendaftarkan akun, memakai
          pelacakan lokasi, mengunggah verifikasi pelajar, atau berinteraksi di komunitas dengan
          pengetahuan, persetujuan, dan pengawasan orang tua atau wali yang sah sesuai Pasal 25 UU
          PDP. Jika Anda selaku orang tua atau wali mengetahui anak di bawah usia ketentuan
          mengirimkan Data Pribadi tanpa izin, silakan hubungi{' '}
          <a
            href={`mailto:${LEGAL_CONFIG.privacyEmail}`}
            className="text-frost hover:text-slateMuted underline underline-offset-4"
          >
            {LEGAL_CONFIG.privacyEmail}
          </a>{' '}
          agar kami segera menonaktifkan akun dan menghapus data terkait.
        </LegalParagraph>
      </LegalSection>

      {/* 08. Hak Subjek Data Pribadi (UU PDP) */}
      <LegalSection id="hak-subjek-data" number="08" title="Hak Subjek Data Pribadi (UU PDP)">
        <LegalParagraph>
          Berdasarkan Bab IV UU PDP, Anda sebagai Subjek Data Pribadi berhak mengajukan permohonan
          resmi atas Data Pribadi Anda yang dikelola oleh {LEGAL_CONFIG.legalEntity}:
        </LegalParagraph>
        <LegalList
          items={[
            <>
              <strong className="text-frost">Hak Memperoleh Informasi:</strong> mengetahui identitas
              pengendali data, dasar kepentingan hukum, tujuan pemrosesan, serta akuntabilitas
              pengelolaannya.
            </>,
            <>
              <strong className="text-frost">Hak Akses &amp; Portabilitas Data:</strong> meminta akses
              dan salinan Data Pribadi Anda, termasuk mengunduh data jejak aktivitas dalam format
              yang lazim digunakan dan dapat dibaca mesin.
            </>,
            <>
              <strong className="text-frost">Hak Perbaikan dan Pembaruan:</strong> melengkapi,
              memperbarui, atau membetulkan kesalahan maupun ketidakakuratan data di profil Anda.
            </>,
            <>
              <strong className="text-frost">Hak Penghapusan dan Pengakhiran Pemrosesan:</strong>{' '}
              mengakhiri pemrosesan, menghapus, atau memusnahkan Data Pribadi melalui fitur hapus
              akun di aplikasi maupun permohonan resmi ke email privasi.
            </>,
            <>
              <strong className="text-frost">Hak Menarik Persetujuan:</strong> mencabut izin akses
              lokasi, notifikasi, atau persetujuan lain kapan saja lewat pengaturan perangkat maupun
              dengan memutus integrasi pihak ketiga (seperti Strava), tanpa mengurangi keabsahan
              pemrosesan sebelum pencabutan dilakukan.
            </>,
            <>
              <strong className="text-frost">Hak Pembatasan dan Keberatan:</strong> meminta penundaan
              atau pembatasan pemrosesan yang tidak proporsional, serta mengajukan keberatan atas
              pengambilan keputusan otomatis yang menimbulkan akibat hukum atau dampak signifikan.
            </>,
            <>
              <strong className="text-frost">Hak Mengajukan Pengaduan:</strong> menyampaikan keluhan
              kepada lembaga penyelenggara pelindungan data pribadi yang berwenang di Republik
              Indonesia jika hak Anda tidak dipenuhi sesuai peraturan yang berlaku.
            </>,
          ]}
        />
        <LegalParagraph>
          Untuk melindungi keamanan akun, kami memverifikasi identitas pemohon melalui alamat email
          terdaftar atau sesi akun yang aktif. Hiqeo menargetkan tanggapan awal serta pemenuhan
          permohonan paling lambat <strong className="text-frost">{LEGAL_CONFIG.responseTarget}</strong>{' '}
          sejak verifikasi diterima. Bagi permohonan yang bersifat teknis kompleks atau mencakup arsip
          lintas sistem, batas penyelesaian dapat diperpanjang maksimal hingga{' '}
          <strong className="text-frost">{LEGAL_CONFIG.complexRequestWindow}</strong> disertai
          pemberitahuan tertulis kepada pemohon.
        </LegalParagraph>
      </LegalSection>

      {/* 09. Tautan Pihak Ketiga, Perubahan Kebijakan & Kontak Resmi */}
      <LegalSection
        id="kontak-perubahan"
        number="09"
        title="Tautan Eksternal, Perubahan Kebijakan & Kontak"
      >
        <LegalParagraph>
          Layanan Hiqeo dapat memuat tautan ke situs atau aplikasi pihak ketiga, termasuk Google Play
          Store, Apple App Store, portal Strava, maupun saluran layanan darurat nasional. Kebijakan
          Privasi ini tidak mengatur praktik privasi pengelola layanan eksternal tersebut; tinjau
          kebijakan privasi masing-masing layanan sebelum menyerahkan data tambahan.
        </LegalParagraph>
        <LegalParagraph>
          Kami dapat memperbarui Kebijakan Privasi ini sewaktu-waktu seiring pembaruan fitur,
          perubahan infrastruktur, atau penyesuaian regulasi di Indonesia. Tanggal berlaku efektif
          dan pembaruan terakhir selalu tertera di bagian atas halaman ini, dan perubahan material
          akan kami sampaikan melalui aplikasi maupun email terdaftar sebelum berlaku.
        </LegalParagraph>
        <LegalParagraph>
          Pertanyaan, permintaan hak Subjek Data Pribadi, atau laporan terkait privasi dapat
          diajukan kepada Pengendali Data Pribadi melalui:
        </LegalParagraph>
        <div className="rounded-xl bg-surface border border-white/12 p-5 space-y-2 text-sm text-slateMuted">
          <p>
            <strong className="text-frost">Entitas Pengelola:</strong> {LEGAL_CONFIG.legalEntity}
          </p>
          <p>
            <strong className="text-frost">Alamat Korespondensi:</strong>{' '}
            {LEGAL_CONFIG.legalAddress}
          </p>
          <p>
            <strong className="text-frost">Email Privasi &amp; Data PDP:</strong>{' '}
            <a
              href={`mailto:${LEGAL_CONFIG.privacyEmail}`}
              className="text-frost hover:text-slateMuted underline underline-offset-4"
            >
              {LEGAL_CONFIG.privacyEmail}
            </a>
          </p>
          <p>
            <strong className="text-frost">Email Dukungan Umum:</strong>{' '}
            <a
              href={`mailto:${LEGAL_CONFIG.supportEmail}`}
              className="text-frost hover:text-slateMuted underline underline-offset-4"
            >
              {LEGAL_CONFIG.supportEmail}
            </a>
          </p>
        </div>
      </LegalSection>
    </LegalLayout>
  );
}
