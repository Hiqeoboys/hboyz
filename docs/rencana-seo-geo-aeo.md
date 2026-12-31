# Rencana SEO, AEO, dan GEO untuk web Hiqeo

Langkah pertama setelah disetujui: salin berkas ini ke `app/web/docs/rencana-seo-geo-aeo.md`. Plan mode hanya mengizinkan penulisan di sini.

## Context

Situs `hiqeo.com` sudah live, tetapi mesin pencari hampir tidak punya bahan untuk mengenalinya. Pencarian "Hiqeo aplikasi navigasi gunung offline" pada 30 Desember 2026 tidak menampilkan hiqeo.com sama sekali. Beranda hanya berjudul "Hiqeo", tidak ada sitemap maupun JSON-LD, dan sebagian isi baru muncul setelah JavaScript berjalan. Beberapa angka di web juga berbeda dari aplikasi.

Hasil yang dituju: setiap halaman publik punya identitas yang jelas, 31 gunung punya halaman sendiri, dan fakta tentang Hiqeo sama di HTML, JSON-LD, dan `llms.txt`.

Batasan: hanya `app/web/` (repo `hboyz`). Tidak menyentuh `app/app/` atau `backend/`, tanpa dependensi baru, dan tanpa commit atau push.

## 1. Kondisi saat ini

### Temuan utama

| # | Temuan | Dampak | Bukti |
|---|---|---|---|
| 1 | Beranda dan `/unduh` sama-sama berjudul "Hiqeo". Tidak ada `metadataBase`, template judul, atau gambar OG. Canonical hanya ada di tiga halaman legal | Tinggi | HTML live; `src/app/layout.tsx` |
| 2 | `www.hiqeo.com` menjawab 200 tanpa redirect, jadi seluruh situs terduplikasi | Tinggi | `curl` ke kedua host |
| 3 | `/sitemap.xml` dan `/llms.txt` 404, dan JSON-LD tidak ada di HTML. `robots.txt` live hanya berisi komentar bawaan Cloudflare | Tinggi | HTML live |
| 4 | Lima fitur di `/fitur` tidak ada di HTML (62 kata, tanpa `<h1>`) karena `ssr: false` | Tinggi | `MountainExplorerSection.tsx` |
| 5 | Tiga dari empat tab `/eksplorasi` dan daftar 37 jalur di `/peta-offline` tidak ada di HTML | Tinggi | `ShowcaseMultiTab.tsx`, `OfflineCatalogView.tsx` |
| 6 | Tirai `TopographicPreloader` menutup layar di setiap pemuatan penuh, dan selamanya bila JavaScript mati | Tinggi | HTML SSR |
| 7 | Foto hero 1,77 MB (4032×2268) dan footer 1,07 MB, tanpa `next/image` | Tinggi | `public/images/` |
| 8 | **Kedua foto itu masih memuat koordinat GPS di EXIF dan bisa diunduh publik** | Privasi | EXIF berkas |
| 9 | `/peta-offline`, `/protokol-sos`, dan `/unduh` tidak ditautkan dari header atau footer | Sedang | `HiqeoHeader.tsx`, `SiteFooter.tsx` |
| 10 | Empat halaman tanpa `<main>`. `favicon.ico` 110 KB dengan ukuran yang tidak cocok dengan header berkasnya | Rendah | HTML live |

Yang sudah benar: App Router dengan halaman statis, `lang="id"`, `next/font`, dan `/admin` yang sudah `noindex, nofollow`. Hero, harga, dan FAQ beranda sudah ada di HTML, dan 404 berfungsi. Semua crawler yang diuji lewat user agent mendapat 200.

### Angka web yang berbeda dari aplikasi

| Klaim di web | Kenyataan | Perbaikan |
|---|---|---|
| "Android 10+", "iOS 15+", "Hiqeo 2.0" di `/unduh` | `minSdk` 26 (Android 8.0), versi 1.0, iOS belum ada | Android 8.0+ dan v1.0; baris iOS dihapus |
| Peta offline gratis tanpa menyebut batas | Akun gratis 1 peta offline aktif (kode aplikasi dan halaman Syarat) | Tulis "1 peta gratis, tanpa batas dengan Plus" |
| Peringatan keluar jalur "> 50 m" | 40 m atau 2× akurasi GPS, setelah 5 detik | Samakan dengan aplikasi |
| "Zoom 8–16" | Zoom 10–15 | Samakan dengan aplikasi |
| "200 MB untuk beberapa gunung" | Satu unduhan nyata tercatat 110 MB | Tulis angka per peta |
| "250 km2", "GPX resmi", "GPX terverifikasi" | Tidak ada bukti di kode | Hapus, atau ganti dengan jumlah jalur dan pos |
| Welirang 3.245 mdpl | Media dan dokumen akademik menulis 3.156 | Lihat langkah 4 |

