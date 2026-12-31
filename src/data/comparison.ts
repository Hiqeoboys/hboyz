import { GPX_CATALOG } from './gpx-catalog';

const MOUNTAIN_COUNT = new Set(GPX_CATALOG.map((trail) => trail.mountain)).size;

/** Tanggal terakhir sumber di bawah dibaca. Perbarui bersama isinya. */
export const COMPARISON_CHECKED_ON = '30 Desember 2026';

export interface AppComparison {
  app: string;
  offline: string;
  source: { label: string; url: string } | null;
}

export const COVERAGE_NOTE = `Hiqeo hanya memuat gunung Indonesia: ${GPX_CATALOG.length} jalur di ${MOUNTAIN_COUNT} gunung. AllTrails, Gaia GPS, dan Strava mencakup lebih banyak negara.`;

export const APP_COMPARISON: readonly AppComparison[] = [
  {
    app: 'Hiqeo',
    offline: '1 peta aktif gratis, tanpa batas dengan Hiqeo Plus',
    source: null,
  },
  {
    app: 'AllTrails',
    offline: 'Unduh peta butuh AllTrails Plus atau Peak',
    source: {
      label: 'Bantuan AllTrails',
      url: 'https://support.alltrails.com/hc/en-us/articles/37213318235028-How-to-download-maps-to-your-phone-for-offline-use',
    },
  },
  {
    app: 'Gaia GPS',
    offline: 'Unduh peta butuh Gaia GPS Premium',
    source: {
      label: 'Bantuan Gaia GPS',
      url: 'https://help.gaiagps.com/hc/en-us/articles/115003524547-Membership-Options-Free-Premium-and-Premium-with-Outside',
    },
  },
  {
    app: 'Strava',
    offline: 'Unduh rute butuh langganan, merekam tanpa sinyal gratis',
    source: {
      label: 'Bantuan Strava',
      url: 'https://support.strava.com/en-us/articles/17699138-how-do-i-use-strava-offline',
    },
  },
];
