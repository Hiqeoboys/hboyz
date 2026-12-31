import type { MetadataRoute } from 'next';
import { MOUNTAINS } from '@/lib/mountains';
import { SITE_URL } from '@/lib/seo';

const PAGES = [
  '',
  '/fitur',
  '/eksplorasi',
  '/langganan',
  '/gunung',
  '/peta-offline',
  '/protokol-sos',
  '/unduh',
  '/tentang',
];

// Sama dengan `LEGAL_CONFIG.lastUpdated`. Halaman lain tanpa tanggal, karena waktu build bukan tanggal perubahan isi.
const LEGAL_LAST_MODIFIED = '2026-12-12';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PAGES.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...MOUNTAINS.map(({ slug }) => ({ url: `${SITE_URL}/gunung/${slug}` })),
    ...['/privasi', '/syarat', '/cookie'].map((path) => ({
      url: `${SITE_URL}${path}`,
      lastModified: LEGAL_LAST_MODIFIED,
    })),
  ];
}
