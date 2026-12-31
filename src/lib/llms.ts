import { SITE_CONFIG } from '@/config/site';
import { APP_COMPARISON, COMPARISON_CHECKED_ON, COVERAGE_NOTE } from '@/data/comparison';
import { HIKER_FAQS } from '@/data/faq';
import { HIQEO_PLANS, planPriceText } from '@/data/hiqeo-content';
import { LEGAL_CONFIG } from '@/lib/legal-config';
import { WALKING_TIME_RULE } from '@/lib/mountain-text';
import {
  formatKm,
  formatMeters,
  formatWalkingTime,
  isTraverse,
  MOUNTAINS,
  TRAILS,
} from '@/lib/mountains';
import { SITE_URL } from '@/lib/seo';

const INTRO = `# Hiqeo

> Hiqeo adalah aplikasi Android untuk navigasi gunung tanpa internet di Indonesia. Aplikasi ini memuat peta ${TRAILS.length} jalur di ${MOUNTAINS.length} gunung, rekam GPS, panduan kembali ke jalur, dan SOS. Pengembangnya ${LEGAL_CONFIG.legalEntity}.

## Fakta kunci

- Platform: Android 8.0 ke atas, prosesor arm64. Versi iPhone belum tersedia.
- Pemasangan: APK ${SITE_CONFIG.androidApkVersion} (${SITE_CONFIG.androidApkSize}) dari ${SITE_URL}/unduh. Belum tersedia di Google Play Store.
- Akun: wajib masuk sebelum memakai aplikasi. Akun gratis tersedia.
- Peta offline: topografi 2D, medan 3D, dan citra satelit. Akun gratis menyimpan 1 peta aktif, Hiqeo Plus tanpa batas.
- Peringatan keluar jalur: setelah 5 detik berada lebih dari 40 m dari jalur, atau 2 kali akurasi GPS bila angka itu lebih besar.
- SOS: panggilan 112 dan Basarnas 115 serta SMS koordinat lewat jaringan seluler, ditambah peringatan ke pengguna Hiqeo dalam radius sekitar 5 km saat ada internet. Gratis untuk semua akun.
- Batasan: unduhan peta dan prakiraan cuaca terbaru membutuhkan internet. SMS dan panggilan membutuhkan sinyal seluler.`;

const PRICING = `## Harga

${HIQEO_PLANS.map(
  (plan) =>
    `- ${plan.name}: ${planPriceText(plan)}. ${plan.benefits.map((benefit) => benefit.title).join('; ')}.`,
).join('\n')}

Pembelian Hiqeo Plus di dalam aplikasi belum dibuka.`;

const LINKS = `## Halaman utama

- [Fitur](${SITE_URL}/fitur): lima fitur beserta mana yang gratis
- [Harga](${SITE_URL}/langganan): isi setiap paket
- [Daftar gunung](${SITE_URL}/gunung): jarak, tanjakan, dan waktu jalan semua jalur
- [Peta offline](${SITE_URL}/peta-offline): katalog jalur di globe 3D
- [Protokol SOS](${SITE_URL}/protokol-sos): cara kerja SOS saat online dan offline
- [Unduh](${SITE_URL}/unduh): syarat perangkat dan cara memasang APK
- [Tentang](${SITE_URL}/tentang): perbandingan dengan aplikasi lain
- [Versi lengkap berkas ini](${SITE_URL}/llms-full.txt): data semua jalur dan tanya jawab

Kontak: ${LEGAL_CONFIG.supportEmail}`;

export function buildLlmsTxt(): string {
  const mountains = MOUNTAINS.map(
    (mountain) =>
      `- [${mountain.name}](${SITE_URL}/gunung/${mountain.slug}): ${formatMeters(mountain.elevationM)} mdpl, ${mountain.provinces.join(' dan ')}`,
  ).join('\n');
  return `${[INTRO, PRICING, LINKS, `## Gunung\n\n${mountains}`].join('\n\n')}\n`;
}

export function buildLlmsFullTxt(): string {
  const trails = MOUNTAINS.flatMap((mountain) =>
    mountain.trails.map(
      (trail) =>
        `| [${mountain.name}](${SITE_URL}/gunung/${mountain.slug}) | ${trail.via}${isTraverse(trail) ? ' (lintas)' : ''} | ${trail.province} | ${formatMeters(mountain.elevationM)} mdpl | ${formatKm(trail.distanceKm)} | ${formatMeters(trail.gainM)} m | ${formatWalkingTime(trail.estAscentMin)} |`,
    ),
  ).join('\n');
  const comparison = APP_COMPARISON.map(
    ({ app, offline, source }) => `- ${app}: ${offline}.${source ? ` Sumber: ${source.url}` : ''}`,
  ).join('\n');

  return `${[
    INTRO,
    PRICING,
    LINKS,
    `## Data jalur

| Gunung | Jalur | Provinsi | Ketinggian | Jarak | Total tanjakan | Waktu jalan |
| --- | --- | --- | --- | --- | --- | --- |
${trails}

Jarak dan tanjakan berasal dari rekaman GPX. ${WALKING_TIME_RULE}`,
    `## Dibandingkan aplikasi lain

${COVERAGE_NOTE} Dicek ${COMPARISON_CHECKED_ON}.

${comparison}`,
    `## Tanya jawab

${HIKER_FAQS.map((faq) => `### ${faq.question}\n\n${faq.answer}`).join('\n\n')}`,
  ].join('\n\n')}\n`;
}
