# Laporan SEO, AEO, dan GEO web Hiqeo

31 Desember 2026, dikerjakan di branch `seo-geo-aeo`. Rencananya ada di `rencana-seo-geo-aeo.md`.

Semua item rencana sudah dikerjakan di `app/web/`. Tidak ada dependensi baru, dan folder Android maupun `backend/` tidak disentuh.

## 1. Hasil uji

| Uji | Hasil |
|---|---|
| `npm run build` | Berhasil, 90 halaman statis |
| `npm run typecheck` | Tanpa error |
| `npm run lint` | Satu peringatan lama (`src/lib/sentry-scrub.ts:169`); sebelumnya dua |
| `node scripts/check-seo.mjs` | Lolos: 43 URL sitemap, 44 tautan internal, 32 gambar pratinjau |
| Uji klik di Chrome | 13 tautan dan CTA sampai ke tujuannya, konsol tanpa galat |
| `/langganan` | Satu layar tanpa gulir di 1440×900 dan 1366×768 |
| Lebar 375 px | 11 halaman publik diukur, tidak ada yang meluap ke samping |
| API katalog mati | Halaman gunung tetap utuh; bagian izin dan tiket hilang |
| Tanpa JavaScript | Beranda, `/fitur`, `/eksplorasi`, dan `/gunung/merbabu` tetap terbaca |

`check-seo.mjs` memeriksa status, judul dan deskripsi unik, canonical, JSON-LD, harga yang sama dengan `HIQEO_PLANS`, `noindex` admin, redirect `www`, dan 404.

### Lighthouse mobile

Data lab di laptop ini, bukan data pengguna. Nilai beranda berubah cukup banyak di antara pengukuran, jadi yang dibandingkan adalah mediannya.

| Halaman | Performa | LCP | TBT | Ukuran |
|---|---|---|---|---|
| `/` sebelum (1 kali) | 70 | 7,0 s | 300 ms | 2.800 KiB |
| `/` sesudah (median 3 kali) | 89 | 3,0 s | 280 ms | 502 KiB |
| `/gunung/merbabu` (baru, 1 kali) | 99 | 1,0 s | 130 ms | 352 KiB |
| `/fitur` versi lama (2 kali) | 46 dan 47 | 6,9 s | 2.050 sampai 2.270 ms | 1.954 KiB |
| `/fitur` versi baru (2 kali) | 50 dan 50 | 6,0 s | 2.100 sampai 2.120 ms | 761 KiB |

- Aksesibilitas dan SEO bernilai 100 di ketiga halaman.
- Pengukuran awal `/fitur` versi lama menghasilkan 55. Karena itu versi lama dibangun ulang dan kedua versi diukur bergantian; hasilnya yang ada di tabel.
- `/fitur` masih berat karena kanvas 3D. Kodenya tidak saya ubah.
- JavaScript awal beranda naik dari 238 kB ke 244 kB.

## 2. Yang perlu Anda putuskan atau periksa

