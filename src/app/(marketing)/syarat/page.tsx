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

const TERMS_DESCRIPTION =
  'Syarat & Ketentuan resmi Hiqeo dari PT. SOL INVICTUS TERRA: kelayakan usia, mode anonim, peringatan keselamatan pendakian dan batasan SOS Hybrid, paket Hiqeo Plus, integritas Leaderboard, serta hukum Republik Indonesia.';

export const metadata: Metadata = {
  title: 'Syarat & Ketentuan | Hiqeo',
  description: TERMS_DESCRIPTION,
  alternates: {
    canonical: `${LEGAL_CONFIG.websiteUrl}${LEGAL_CONFIG.routes.terms}`,
  },
  openGraph: {
    title: 'Syarat & Ketentuan | Hiqeo',
    description: TERMS_DESCRIPTION,
    url: `${LEGAL_CONFIG.websiteUrl}${LEGAL_CONFIG.routes.terms}`,
    siteName: LEGAL_CONFIG.brandName,
    locale: 'id_ID',
    type: 'article',
  },
};

const TOC: readonly LegalTocItem[] = [
  { id: 'penerimaan-syarat', number: '01', title: 'Penerimaan Syarat & Kelayakan Usia' },
  { id: 'akun-anonim', number: '02', title: 'Akun, Keamanan & Mode Anonim' },
  { id: 'peringatan-keselamatan', number: '03', title: 'Keselamatan Lapangan & Batasan SOS' },
  { id: 'langganan-hiqeo-plus', number: '04', title: 'Paket Hiqeo Plus & Verifikasi Pelajar' },
  { id: 'konten-komunitas', number: '05', title: 'Konten Pengguna & Integritas Leaderboard' },
  { id: 'impor-pihak-ketiga', number: '06', title: 'Impor Strava & Berkas Aktivitas' },
  { id: 'kekayaan-intelektual', number: '07', title: 'Hak Kekayaan Intelektual' },
  { id: 'batasan-tanggung-jawab', number: '08', title: 'Penafian & Batasan Tanggung Jawab' },
  { id: 'hukum-berlaku', number: '09', title: 'Penghentian, Hukum & Sengketa' },
] as const;

const PLAN_QUOTA_ROWS = [
  [
    'Hiqeo Free',
    'Rp0 / selamanya',
    'Maksimal 1 peta offline aktif dan batas 3 kali impor aktivitas Strava.',
    'Navigasi peta jalur offline, rekam tracking GPS lokal, Backtracking jalur, serta SOS Hybrid radius 5 km dan panggilan 112/115.',
  ],
  [
    'Hiqeo Plus Starter (Tiket 1x Naik)',
    'Rp7.900 / 72 jam',
    'Pembelian satu kali untuk 3 hari penuh tanpa perpanjangan otomatis.',
    'Unduhan peta offline tanpa batas kuota paket gratis selama masa aktif, prakiraan cuaca rute per pos dan puncak, estimasi waktu Naismith & Tobler, serta logistik air dan kalori.',
  ],
  [
    'Hiqeo Plus Pelajar / Mahasiswa',
    'Rp79.000 / tahun',
    'Wajib lulus verifikasi email akademik resmi atau kartu pelajar/KTM aktif.',
    'Seluruh fitur Hiqeo Plus lengkap: unduhan peta offline tanpa batas kuota paket gratis, cuaca per pos, estimasi logistik, analitik VAM & ACWR, rekap tahunan, komunitas, dan bingkai profil eksklusif.',
  ],
  [
    'Hiqeo Plus Tahunan',
    'Rp149.000 / tahun',
    'Langganan 1 tahun penuh bagi pengguna umum melalui toko aplikasi.',
    'Seluruh fitur Hiqeo Plus lengkap sebagaimana tercantum pada paket tahunan, termasuk impor aktivitas dan sinkronisasi penuh.',
  ],
  [
    'Hiqeo Ultima / Founding',
    'Seumur hidup (Lifetime)',
    'Diberikan khusus sesuai penawaran Founding atau Ultima yang berlaku.',
    'Akses penuh seluruh fitur Hiqeo Plus sepanjang siklus masa hidup layanan sesuai ketentuan hak Ultima.',
  ],
] as const;