## 2. Keputusan

**Sudah Anda jawab**

- **K1** Domain kanonik `https://hiqeo.com`; `www` dialihkan 308.
- **K2** 31 halaman per gunung, dengan jalur sebagai bagian di dalamnya.
- **K3** Semua crawler diizinkan di halaman publik, termasuk `GPTBot`, `CCBot`, dan `ClaudeBot`.
- **K4** `sameAs` berisi Instagram `hiqeo.official` dan Threads `@hiqeo`. Play Store belum ditautkan karena halamannya masih 404.
- **K5** Harga web yang benar: Gratis Rp 0, Starter Rp 7.900 per 3 hari, Pelajar Rp 79.000 per tahun, Tahunan Rp 149.000 per tahun.
- **K6** Info jalur dari API live ditampilkan beserta tanggal pengecekannya.
- **K7** Tirai pembuka hanya di beranda, sekali per sesi.

**Pilihan saya, berlaku bila rencana disetujui**

- **K8** Angka yang salah di tabel atas dikoreksi mengikuti aplikasi.
- **K9** `offers` memuat harga tanpa `availability`. `llms.txt` menyebut pembelian Plus di aplikasi belum dibuka, sesuai kode aplikasi saat ini.
- **K10** Halaman gunung memakai tipe schema `Mountain`, turunan `Place` yang lebih tepat daripada `TouristAttraction`.
- **K11** `/langganan` dan `/peta-offline` tidak diberi footer, supaya tetap satu layar.
- **K12** `<h1>` beranda ditambah baris kecil "Aplikasi navigasi gunung offline" di atas slogan yang ada.

## 3. Pelaksanaan

### Langkah 1: fondasi metadata

- Tambah `src/lib/seo.ts` berisi `pageMetadata({ title, description, path })`: canonical, Open Graph, dan kartu Twitter. Alamat situs diambil dari `LEGAL_CONFIG.websiteUrl` (`src/lib/legal-config.ts`). Threads membaca Open Graph.
- `layout.tsx`: `metadataBase` dan template `%s | Hiqeo`. Semua halaman publik memakai `pageMetadata`; `/unduh` dipecah menjadi halaman server dan komponen klien supaya bisa punya metadata.
- `src/app/opengraph-image.tsx` 1200×630 memakai `next/og` bawaan Next, dan versi per gunung di `/gunung/[slug]`.
- `next.config.ts`: redirect host `www`, serta header `X-Robots-Tag: noindex, nofollow` untuk `/admin`, `/api`, `/auth`, dan `/download`.
- `site.ts`: cadangan Instagram menjadi `hiqeo.official`, dan cadangan email memakai `LEGAL_CONFIG.supportEmail`, karena domain `hiqeo.id` mati. `.env.example` memakai `hiqeo.com`.

| Halaman | Judul (sebelum " \| Hiqeo") |
|---|---|
| `/` | Hiqeo: Aplikasi Navigasi Gunung Offline untuk Android (tanpa akhiran) |
| `/fitur` | Fitur Navigasi Gunung: Peta 3D, Rekam GPS, dan SOS |
| `/eksplorasi` | Cara Kerja Peta, Pelacakan GPS, dan SOS Offline |
| `/langganan` | Harga Hiqeo Plus dan Paket Pelajar |
| `/peta-offline` | Peta Offline 37 Jalur Gunung di Indonesia |
| `/protokol-sos` | SOS Pendaki: 112, 115, SMS, dan Radius 5 km |
| `/unduh` | Unduh APK Hiqeo untuk Android 8.0+ |
| `/gunung` | Daftar 31 Gunung dan 37 Jalur Pendakian |
| `/gunung/merbabu` | Gunung Merbabu 3.142 mdpl: 3 Jalur, Jarak, dan Pos |

### Langkah 2: robots dan sitemap

- `src/app/robots.ts`: satu grup berisi `*` dan bot yang Anda sebut, ditambah `Claude-SearchBot`, `GPTBot`, dan `CCBot`. Aturannya `Allow: /` dan `Disallow` untuk `/admin`, `/api/`, `/auth/`, `/download/`, dan `/monitoring`. Satu grup dipakai karena grup bernama menggantikan aturan `*`.
- `src/app/sitemap.ts`: 43 URL (11 halaman sekarang, `/gunung`, dan 31 gunung). `lastModified` hanya diisi bila tanggalnya nyata, bukan waktu build.
- Catatan: crawler yang patuh pada `Disallow` tidak akan membaca `noindex` di `/admin`. Keduanya tetap dipasang sesuai permintaan. Risikonya kecil karena tidak ada tautan publik ke `/admin`.

