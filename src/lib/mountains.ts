import { GPX_CATALOG, type GpxCatalogItem, type IndonesiaIslandRegion } from '@/data/gpx-catalog';
import { GPX_WAYPOINTS, type TrailPost } from '@/data/gpx-waypoints';

export interface Mountain {
  slug: string;
  name: string;
  elevationM: number;
  /** Diisi hanya bila elevasinya memakai sumber publik, bukan titik tertinggi GPX. */
  elevationSource: string | null;
  gpxHighestM: number;
  provinces: readonly string[];
  region: IndonesiaIslandRegion;
  lat: number;
  lng: number;
  trails: readonly GpxCatalogItem[];
}

/**
 * Elevasi puncak yang berbeda dari titik tertinggi GPX, dibaca dari Wikipedia Indonesia pada 30 Desember 2026.
 * Gunung yang tidak ada di sini memakai titik tertinggi GPX.
 */
const PUBLISHED_ELEVATIONS: Readonly<Record<string, readonly [elevationM: number, wikiPage: string]>> = {
  Batur: [1717, 'Gunung_Batur'],
  Binaiya: [3027, 'Gunung_Binaiya'],
  'Bukit Raya': [2278, 'Bukit_Raya'],
  Bukittunggul: [2212, 'Gunung_Bukit_Tunggul'],
  Burangrang: [2050, 'Gunung_Burangrang'],
  Latimojong: [3478, 'Gunung_Latimojong'],
  Liman: [2563, 'Gunung_Liman'],
  Manglayang: [1818, 'Gunung_Manglayang'],
  Pangrango: [3019, 'Gunung_Pangrango'],
  Prau: [2590, 'Gunung_Prau'],
  Raung: [3344, 'Gunung_Raung'],
  Welirang: [3156, 'Gunung_Welirang'],
};

/** Provinsi titik awal yang salah ditebak dari kotak koordinat. */
const PROVINCE_FIXES: Readonly<Record<string, string>> = {
  lawu_via_cemoro_sewu: 'Jawa Timur',
};

/** Puncaknya berada di provinsi lain dari titik awal jalurnya. */
const SUMMIT_PROVINCES: Readonly<Record<string, string>> = {
  'Bukit Raya': 'Kalimantan Tengah',
};

/** Katalog GPX dengan elevasi puncak dan provinsi yang sudah dikoreksi. */
export const TRAILS: readonly GpxCatalogItem[] = GPX_CATALOG.map((trail) => ({
  ...trail,
  maxEleM: PUBLISHED_ELEVATIONS[trail.mountain]?.[0] ?? trail.maxEleM,
  province: PROVINCE_FIXES[trail.id] ?? trail.province,
}));

export function mountainSlug(shortName: string): string {
  return shortName.toLowerCase().replace(/\s+/g, '-');
}

function toMountain(shortName: string, trails: readonly GpxCatalogItem[]): Mountain {
  const published = PUBLISHED_ELEVATIONS[shortName];
  const summitProvince = SUMMIT_PROVINCES[shortName];

  return {
    slug: mountainSlug(shortName),
    name: `Gunung ${shortName}`,
    elevationM: trails[0].maxEleM,
    elevationSource: published ? `https://id.wikipedia.org/wiki/${published[1]}` : null,
    gpxHighestM: Math.max(
      ...GPX_CATALOG.filter((trail) => trail.mountain === shortName).map((trail) => trail.maxEleM),
    ),
    provinces: [
      ...new Set([...trails.map((trail) => trail.province), ...(summitProvince ? [summitProvince] : [])]),
    ],
    region: trails[0].region,
    lat: trails[0].lat,
    lng: trails[0].lng,
    trails,
  };
}

export const MOUNTAINS: readonly Mountain[] = [...new Set(TRAILS.map((trail) => trail.mountain))].map(
  (name) => toMountain(name, TRAILS.filter((trail) => trail.mountain === name)),
);

export function findMountain(slug: string): Mountain | undefined {
  return MOUNTAINS.find((mountain) => mountain.slug === slug);
}

/** Pos sepanjang jalur. Pos tertinggi yang bernama puncak memakai elevasi puncak gunungnya. */
export function trailPosts(trail: GpxCatalogItem): readonly TrailPost[] {
  const posts = GPX_WAYPOINTS[trail.id] ?? [];
  const highest = Math.max(...posts.map((post) => post.eleM));
  return posts.map((post) =>
    post.eleM === highest && post.name.startsWith('Puncak') ? { ...post, eleM: trail.maxEleM } : post,
  );
}

/** Jalur lintas turun di sisi lain gunung, jadi waktunya bukan waktu ke puncak. */
export function isTraverse(trail: GpxCatalogItem): boolean {
  return trail.via.includes(' - ');
}

const intFormat = new Intl.NumberFormat('id-ID');
const kmFormat = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function formatMeters(value: number): string {
  return intFormat.format(value);
}

export function formatKm(value: number): string {
  return `${kmFormat.format(value)} km`;
}

/** Dibulatkan ke 5 menit karena rumusnya hanya perkiraan. */
export function formatWalkingTime(minutes: number): string {
  const rounded = Math.round(minutes / 5) * 5;
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return [hours > 0 && `${hours} jam`, rest > 0 && `${rest} menit`].filter(Boolean).join(' ');
}