export default function SyaratPage() {
  return (
    <LegalLayout
      activeDoc="terms"
      title="Syarat & Ketentuan Penggunaan Hiqeo"
      summary="Ketentuan penggunaan platform Hiqeo yang dikelola oleh PT. SOL INVICTUS TERRA, meliputi kelayakan usia, peringatan keselamatan pendakian, batasan fitur SOS, langganan Hiqeo Plus, dan aturan komunitas."
      toc={TOC}
      quickJump={{
        id: 'peringatan-keselamatan',
        label: 'Baca Peringatan Keselamatan & SOS',
        tone: 'danger',
      }}
    >
      {/* 01. Penerimaan Syarat & Kelayakan Usia */}
      <LegalSection
        id="penerimaan-syarat"
        number="01"
        title="Penerimaan Syarat, Definisi & Kelayakan Usia"
      >
        <LegalParagraph>
          Syarat &amp; Ketentuan ini (&ldquo;Syarat&rdquo;) merupakan perjanjian hukum yang mengikat
          antara Anda (&ldquo;Pengguna&rdquo;) dan{' '}
          <strong className="text-frost">{LEGAL_CONFIG.legalEntity}</strong>, perseroan pengelola
          merek <strong className="text-frost">{LEGAL_CONFIG.brandName}</strong> (&ldquo;Hiqeo&rdquo;
          atau &ldquo;kami&rdquo;), terkait penggunaan situs web{' '}
          <span className="font-mono text-frost">{LEGAL_CONFIG.websiteDomain}</span>, aplikasi
          seluler Android (termasuk rilis publik beta APK maupun Google Play Store) dan iOS, API,
          serta seluruh fitur pendukungnya (&ldquo;Layanan&rdquo;).
        </LegalParagraph>
        <LegalParagraph>
          Dengan membuka situs web, memasang aplikasi, masuk memakai akun, atau memakai navigasi
          dalam mode anonim, Anda menyatakan telah membaca, memahami, dan menyetujui untuk terikat
          pada Syarat ini bersama{' '}
          <TransitionLink
            href={LEGAL_CONFIG.routes.privacy}
            className="text-alpineTeal hover:text-frost underline underline-offset-4"
          >
            Kebijakan Privasi
          </TransitionLink>{' '}
          dan{' '}
          <TransitionLink
            href={LEGAL_CONFIG.routes.cookies}
            className="text-alpineTeal hover:text-frost underline underline-offset-4"
          >
            Kebijakan Cookie
          </TransitionLink>
          .
        </LegalParagraph>
        <LegalList
          items={[
            <>
              <strong className="text-frost">Batas Usia Minimal (13 Tahun):</strong> Layanan Hiqeo
              hanya diperuntukkan bagi individu berusia minimal 13 tahun. Jika usia Anda belum
              mencapai 13 tahun, Anda dilarang mendaftarkan akun atau menggunakan Layanan.
            </>,
            <>
              <strong className="text-frost">Persetujuan Orang Tua atau Wali (Di Bawah 18 Tahun):</strong>{' '}
              pengguna berusia 13 tahun hingga di bawah 18 tahun (atau belum cakap hukum menurut
              hukum Indonesia) hanya boleh memakai Layanan dengan pengetahuan, persetujuan, dan
              pengawasan orang tua atau wali yang sah. Orang tua atau wali bertanggung jawab penuh
              atas kepatuhan pengguna di bawah umur terhadap Syarat ini, termasuk transaksi
              pembelian maupun keselamatan aktivitas luar ruang.
            </>,
          ]}
        />
      </LegalSection>

      {/* 02. Akun, Keamanan & Penggunaan Anonim */}
      <LegalSection id="akun-anonim" number="02" title="Akun, Keamanan & Penggunaan Anonim">
        <LegalSubSection id="keamanan-akun" title="2.1 Keamanan Akun dan Larangan Penyalahgunaan">
          <LegalParagraph>
            Anda bertanggung jawab menjaga kerahasiaan akses akun Google, Apple, maupun email dan kata
            sandi yang terhubung dengan profil Hiqeo Anda, berikut seluruh aktivitas yang berlangsung
            di dalamnya. Segera hubungi kami di{' '}
            <a
              href={`mailto:${LEGAL_CONFIG.supportEmail}`}
              className="text-alpineTeal hover:text-frost underline underline-offset-4"
            >
              {LEGAL_CONFIG.supportEmail}
            </a>{' '}
            jika Anda menduga ada akses tanpa izin pada akun Anda.
          </LegalParagraph>
          <LegalParagraph>
            Pengguna dilarang menyewakan atau membagi satu akun berbayar untuk kepentingan komersial,
            memperjualbelikan akun, maupun membuat akun ganda berulang kali untuk mengakali batas
            kuota peta offline atau impor Strava pada paket gratis.
          </LegalParagraph>
        </LegalSubSection>

        <LegalSubSection id="ketentuan-mode-anonim" title="2.2 Ketentuan Penggunaan Mode Anonim">
          <LegalParagraph>
            Hiqeo memungkinkan penggunaan aplikasi tanpa login (mode anonim) untuk navigasi dasar
            dan keselamatan perjalanan. Pemakaian mode anonim mengikuti ketentuan berikut:
          </LegalParagraph>
          <LegalList
            items={[
              'Pengguna anonim mendapat batas kuota setara paket Hiqeo Free, yaitu maksimal 1 paket peta offline aktif dalam satu waktu dan batas maksimal 3 kali impor aktivitas Strava.',
              'Riwayat rekaman GPS, statistik perjalanan, dan peta offline dalam mode anonim hanya tersimpan di memori perangkat Anda dan tidak dicadangkan ke cloud Hiqeo. Kehilangan ponsel, pembersihan cache aplikasi, atau penghapusan aplikasi akan menghapus riwayat lokal tersebut.',
              'Jika Anda mengaktifkan izin lokasi dan notifikasi pada mode anonim, perangkat Anda dapat tetap menerima siaran peringatan SOS Darurat dari pendaki lain di radius 5 km demi keselamatan bersama.',
            ]}
          />
        </LegalSubSection>
      </LegalSection>

      {/* 03. Peringatan Keselamatan Lapangan, Navigasi Offline & Batasan SOS */}
      <LegalSection
        id="peringatan-keselamatan"
        number="03"
        title="Peringatan Keselamatan Lapangan, Navigasi Offline & SOS"
      >
        <LegalCallout
          variant="danger"
          label="PERINGATAN KESELAMATAN KRITIS (WAJIB DIBACA)"
          title="Pendakian Gunung Mengandung Risiko Tinggi & Batasan Fitur SOS"
        >
          <p>
            Kegiatan mendaki gunung, menjelajah hutan, lari lintas alam, dan olahraga luar ruang
            mengandung risiko nyata yang dapat berakibat fatal, termasuk tersesat, hipotermia,
            cedera berat, hingga kematian. Dengan menggunakan Hiqeo, Anda memahami dan menanggung
            sendiri sepenuhnya risiko keselamatan tersebut (
            <span className="italic">assumption of risk</span>).
          </p>

          <div className="space-y-2 pt-1">
            <p className="font-bold text-frost">
              A. Peta, GPX, Cuaca &amp; Estimasi Hanyalah Alat Bantu (Bukan Pengganti Prosedur Resmi)
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed text-[#E2E8F0]">
              <li>
                Peta topografi offline, jalur GPX, peringatan keluar jalur, prakiraan cuaca per
                pos/puncak, serta perhitungan estimasi waktu tempuh dan logistik air/kalori bersifat{' '}
                <strong className="text-frost">alat bantu navigasi dan perencanaan</strong>.
              </li>
              <li>
                Hiqeo tidak menggantikan peta cetak tahan air dan kompas manual, pemandu lapangan
                berlisensi, registrasi resmi simaksi beserta arahan pengelola taman nasional, petugas
                basecamp, atau instansi kehutanan setempat, maupun keputusan keselamatan Anda sendiri
                di lapangan.
              </li>
              <li>
                Kondisi alam (tanah longsor, pohon tumbang, jembatan putus, badai, kabut tebal,
                penutupan jalur mendadak, maupun aktivitas vulkanik) dapat berubah seketika sehingga
                berbeda dari data peta atau prakiraan cuaca digital.
              </li>
            </ul>
          </div>

          <div className="space-y-2 pt-1">
            <p className="font-bold text-frost">
              B. Keterbatasan Teknis Fitur SOS Hybrid (Bukan Layanan Penyelamatan Resmi)
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed text-[#E2E8F0]">
              <li>
                Siaran notifikasi SOS ke sesama pengguna Hiqeo dalam radius 5 km serta penerusan
                peringatan ke Kontak Darurat melalui server bergantung sepenuhnya pada sambungan
                internet perangkat, izin lokasi dan notifikasi yang aktif, daya baterai, akurasi
                sinyal satelit GPS, serta keberadaan pengguna Hiqeo lain di sekitar titik kejadian.
              </li>
              <li>
                Saat offline tanpa kuota data, tombol pintasan panggilan bebas pulsa{' '}
                <strong className="text-frost">112</strong>,{' '}
                <strong className="text-frost">Basarnas 115</strong>, dan pembuatan draf SMS
                koordinat GPS tetap bergantung penuh pada jangkauan sinyal seluler operator
                telekomunikasi Anda dan daya baterai perangkat.
              </li>
              <li>
                <strong className="text-frost">
                  Hiqeo bukan badan pencarian dan pertolongan resmi (seperti Basarnas, BPBD, atau
                  tim SAR)
                </strong>{' '}
                dan tidak menjamin bahwa pesan SOS akan selalu terkirim, terbaca tepat waktu, atau
                memastikan bantuan fisik tiba di lokasi Anda. Tetap jalankan prosedur keselamatan
                pendakian standar, laporkan rencana perjalanan ke keluarga atau pos resmi, dan bawa
                perlengkapan bertahan hidup yang memadai.
              </li>
            </ul>
          </div>
        </LegalCallout>
      </LegalSection>

      {/* 04. Paket Langganan Hiqeo Plus, Kuota & Verifikasi Pelajar/Mahasiswa */}
      <LegalSection
        id="langganan-hiqeo-plus"
        number="04"
        title="Paket Langganan Hiqeo Plus, Kuota & Verifikasi Pelajar"
      >
        <LegalParagraph>
          Fitur keselamatan inti dan navigasi dasar di Hiqeo tersedia gratis. Untuk kebutuhan
          perencanaan lanjutan, Hiqeo menawarkan beberapa paket berlangganan beserta batas kuotanya:
        </LegalParagraph>
        <LegalTable
          caption="Rincian Paket Layanan, Harga Resmi, Kuota, dan Cakupan Fitur Hiqeo"
          headers={['Paket', 'Harga & Durasi', 'Kuota & Ketentuan Khusus', 'Cakupan Fitur Utama']}
          rows={PLAN_QUOTA_ROWS}
          minWidthClass="min-w-[700px]"
        />

        <LegalSubSection id="pembayaran-refund" title="4.1 Penagihan, Perpanjangan & Pengembalian Dana">
          <LegalList
            items={[
              <>
                <strong className="text-frost">Prosesor Pembayaran Resmi:</strong> transaksi paket
                berbayar diproses melalui Google Play Billing, Apple In-App Purchase (IAP), atau
                gerbang pembayaran resmi yang bermitra dengan kami. Tarif paket dapat berubah
                sewaktu-waktu dengan pemberitahuan sebelum siklus tagihan berikutnya.
              </>,
              <>
                <strong className="text-frost">Perpanjangan Otomatis &amp; Pembatalan:</strong> paket{' '}
                <strong className="text-frost">Starter (72 jam)</strong> bersifat pembelian satu
                kali tanpa perpanjangan otomatis. Paket langganan tahunan dari toko aplikasi
                diperpanjang otomatis kecuali Anda membatalkannya lewat pengaturan langganan Google
                Play Store atau Apple App Store paling lambat 24 jam sebelum periode berjalan
                berakhir.
              </>,
              <>
                <strong className="text-frost">Kebijakan Pengembalian Dana (Refund):</strong>{' '}
                permintaan pengembalian dana atas transaksi di Google Play atau Apple App Store
                mengikuti ketentuan serta proses peninjauan toko aplikasi terkait dan peraturan
                perlindungan konsumen di Indonesia.
              </>,
            ]}
          />
        </LegalSubSection>

        <LegalSubSection
          id="anti-penyalahgunaan-pelajar"
          title="4.2 Ketentuan Khusus & Anti-Penyalahgunaan Verifikasi Pelajar"
        >
          <LegalParagraph>
            Tarif khusus Paket Pelajar/Mahasiswa disediakan bagi pelajar sekolah menengah dan
            mahasiswa aktif yang dibuktikan melalui verifikasi OTP email akademik berdomain resmi
            atau unggahan foto Kartu Tanda Mahasiswa (KTM) / kartu pelajar asli milik sendiri.
          </LegalParagraph>
          <LegalParagraph>
            Rekayasa dokumen, perubahan tanggal berlaku kartu, pemakaian identitas orang lain, maupun
            pengajuan palsu melanggar Syarat ini. Hiqeo berhak menolak pengajuan, mencabut status
            dan manfaat Hiqeo Plus Pelajar langsung tanpa pengembalian dana, serta menangguhkan
            akun yang terlibat.
          </LegalParagraph>
        </LegalSubSection>
      </LegalSection>

      {/* 05. Konten Buatan Pengguna, Komunitas & Integritas Leaderboard */}
      <LegalSection
        id="konten-komunitas"
        number="05"
        title="Konten Pengguna, Komunitas & Integritas Leaderboard"
      >
        <LegalSubSection id="kepemilikan-lisensi" title="5.1 Hak Kepemilikan dan Lisensi Terbatas">
          <LegalParagraph>
            Anda tetap memegang hak kepemilikan atas foto, kiriman Jejak, komentar, ulasan jalur,
            serta pesan komunitas yang Anda unggah (&ldquo;Konten Pengguna&rdquo;). Saat
            memublikasikan Konten Pengguna pada ruang sosial atau jalur publik Layanan, Anda memberi{' '}
            {LEGAL_CONFIG.legalEntity} dan Hiqeo lisensi non-eksklusif serta bebas royalti selama
            konten tersebut ditayangkan untuk menyimpan, memproses secara teknis, menampilkan kepada
            pengguna lain, dan memelihara arsip komunitas di dalam Layanan.
          </LegalParagraph>
        </LegalSubSection>

        <LegalSubSection id="larangan-perilaku" title="5.2 Larangan Keras & Integritas Leaderboard">
          <LegalParagraph>
            Demi keamanan sesama pendaki dan keadilan kompetisi komunitas, Pengguna dilarang:
          </LegalParagraph>
          <LegalList
            items={[
              'Mengunggah ujaran kebencian, pelecehan, ancaman, materi pornografi, diskriminasi SARA, atau pelanggaran hak cipta dan privasi pihak lain.',
              'Mengirim spam, promosi komersial tanpa izin tertulis, tautan phishing, maupun penipuan.',
              'Menyebarkan kabar bohong mengenai status buka/tutup jalur, bahaya lapangan, atau laporan palsu di dalam komunitas.',
              'Memicu tombol maupun slider SOS Darurat palsu, main-main, atau tanpa keadaan darurat nyata.',
              'Memanipulasi data GPS (GPS spoofing), memakai aplikasi lokasi palsu, merekayasa berkas .gpx/.tcx/.fit secara tidak jujur, menjalankan bot atau emulator, ataupun memalsukan jarak dan elevasi untuk mengejar peringkat di Leaderboard tahunan serta lencana pencapaian.',
            ]}
          />
          <LegalParagraph>
            Hiqeo berhak memoderasi konten, menghapus kiriman yang melanggar, mendiskualifikasi
            catatan aktivitas atau skor Leaderboard yang tidak wajar, membatasi fitur sosial, hingga
            menonaktifkan akun pelanggar permanen tanpa peringatan awal pada pelanggaran berat.
          </LegalParagraph>
        </LegalSubSection>
      </LegalSection>

      {/* 06. Impor Data Pihak Ketiga (Strava / GPX / TCX / FIT) */}
      <LegalSection
        id="impor-pihak-ketiga"
        number="06"
        title="Impor Data Pihak Ketiga (Strava, GPX, TCX & FIT)"
      >
        <LegalParagraph>
          Layanan menyediakan fitur impor aktivitas lewat tautan akun Strava dan unggahan berkas{' '}
          <span className="font-mono text-frost">.gpx</span>,{' '}
          <span className="font-mono text-frost">.tcx</span>, atau{' '}
          <span className="font-mono text-frost">.fit</span> (maksimal 20 MB per berkas). Dengan
          memakai fitur ini, Anda menjamin bahwa:
        </LegalParagraph>
        <LegalList
          items={[
            'Berkas dan catatan aktivitas yang Anda unggah berasal dari rekaman sah milik sendiri atau telah mendapat izin tertulis penuh dari pemilik aslinya.',
            'Berkas bebas dari skrip berbahaya, muatan XML berbahaya, maupun kode yang dapat mengganggu parser dan server Hiqeo.',
            'Anda memahami bahwa ketersediaan sinkronisasi Strava bergantung pada kebijakan serta stabilitas layanan Strava sebagai pihak ketiga di luar kendali Hiqeo.',
          ]}
        />
      </LegalSection>

      {/* 07. Hak Kekayaan Intelektual */}
      <LegalSection
        id="kekayaan-intelektual"
        number="07"
        title="Hak Kekayaan Intelektual & Batasan Penggunaan Teknis"
      >
        <LegalParagraph>
          Merek dagang Hiqeo, logo, identitas visual, desain antarmuka, kode sumber aplikasi dan
          situs web, perangkat lunak backend, serta kurasi basis data jalur gunung Indonesia menjadi
          aset kekayaan intelektual milik {LEGAL_CONFIG.legalEntity} atau pemberi lisensinya yang
          dilindungi undang-undang hak cipta dan merek di Republik Indonesia.
        </LegalParagraph>
        <LegalParagraph>
          Anda menerima lisensi terbatas, pribadi, non-eksklusif, dan tidak dapat dipindahtangankan
          untuk memakai aplikasi serta situs web sesuai fungsinya. Anda dilarang mengambil data
          dengan skrip otomatis (<span className="italic">scraping</span>), menyedot massal basis
          data jalur atau ubin peta offline, menjual maupun mendistribusikan ulang berkas paket
          rute, mendekompilasi, serta merekayasa balik (<span className="italic">reverse engineering</span>)
          bagian mana pun dari Layanan kecuali sejauh diizinkan tegas oleh hukum.
        </LegalParagraph>
      </LegalSection>

      {/* 08. Pembatasan Tanggung Jawab & Ganti Rugi */}
      <LegalSection
        id="batasan-tanggung-jawab"
        number="08"
        title="Penafian Jaminan, Pembatasan Tanggung Jawab & Ganti Rugi"
      >
        <LegalSubSection id="penafian-as-is" title="8.1 Penyediaan Layanan Sebagaimana Adanya">
          <LegalParagraph>
            Sejauh diizinkan hukum Indonesia, Layanan disediakan atas dasar{' '}
            <strong className="text-frost">
              &ldquo;sebagaimana adanya&rdquo; (<span className="italic">as is</span>)
            </strong>{' '}
            dan{' '}
            <strong className="text-frost">
              &ldquo;sebagaimana tersedia&rdquo; (<span className="italic">as available</span>)
            </strong>
            , termasuk untuk rilis APK publik beta Android yang masih terus disempurnakan. Hiqeo
            tidak menjamin bahwa aplikasi bebas gangguan setiap saat, bebas galat sistem operasi,
            atau akurat di setiap kondisi medan topografi dan tutupan vegetasi yang menghalangi
            sinyal GPS.
          </LegalParagraph>
        </LegalSubSection>

        <LegalSubSection id="limitasi-ganti-rugi" title="8.2 Pembatasan Tanggung Jawab & Ganti Rugi">
          <LegalParagraph>
            Dalam batas maksimal yang diperbolehkan hukum Republik Indonesia,{' '}
            {LEGAL_CONFIG.legalEntity}, pendiri, direksi, karyawan, dan mitra teknologi Hiqeo tidak
            bertanggung jawab atas kerugian tidak langsung, insidental, konsekuensial, hilangnya data
            lokal perangkat, maupun cedera fisik, kehilangan nyawa, atau kerugian materiil akibat
            aktivitas pendakian Anda, kegagalan perangkat keras dan baterai, ketiadaan sinyal
            seluler, atau perbuatan pengguna lain.
          </LegalParagraph>
          <LegalParagraph>
            Jika dalam suatu sengketa hukum {LEGAL_CONFIG.legalEntity} atau Hiqeo dinyatakan
            bertanggung jawab berdasarkan putusan pengadilan berkekuatan hukum tetap, total batas
            ganti rugi agregat kepada Anda dibatasi sebesar jumlah biaya langganan yang benar-benar
            telah Anda bayarkan kepada Hiqeo selama 12 bulan terakhir sebelum klaim diajukan (atau
            Rp100.000 bagi pengguna paket gratis), kecuali atas hal-hal yang tidak dapat dibatasi
            menurut hukum wajib di Indonesia.
          </LegalParagraph>
          <LegalParagraph>
            Anda setuju untuk mengganti kerugian dan membebaskan {LEGAL_CONFIG.legalEntity} beserta
            Hiqeo dari setiap tuntutan pihak ketiga, kerugian, denda, maupun biaya advokasi hukum
            wajar yang timbul karena pelanggaran Anda terhadap Syarat ini, pemicuan SOS palsu, atau
            pelanggaran hak pihak ketiga atas konten yang Anda unggah.
          </LegalParagraph>
        </LegalSubSection>
      </LegalSection>

      {/* 09. Penghentian Layanan, Perubahan Syarat & Hukum yang Berlaku */}
      <LegalSection
        id="hukum-berlaku"
        number="09"
        title="Penghentian, Perubahan Syarat & Hukum yang Berlaku"
      >
        <LegalList
          items={[
            <>
              <strong className="text-frost">Penghentian Layanan:</strong> Anda dapat berhenti
              memakai Layanan dan menghapus akun kapan saja melalui panduan di{' '}
              <TransitionLink
                href={LEGAL_CONFIG.routes.deleteAccount}
                className="text-alpineTeal hover:text-frost underline underline-offset-4"
              >
                Kebijakan Privasi (#hapus-akun)
              </TransitionLink>
              . Hiqeo juga berhak membatasi, menangguhkan, atau menutup akses akun yang melanggar
              Syarat ini, membahayakan keselamatan pengguna lain, atau melanggar hukum. Ketentuan
              mengenai keselamatan lapangan, hak kekayaan intelektual, penafian jaminan, pembatasan
              tanggung jawab, ganti rugi, serta hukum yang berlaku tetap berlaku setelah pengakhiran
              akun.
            </>,
            <>
              <strong className="text-frost">Perubahan Syarat:</strong> kami dapat meninjau dan
              memperbarui Syarat ini sewaktu-waktu. Perubahan material akan kami beritahukan melalui
              situs web, notifikasi aplikasi, atau email terdaftar sebelum mulai berlaku. Dengan
              terus menggunakan Layanan setelah tanggal berlaku tersebut, Anda menyetujui ketentuan
              terbaru.
            </>,
            <>
              <strong className="text-frost">Keterpisahan:</strong> jika suatu ketentuan dalam Syarat
              ini dinyatakan tidak sah atau tidak dapat dilaksanakan oleh pengadilan yang berwenang,
              ketentuan lainnya tetap berlaku penuh.
            </>,
            <>
              <strong className="text-frost">Hukum yang Berlaku &amp; Domisili Hukum:</strong>{' '}
              Syarat &amp; Ketentuan ini diatur dan ditafsirkan menurut{' '}
              <strong className="text-frost">Hukum Negara Republik Indonesia</strong>. Apabila
              timbul perselisihan, para pihak sepakat mengutamakan penyelesaian secara musyawarah
              untuk mufakat paling lama 30 hari kalender sejak pemberitahuan tertulis diterima. Jika
              musyawarah tidak membuahkan kesepakatan, sengketa diselesaikan melalui pengadilan
              tingkat pertama yang berwenang sesuai kedudukan hukum {LEGAL_CONFIG.legalEntity} di
              Kecamatan Cibiru, Kota Bandung, yakni pada{' '}
              <strong className="text-frost">{LEGAL_CONFIG.jurisdictionCourt}</strong>.
            </>,
          ]}
        />
        <LegalParagraph>
          Untuk pertanyaan hukum, laporan pelanggaran komunitas, atau klarifikasi langganan, hubungi{' '}
          <a
            href={`mailto:${LEGAL_CONFIG.supportEmail}`}
            className="text-alpineTeal hover:text-frost underline underline-offset-4"
          >
            {LEGAL_CONFIG.supportEmail}
          </a>{' '}
          atau{' '}
          <a
            href={`mailto:${LEGAL_CONFIG.privacyEmail}`}
            className="text-alpineTeal hover:text-frost underline underline-offset-4"
          >
            {LEGAL_CONFIG.privacyEmail}
          </a>
          .
        </LegalParagraph>
      </LegalSection>
    </LegalLayout>
  );
}
