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

const COOKIE_DESCRIPTION =
  'Kebijakan Cookie resmi situs hiqeo.com yang dikelola PT. SOL INVICTUS TERRA: daftar cookie sesi (hiqeo_access_token, hiqeo_refresh_token), diagnostik Sentry, ketiadaan pelacak iklan pihak ketiga, serta cara mengelolanya.';

export const metadata: Metadata = {
  title: 'Kebijakan Cookie | Hiqeo',
  description: COOKIE_DESCRIPTION,
  alternates: {
    canonical: `${LEGAL_CONFIG.websiteUrl}${LEGAL_CONFIG.routes.cookies}`,
  },
  openGraph: {
    title: 'Kebijakan Cookie | Hiqeo',
    description: COOKIE_DESCRIPTION,
    url: `${LEGAL_CONFIG.websiteUrl}${LEGAL_CONFIG.routes.cookies}`,
    siteName: LEGAL_CONFIG.brandName,
    locale: 'id_ID',
    type: 'article',
  },
};

const TOC: readonly LegalTocItem[] = [
  { id: 'apa-itu-cookie', number: '01', title: 'Pengertian Cookie & Penyimpanan' },
  { id: 'kategori-cookie', number: '02', title: 'Kategori Cookie yang Digunakan' },
  { id: 'daftar-cookie', number: '03', title: 'Daftar Cookie & Penyimpanan Aktif' },
  { id: 'kelola-cookie', number: '04', title: 'Cara Mengelola & Menonaktifkan' },
  { id: 'pembaruan-kontak', number: '05', title: 'Pembaruan & Kontak' },
] as const;

const COOKIE_INVENTORY_ROWS = [
  [
    <span key="c1" className="font-mono text-xs text-frost break-all">
      hiqeo_access_token
    </span>,
    'Hiqeo (First-party, HTTP-only Cookie)',
    'Esensial / Sangat Diperlukan',
    'Menyimpan token akses sesi terautentikasi setelah pengguna masuk lewat Google, Apple, atau portal admin agar permintaan API ke backend tetap tervalidasi.',
    '1 jam (diperbarui otomatis selama refresh token masih berlaku)',
  ],
  [
    <span key="c2" className="font-mono text-xs text-frost break-all">
      hiqeo_refresh_token
    </span>,
    'Hiqeo (First-party, HTTP-only Cookie)',
    'Esensial / Sangat Diperlukan',
    'Menyimpan token penyegar sesi sehingga pengguna yang sudah masuk tidak perlu berulang kali login pada perpindahan halaman terproteksi.',
    '30 hari kalender atau hingga pengguna keluar akun',
  ],
  [
    <span key="c3" className="font-mono text-xs text-frost break-all">
      sentryReplaySession
    </span>,
    'Sentry SDK via rute internal /monitoring (First-party context, sessionStorage)',
    'Analitik & Diagnostik Error',
    'Mencatat konteks sesi sementara di peramban (dengan userInfo dinonaktifkan dan header/cookie sensitif disaring otomatis) untuk membantu tim teknis mereproduksi serta memperbaiki bug antarmuka.',
    'Selama sesi tab peramban berlangsung (dihapus ketika sesi ditutup)',
  ],
  [
    <span key="c4" className="font-mono text-xs text-frost break-all">
      Cookie Sesi OAuth Google / Apple
    </span>,
    'Google LLC / Apple Inc. (Third-party sementara pada alur login)',
    'Esensial (Saat Masuk Akun)',
    'Diproses langsung oleh penyedia identitas ketika Anda memilih masuk memakai Google Sign-In atau Sign in with Apple untuk memverifikasi autentikasi sebelum dialihkan kembali ke hiqeo.com.',
    'Mengikuti masa berlaku sesi Google dan Apple',
  ],
] as const;