### Langkah 3: isi penting masuk ke HTML

- `/fitur`: `<h1>` dan kelima fitur dari `MOUNTAIN_FEATURE_PINS` dirender di server; kanvas 3D menyusul di klien.
- `/eksplorasi`: keempat panel teks selalu ada di DOM dan yang tidak aktif memakai `hidden`. Satu `<h1>` tetap, judul tab menjadi `<h2>`.
- `/peta-offline`: satu kalimat ringkas dan tautan ke `/gunung`, tempat tabel lengkapnya.
- `/unduh`: langkah instalasi APK, ukuran berkas (139,8 MB), dan syarat perangkat tertulis di HTML.
- `<main>` di keempat halaman yang belum punya. Footer menautkan `/gunung`, `/peta-offline`, `/protokol-sos`, dan `/unduh`.
- `TopographicPreloader`: tersembunyi secara bawaan lewat CSS. Skrip kecil di `<head>` menampilkannya hanya di `/`, pada kunjungan pertama sesi itu, dan bila gerak tidak dikurangi. Teks hero tidak lagi mulai dari opacity 0.

### Langkah 4: halaman gunung

Data:

- Tambah mode `--waypoints` di `scripts/extract-gpx-data.py`, memakai `parse_gpx` yang ada. Hasilnya `src/data/gpx-waypoints.ts` berisi nama, elevasi, dan jarak pos, diurutkan sepanjang jalur. Berkas ini hanya diimpor halaman server supaya tidak menambah JavaScript klien. `gpx-catalog.ts` tidak dibangkitkan ulang.
- Tambah `src/lib/mountains.ts` untuk mengelompokkan `GPX_CATALOG` menjadi 31 gunung dengan slug.
- Info live memakai `fetchCatalogTrails` dan `normalizePairKey` di `src/lib/mountains-public.ts` (diekspor). `getPublicOfflineCatalogRoutes` tidak dipakai, karena jalur baru di sana diberi koordinat palsu.
- **Elevasi dan provinsi 31 gunung dicocokkan dengan sumber publik.** `maxEleM` adalah titik tertinggi GPX, bukan mdpl resmi, dan provinsi ditebak dari kotak koordinat (Lawu via Cemoro Sewu tertulis Jawa Tengah). Koreksi masuk ke satu tabel kecil beserta sumbernya. Bila sumbernya tidak meyakinkan, halaman menulis "titik tertinggi data GPX". Daftar bedanya masuk laporan akhir.

`/gunung`: tabel semua jalur yang dikelompokkan per wilayah.

`/gunung/[slug]` (`generateStaticParams`, `dynamicParams = false`, ISR 300 detik):

1. `<h1>` dan ringkasan 40–60 kata dari data gunung itu.
2. Tabel perbandingan jalur: jarak, total tanjakan, titik awal, dan estimasi naik.
3. Per jalur: profil elevasi SVG dan tabel pos dengan elevasinya.
4. Info jalur dari API: status, tiket, tingkat kesulitan, syarat, pemandu, dan tautan booking `https://`, disertai "Dicek 1 Desember 2026" dan anjuran konfirmasi ke pengelola. Bagian ini hilang bila API mati.
5. FAQ yang hanya memuat pertanyaan yang datanya ada.
6. CTA ke `/unduh`, dan tautan ke gunung lain di wilayah yang sama.

Estimasi waktu ditulis sebagai waktu jalan tanpa istirahat, dengan rumusnya. Argopuro Baderan–Bermi ditandai sebagai lintas, bukan waktu ke puncak. Aplikasi tidak punya deep link ke gunung, jadi CTA mengarah ke unduhan.

### Langkah 5: JSON-LD dan jawaban ringkas (AEO)

- `src/lib/jsonld.ts` dan komponen `JsonLd` yang meng-escape `<`. Setiap halaman mengirim satu `@graph` dengan `@id` yang saling merujuk:
  - Semua halaman: `Organization` dan `WebSite`. Halaman dalam ditambah `BreadcrumbList`.
  - `/`, `/langganan`, dan `/unduh`: `MobileApplication` dengan `operatingSystem: "Android 8.0+"`, `applicationCategory: "NavigationApplication"`, dan `offers` dari `HIQEO_PLANS`.
  - `/` dan halaman gunung: `FAQPage` dari teks yang memang tampil.
  - Halaman gunung: `Mountain` dengan `GeoCoordinates`.