1. **Kebijakan Privasi berubah.** Batas keluar jalur di dua tempat menjadi 40 m (sebelumnya 50 m), mengikuti aplikasi.
2. **Jalur Puncak Mega Puntang mungkin ditutup.** [Detik](https://www.detik.com/jabar/wisata/d-8038771/jalur-puncak-mega-gunung-puntang-ditutup) memberitakan penutupannya, sedangkan API Hiqeo menulis "open". Halaman gunung mengikuti API.
3. **Dua sumber perbandingan belum terbaca langsung.** Halaman bantuan AllTrails dan Gaia GPS menolak pembacaan otomatis (403), jadi isinya baru cocok dengan cuplikan hasil pencarian. Halaman Strava dibaca langsung. Buka kedua tautan itu di `/tentang` sebelum deploy.
4. **Foto lama berkoordinat GPS masih publik.** Foto barunya bersih, tetapi JPG lama tetap bisa diunduh di produksi sampai Anda deploy, dan tetap ada di riwayat Git setelahnya.
5. **`src/lib/api/csp.ts:12` masih menunjuk `cdn.hiqeo.app`** bila env R2 kosong. Host itu tidak menjawab. Tidak saya ubah.

## 3. Sebelum dan sesudah deploy

Sebelum:

1. Samakan harga di backend. API produksi masih mengirim Starter Rp 15.000, Pelajar Rp 49.000, dan paket Bulanan Rp 29.000 yang tidak ada di web.
2. Isi env Vercel: `NEXT_PUBLIC_SITE_URL=https://hiqeo.com`, `HIQEO_API_BASE_URL`, dan tautan sosial. Tanpa alamat API, info izin dan tiket tidak tampil.
3. Pastikan robots.txt terkelola dan pemblokir bot AI di Cloudflare tidak menimpa `robots.ts`.

Sesudah: daftarkan `https://hiqeo.com/sitemap.xml` di Google Search Console dan Bing Webmaster Tools.

## 4. Ketinggian dan provinsi

Ketinggian di halaman memakai angka publik bila berbeda dari titik tertinggi GPX. Halamannya menyebutkan kedua angka itu.

| Gunung | GPX | Dipakai | Catatan |
|---|---|---|---|
| Batur | 1.682 | 1.717 | |
| Binaiya | 3.030 | 3.027 | |
| Bukit Raya | 2.301 | 2.278 | Kotak info Wikipedia menulis 2.285 |
| Bukittunggul | 2.209 | 2.212 | |
| Burangrang | 2.064 | 2.050 | |
| Latimojong | 3.476 | 3.478 | |
| Liman | 2.552 | 2.563 | |
| Manglayang | 1.827 | 1.818 | |
| Pangrango | 3.020 | 3.019 | |
| Prau | 2.600 | 2.590 | Sumber tidak sepakat; Detik menulis 2.565 |
| Raung | 3.332 | 3.344 | |
| Welirang | 3.245 | 3.156 | |

- Angka GPX dipertahankan untuk Merbabu 3.142 (Wikipedia 3.145), Slamet 3.428 (3.432), Puntang 2.222 (Antara 2.223), dan Sagara 2.132 (API 2.146).
- Provinsi Lawu via Cemoro Sewu dikoreksi menjadi Jawa Timur. Bukit Raya ditambah Kalimantan Tengah.

## 5. Berkas

Baru:

- Halaman: `src/app/(marketing)/gunung/` (daftar, 31 halaman gunung, dan gambar pratinjaunya).
- Mesin pencari dan AI: `src/app/robots.ts`, `sitemap.ts`, `opengraph-image.tsx`, `llms.txt/`, dan `llms-full.txt/`.
- Komponen: `DownloadAccount.tsx`, `JsonLd.tsx`, `TrailLiveInfo.tsx`, dan `TrailProfile.tsx` di `src/components/`.
- Data: `comparison.ts`, `faq.ts`, `gpx-waypoints.ts`, dan `install-steps.ts` di `src/data/`.
- Logika: `jsonld.ts`, `llms.ts`, `mountain-text.ts`, `mountains.ts`, `og.tsx`, dan `seo.ts` di `src/lib/`.
- Lainnya: `scripts/check-seo.mjs`, `src/assets/fonts/`, dua foto WebP, dan `docs/`.

Diubah: 39 berkas, yaitu semua halaman publik, komponen beranda, tab eksplorasi, header 3D, footer, tirai pembuka, `next.config.ts`, layout, logo, favicon, `manifest.json`, dan `.env.example`. Daftar persisnya ada di `git status`.

Dihapus: `public/images/hero-mountain.jpg` dan `footer-foothills.jpg`, diganti versi WebP.

## 6. Pemeriksaan antislop

Arah desain: halaman produk dan data gunung untuk pendaki Indonesia, bahasa Hiqeo 2.0 Prism, ENERGY 2, RHYTHM 2, MOTION 1. Yang dinilai adalah halaman baru dan bagian yang saya ubah. Elemen Prism lama, seperti label huruf besar monospace di kartu dan pola titik di `/langganan`, dibiarkan karena Anda meminta bahasa desainnya dipertahankan.

### Blok 1: syarat mutlak

| Aturan | Hasil | Bukti |
|---|---|---|
| R-02 | PASS | Tidak ada em dash di berkas yang diubah |
| R-03 | PASS | Lebar isi 375 px di 11 halaman; tombol kontrol di `/fitur` dan `/eksplorasi` kini setinggi 44 px di ponsel |
| R-17, R-36, R-38 | PASS | Angka berasal dari GPX, API, kode aplikasi, atau sumber yang ditautkan; label "Terverifikasi" mengikuti `verified_at` |
| R-18 | PASS | Tidak ada testimoni, rating, atau ulasan, termasuk di JSON-LD |
| R-23 | PASS | Gambar pratinjau memakai logo yang ada dan profil elevasi asli |
| R-24, R-26 | PASS | 44 tautan internal menjawab 200; kontrol tanpa fungsi di tab Kartu dihapus |
| R-25 | PASS | Rasio terendah pada pasangan warna yang dihitung 6,6:1 |
| R-27 | PASS | Halaman gunung diuji dengan API mati; APK yang belum tersedia punya pesan sendiri |
| R-28 | PASS | FAQ hanya soal sinyal, jalur, SOS, paket, dan pemasangan APK |
| R-32 | PASS | Tab berurutan dengan fokus terlihat; tombol panah memindah tab; Escape menutup modal akun |
| R-33 | PASS | Semua fitur ada di kode sumber |
| R-34 | Tidak berlaku | Situs hanya punya tema gelap |
| R-35 | PASS | Lihat hasil klik di bawah |
| R-37 | PASS | Arah desain disebut di atas |
| R-39 | PASS | Satu `h1` dan satu `main` di setiap URL sitemap; aksesibilitas Lighthouse 100 di tiga halaman |
| R-40 | PASS | Foto hero `priority` dan `fetchPriority="high"` dengan ukuran eksplisit; CLS 0 sampai 0,001 |

### Hasil klik

- Beranda: kartu gunung ke `/gunung/manglayang`. Tombol unduh memulai unduhan APK resmi.
- `/fitur`: tombol unduh ke `/unduh`, perbandingan harga ke `/langganan`, titik pemilih mengganti kartu fitur.
- `/eksplorasi`: keempat tab membuka panelnya, tautan jalur ke `/gunung`, pilihan pos mengganti angka.
- `/peta-offline`, `/protokol-sos`, dan `/unduh`: tautan jalur ke `/gunung`.
- `/unduh`: tombol akun membuka modal, Escape menutupnya.
- `/gunung`: baris tabel ke `/gunung/semeru`.
- `/gunung/merbabu`: remah roti ke `/gunung`, tombol ke `/unduh`, gunung lain ke `/gunung/sindoro`, nama jalur menggulir ke bagiannya.
- `/tentang`: sumber harga ke `/langganan`.
- Tirai pembuka tampil sekali, selesai dalam 2,3 detik, dan tidak muncul lagi di sesi yang sama.

Tidak diuji: masuk akun sungguhan dan tautan ke situs pengelola gunung.

### Blok 2: teknik yang butuh alasan

| Aturan | Hasil | Alasan |
|---|---|---|
| R-01, R-13 | PASS | Tidak ada gradien atau pendar baru |
| R-04 | PASS | Satu ikon baru: peringatan pada pesan APK |
| R-06 | PASS | Huruf mengikuti Prism; judul bagian baru tanpa label huruf besar |
| R-07 | PASS | Halaman gunung berlatar polos |
| R-08, R-09 | PASS | Tidak ada panah atau badge hias baru; badge di atas judul `/protokol-sos` dihapus |
| R-10, R-12 | PASS | Tidak ada kaca atau bayangan baru |
| R-14 | PASS | Data gunung memakai tabel supaya jalur bisa dibandingkan, bukan kartu seragam |
| R-19 | PASS | Gerak berkurang: tirai hanya sekali per sesi dan mati saat gerak dikurangi |
| R-22 | PASS | Ilustrasinya profil elevasi asli setiap jalur |

### Blok 3: hidup, bukan hanya bersih

| Syarat | Hasil | Bukti |
|---|---|---|
| Dial dan arah desain dinyatakan | PASS | Lihat awal bagian ini |
| Sesuai dial | PASS | Halaman gunung berganti antara tabel, profil, dan FAQ, tanpa animasi masuk |
| Satu titik fokus | PASS | Nama gunung lalu profil elevasinya |
| Ruang kosong sebagai struktur | PASS | Setiap jalur dipisah garis dan jarak besar |
| Satu aksen | PASS | Warna tulang hanya untuk tombol utama dan garis profil |
| Motif identitas | PASS | Profil elevasi di halaman gunung dan gambar pratinjau |

### Blok 4: pengerjaan

| Aturan | Hasil | Bukti |
|---|---|---|
| C-1 sampai C-5 | PASS | Setiap bagian berasal dari data yang ada, dan bagian tanpa data tidak tampil |
| R-05 | PASS | Urutan halaman gunung mengikuti pertanyaan pendaki: jalur, pos, izin, lalu FAQ |
| R-11 | PASS | Radius mengikuti komponen lama |
| R-15, R-16 | PASS | Tombol menyebut tindakannya, misalnya "Bandingkan Semua Jalur"; tanpa kata promosi kabur |
| R-20, R-30 | PASS | Data jalur dan profilnya khas Hiqeo |
| R-21, R-29 | PASS | Palet dan tema gelap Prism tidak berubah |
| R-31 | PASS | Alasan utama tercatat di rencana dan tabel ini |