export default function CookiePage() {
  return (
    <LegalLayout
      activeDoc="cookies"
      title="Kebijakan Cookie Hiqeo"
      summary="Penjelasan mengenai cookie HTTP dan penyimpanan peramban yang dipakai pada situs hiqeo.com oleh PT. SOL INVICTUS TERRA, ketiadaan pelacak iklan pihak ketiga, serta panduan pengaturannya."
      toc={TOC}
      quickJump={{
        id: 'kelola-cookie',
        label: 'Panduan Mengatur Cookie di Peramban',
        tone: 'accent',
      }}
    >
      {/* 01. Apa Itu Cookie & Teknologi Penyimpanan Serupa */}
      <LegalSection
        id="apa-itu-cookie"
        number="01"
        title="Apa Itu Cookie & Teknologi Penyimpanan Serupa"
      >
        <LegalParagraph>
          Cookie adalah berkas teks kecil yang dikirim server situs web dan disimpan oleh peramban
          di komputer atau ponsel Anda saat membuka{' '}
          <span className="font-mono text-frost">{LEGAL_CONFIG.websiteDomain}</span>. Cookie membantu
          situs mengenali sesi login Anda dengan aman dan menjaga keandalan perpindahan antarmuka.
        </LegalParagraph>
        <LegalParagraph>
          Selain cookie HTTP standar, situs web modern dapat memanfaatkan penyimpanan peramban
          berupa <span className="font-mono text-frost">sessionStorage</span> (bertahan selama satu
          sesi tab peramban) maupun <span className="font-mono text-frost">localStorage</span>{' '}
          (bertahan hingga dihapus), serta pengenal teknis sementara untuk pencatatan galat. Di luar
          peramban web, aplikasi seluler Hiqeo untuk Android dan iOS memakai penyimpanan lokal SQLite
          dan preferensi perangkat yang dijelaskan pada{' '}
          <TransitionLink
            href={LEGAL_CONFIG.routes.privacy}
            className="text-alpineTeal hover:text-frost underline underline-offset-4"
          >
            Kebijakan Privasi
          </TransitionLink>
          .
        </LegalParagraph>
      </LegalSection>

      {/* 02. Kategori Cookie yang Digunakan di Hiqeo */}
      <LegalSection id="kategori-cookie" number="02" title="Kategori Cookie yang Digunakan di Hiqeo">
        <LegalParagraph>
          Situs web <span className="font-mono text-frost">{LEGAL_CONFIG.websiteDomain}</span>{' '}
          mengelompokkan penggunaan cookie dan penyimpanan peramban ke dalam kategori berikut:
        </LegalParagraph>

        <LegalSubSection id="cookie-esensial" title="2.1 Cookie Esensial / Sangat Diperlukan">
          <LegalParagraph>
            Cookie ini diperlukan agar fungsi keamanan, pertukaran token autentikasi OAuth Google dan
            Apple, pembaruan sesi otomatis, serta halaman status langganan akun berjalan dengan
            semestinya. Cookie autentikasi Hiqeo dipasang di sisi server dengan atribut{' '}
            <span className="font-mono text-frost">HttpOnly</span> (tidak terbaca oleh skrip sisi
            klien), <span className="font-mono text-frost">SameSite=Lax</span> untuk menangkal
            serangan CSRF, dan <span className="font-mono text-frost">Secure</span> di lingkungan
            produksi HTTPS. Karena menjadi bagian inti autentikasi aman, cookie esensial tidak dapat
            dimatikan jika Anda ingin masuk ke akun web Hiqeo.
          </LegalParagraph>
        </LegalSubSection>

        <LegalSubSection id="cookie-fungsional" title="2.2 Cookie Fungsional & Preferensi">
          <LegalParagraph>
            Cookie fungsional umumnya menyimpan preferensi antarmuka pengguna, misalnya pilihan
            bahasa atau tema tampilan. Pada situs web{' '}
            <span className="font-mono text-frost">{LEGAL_CONFIG.websiteDomain}</span> saat ini,
            tema gelap bawaan dan bahasa Indonesia diterapkan langsung tanpa menanam cookie
            preferensi ataupun entri <span className="font-mono text-frost">localStorage</span>{' '}
            kustom. Jika kelak kami menambahkan fitur preferensi tersimpan, daftar pada halaman ini
            akan diperbarui sebelum fitur tersebut diaktifkan.
          </LegalParagraph>
        </LegalSubSection>

        <LegalSubSection id="cookie-diagnostik" title="2.3 Penyimpanan Analitik & Diagnostik Error">
          <LegalParagraph>
            Untuk menjaga stabilitas halaman dan menemukan kesalahan teknis lebih cepat, situs web
            Hiqeo memakai perangkat lunak diagnostik <strong className="text-frost">Sentry</strong>{' '}
            lewat rute internal <span className="font-mono text-frost">/monitoring</span>.
            Konfigurasi diagnostik kami menonaktifkan pengumpulan profil pengguna (
            <span className="font-mono text-frost">userInfo: false</span>), memblokir perekaman
            header alamat IP serta cookie sensitif pada permintaan jaringan, dan menyaring informasi
            pribadi sebelum laporan error dikirimkan.
          </LegalParagraph>
        </LegalSubSection>

        <LegalCallout
          variant="info"
          label="TANPA COOKIE IKLAN PIHAK KETIGA"
          title="Hiqeo tidak memasang cookie pelacakan iklan lintas situs"
        >
          <p>
            Hiqeo <strong className="text-frost">tidak</strong> menggunakan cookie periklanan pihak
            ketiga, piksel pelacakan media sosial, ataupun perangkat penargetan ulang iklan untuk
            mengikuti aktivitas penjelajahan Anda di situs lain maupun menjual data profil iklan
            kepada pihak mana pun.
          </p>
        </LegalCallout>
      </LegalSection>

      {/* 03. Tabel Daftar Cookie & Penyimpanan Lokal */}
      <LegalSection
        id="daftar-cookie"
        number="03"
        title="Daftar Cookie & Penyimpanan Lokal Aktif di Hiqeo"
      >
        <LegalParagraph>
          Tabel berikut merinci seluruh cookie dan penyimpanan sesi yang aktif pada situs web{' '}
          <span className="font-mono text-frost">{LEGAL_CONFIG.websiteDomain}</span>:
        </LegalParagraph>
        <LegalTable
          caption="Daftar Cookie HTTP dan Penyimpanan Sesi Aktif pada Situs Web Hiqeo"
          headers={['Nama / Key', 'Penyedia & Jenis', 'Kategori', 'Tujuan Penggunaan', 'Masa Berlaku']}
          rows={COOKIE_INVENTORY_ROWS}
          minWidthClass="min-w-[740px]"
        />
        <LegalParagraph>
          Kunjungan ke halaman publik informasi gunung, daftar harga, dan dokumen legal tanpa masuk
          akun tidak menanam cookie autentikasi{' '}
          <span className="font-mono text-frost">hiqeo_access_token</span> maupun{' '}
          <span className="font-mono text-frost">hiqeo_refresh_token</span> ke peramban Anda.
        </LegalParagraph>
      </LegalSection>

      {/* 04. Cara Mengelola & Menonaktifkan Cookie */}
      <LegalSection id="kelola-cookie" number="04" title="Cara Mengelola & Menonaktifkan Cookie">
        <LegalParagraph>
          Sebagian besar peramban memungkinkan Anda memeriksa, menghapus, memblokir cookie pihak
          ketiga, atau menonaktifkan seluruh cookie lewat menu pengaturan privasi masing-masing:
        </LegalParagraph>
        <LegalList
          items={[
            <>
              <strong className="text-frost">Google Chrome:</strong> buka{' '}
              <span className="font-mono text-frost">Setelan</span> &gt;{' '}
              <span className="font-mono text-frost">Privasi dan keamanan</span> &gt;{' '}
              <span className="font-mono text-frost">Cookie pihak ketiga</span> (atau{' '}
              <span className="font-mono text-frost">Setelan situs</span>) untuk membatasi atau
              menghapus cookie per situs.
            </>,
            <>
              <strong className="text-frost">Apple Safari (macOS &amp; iOS):</strong> di iPhone/iPad
              buka <span className="font-mono text-frost">Pengaturan</span> &gt;{' '}
              <span className="font-mono text-frost">Safari</span> &gt;{' '}
              <span className="font-mono text-frost">Cegah Pelacakan Lintas Situs</span> atau{' '}
              <span className="font-mono text-frost">Lanjutan</span> &gt;{' '}
              <span className="font-mono text-frost">Data Situs Web</span>. Di macOS buka{' '}
              <span className="font-mono text-frost">Safari</span> &gt;{' '}
              <span className="font-mono text-frost">Pengaturan</span> &gt;{' '}
              <span className="font-mono text-frost">Privasi</span> &gt;{' '}
              <span className="font-mono text-frost">Kelola Data Situs Web</span>.
            </>,
            <>
              <strong className="text-frost">Mozilla Firefox:</strong> buka{' '}
              <span className="font-mono text-frost">Pengaturan</span> &gt;{' '}
              <span className="font-mono text-frost">Privasi &amp; Keamanan</span> &gt;{' '}
              <span className="font-mono text-frost">Cookie dan Data Situs</span> untuk mengatur
              pengecualian maupun membersihkan data tersimpan.
            </>,
            <>
              <strong className="text-frost">Microsoft Edge:</strong> buka{' '}
              <span className="font-mono text-frost">Pengaturan</span> &gt;{' '}
              <span className="font-mono text-frost">Cookie dan izin situs</span> &gt;{' '}
              <span className="font-mono text-frost">Kelola dan hapus cookie serta data situs</span>.
            </>,
          ]}
        />
        <LegalParagraph>
          <strong className="text-frost">Dampak Menonaktifkan Cookie Esensial:</strong> jika Anda
          memblokir seluruh cookie termasuk cookie esensial, seluruh halaman informasi publik,
          katalog gunung, dan dokumen legal di{' '}
          <span className="font-mono text-frost">{LEGAL_CONFIG.websiteDomain}</span> tetap dapat
          diakses seperti biasa, tetapi Anda tidak dapat mempertahankan sesi login akun Hiqeo maupun
          mengecek status langganan langsung melalui portal web.
        </LegalParagraph>
      </LegalSection>

      {/* 05. Pembaruan Kebijakan & Kontak */}
      <LegalSection id="pembaruan-kontak" number="05" title="Pembaruan Kebijakan Cookie & Kontak">
        <LegalParagraph>
          {LEGAL_CONFIG.legalEntity} dapat memperbarui Kebijakan Cookie ini jika ada penambahan atau
          perubahan pada cookie, penyimpanan lokal, maupun perangkat diagnostik situs web. Tanggal
          pembaruan terbaru selalu dicantumkan di bagian atas halaman ini.
        </LegalParagraph>
        <LegalParagraph>
          Pertanyaan terkait penggunaan cookie atau pemrosesan data web Hiqeo dapat disampaikan ke
          tim privasi kami melalui{' '}
          <a
            href={`mailto:${LEGAL_CONFIG.privacyEmail}`}
            className="text-alpineTeal hover:text-frost underline underline-offset-4"
          >
            {LEGAL_CONFIG.privacyEmail}
          </a>{' '}
          atau layanan dukungan pengguna di{' '}
          <a
            href={`mailto:${LEGAL_CONFIG.supportEmail}`}
            className="text-alpineTeal hover:text-frost underline underline-offset-4"
          >
            {LEGAL_CONFIG.supportEmail}
          </a>
          .
        </LegalParagraph>
      </LegalSection>
    </LegalLayout>
  );
}