- Tidak ada rating atau review. Tiket dan status jalur tidak dimasukkan ke JSON-LD karena mudah basi.
- `HIKER_FAQS` dipindah ke `src/data/faq.ts` supaya dipakai bersama oleh halaman, JSON-LD, dan `llms-full.txt`. Isinya: offline tanpa sinyal, kembali ke jalur, SOS, Plus dan Pelajar, instalasi APK, dan beda dengan aplikasi lain. Setiap jawaban dibuka 40–60 kata yang bisa berdiri sendiri.
- Tabel perbandingan di `/tentang`, dengan tanggal cek dan tautan sumber: unduhan peta offline [AllTrails](https://support.alltrails.com/hc/en-us/articles/37213318235028-How-to-download-maps-to-your-phone-for-offline-use) butuh Plus atau Peak, [Gaia GPS](https://help.gaiagps.com/hc/en-us/articles/115003524547) butuh Premium, dan rute offline [Strava](https://support.strava.com/en-us/articles/17699138-how-do-i-use-strava-offline) butuh langganan. Ketiga halaman itu dibaca ulang sebelum ditulis.
- `PricingOverviewSection.tsx` membaca `HIQEO_PLANS`, bukan salinan angka.

Batasnya: Google menghentikan rich result FAQ pada 7 Mei 2026, dan rich result aplikasi butuh rating yang belum kita punya. JSON-LD di sini membantu mesin mengenali entitas, bukan menjanjikan tampilan khusus.

### Langkah 6: `llms.txt` dan `llms-full.txt` (GEO)

- Dua route handler memakai `src/lib/llms.ts`, yang membaca `GPX_CATALOG`, `HIQEO_PLANS`, `SITE_CONFIG`, dan `faq.ts`, sehingga tidak bisa basi sendiri.
- `llms.txt`: definisi Hiqeo, fakta kunci, harga, syarat perangkat, dan tautan utama. `llms-full.txt`: ditambah 37 jalur, FAQ, dan batasan (Android saja, belum di Play Store, 1 peta offline gratis).
- Google tidak memakai berkas ini. Manfaatnya untuk asisten lain belum terbukti, tetapi biayanya kecil.

### Langkah 7: Core Web Vitals

- Hero dan footer dikonversi ke WebP maksimal 1920 px **tanpa EXIF**, dan JPG lama dihapus. Mockup dan logo diperkecil.
- `next/image` dengan ukuran eksplisit dan `sizes`; `priority` hanya untuk hero. `images.unoptimized` dimatikan supaya `srcset` terbentuk.
- `favicon.ico` dibuat ulang berisi 16, 32, dan 48 px.

Copy dan UI mengikuti skill antislop sesuai `app/AGENTS.md`, dengan token Prism dan komponen yang ada (`LegalTable` untuk pola tabel).

## 4. Verifikasi

1. Jalankan `npm run lint`, `npm run typecheck`, dan `npm run build` sebelum mengubah apa pun sebagai pembanding, lalu ulangi di akhir. Tidak boleh ada error atau warning baru.
2. Tambah `scripts/check-seo.mjs`, dijalankan terhadap `next start`. Untuk setiap URL di sitemap, skrip memeriksa:
   - status 200, satu `<h1>`, serta judul dan deskripsi yang unik;
   - canonical `https://hiqeo.com/...`, gambar OG yang bisa dimuat, dan JSON-LD yang valid;
   - harga di JSON-LD sama dengan `HIQEO_PLANS`, dan tidak ada `aggregateRating`.
3. Periksa HTML mentah `/`, `/langganan`, `/gunung/merbabu`, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, dan `/admin/login` (`noindex`). Uji redirect dengan header `Host: www.hiqeo.com`, dan halaman gunung dengan API dimatikan.
4. Di browser: `/langganan` tidak bergulir di 1440×900 dan 1366×768. Beranda, `/fitur`, `/eksplorasi`, dan `/gunung/merbabu` diperiksa di desktop dan 375 px, juga tanpa JavaScript.
5. Lighthouse mobile untuk `/` dan `/gunung/merbabu`, sebelum dan sesudah. Hasilnya data lab.
6. Laporan memuat daftar berkas yang saya ubah. **Tidak ada commit atau push** sebelum Anda memeriksanya.

## 5. Yang perlu Anda kerjakan di luar repo ini

1. **Sebelum deploy: samakan harga backend.** `backend/src/routes/plus.ts:11-19` masih mengirim Starter Rp 15.000 dan Pelajar Rp 49.000 ke aplikasi, serta paket Bulanan Rp 29.000 yang tidak ada di web. Tanpa itu, mesin AI mengutip Rp 7.900 sementara aplikasi menampilkan Rp 15.000.
2. Vercel: pastikan `NEXT_PUBLIC_SITE_URL` berisi `https://hiqeo.com`, dan tautan sosial di env produksi sesuai K4.
3. Cloudflare: pastikan fitur robots.txt terkelola dan pemblokir bot AI tidak menimpa `robots.ts`.
4. Setelah deploy: daftarkan sitemap di Google Search Console dan Bing Webmaster Tools.
