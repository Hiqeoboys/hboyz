import type { GpxCatalogItem } from '@/data/gpx-catalog';
import { TRAILS } from '@/lib/mountains';

export interface PublicMountainTrail {
  trail_id: string;
  mountain_name: string;
  route_name: string;
  gpx_filename?: string | null;
  max_elevation_m: number | null;
  elevation_gain_m?: number | null;
  distance_km: number | null;
  trail_status: string;
  htm_estimate: string | null;
  difficulty_level: string | null;
  verified_at: string | null;
  waypoint_names?: unknown;
  trail_status_note?: string | null;
  htm_note?: string | null;
  booking_type?: string | null;
  booking_url?: string | null;
  booking_label?: string | null;
  guide_policy?: string | null;
  requirements?: unknown;
}

export interface PublicMountainCatalogResult {
  available: boolean;
  totalCount: number;
  openCount: number;
  verifiedCount: number;
  featured: PublicMountainTrail[];
}

const EMPTY_CATALOG: PublicMountainCatalogResult = {
  available: false,
  totalCount: 0,
  openCount: 0,
  verifiedCount: 0,
  featured: [],
};

function getPublicServerApiUrl(): string | null {
  const raw = (
    process.env.HIQEO_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  if (!raw || raw.includes('YOUR_')) return null;
  return raw;
}

async function fetchCatalogTrails(): Promise<PublicMountainTrail[] | null> {
  const baseUrl = getPublicServerApiUrl();
  if (!baseUrl) return null;

  try {
    // Cookie-free public endpoint keeps ISR (revalidate = 300) active.
    const res = await fetch(`${baseUrl}/v1/catalog/mountains`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as { trails?: PublicMountainTrail[] };
    return Array.isArray(payload?.trails) ? payload.trails : null;
  } catch {
    return null;
  }
}

export async function getPublicMountainCatalog(): Promise<PublicMountainCatalogResult> {
  const rows = await fetchCatalogTrails();
  if (!rows) {
    return EMPTY_CATALOG;
  }

  const openRows = rows
    .filter((item) => item.trail_status === 'open')
    .sort((a, b) => {
      const aVer = a.verified_at ? Date.parse(a.verified_at) : -1;
      const bVer = b.verified_at ? Date.parse(b.verified_at) : -1;
      if (bVer !== aVer) return bVer - aVer;
      return (b.max_elevation_m ?? -1) - (a.max_elevation_m ?? -1);
    });

  const seenMountains = new Set<string>();
  const featured: PublicMountainTrail[] = [];

  for (const row of openRows) {
    const normalizedMountain = row.mountain_name.trim().toLowerCase();
    if (seenMountains.has(normalizedMountain)) continue;
    seenMountains.add(normalizedMountain);
    featured.push(row);
    if (featured.length >= 6) break;
  }

  if (featured.length < 6) {
    const selectedIds = new Set(featured.map((item) => item.trail_id));
    for (const row of openRows) {
      if (selectedIds.has(row.trail_id)) continue;
      featured.push(row);
      if (featured.length >= 6) break;
    }
  }

  return {
    available: true,
    totalCount: rows.length,
    openCount: openRows.length,
    verifiedCount: rows.filter((item) => item.verified_at !== null).length,
    featured: featured.map((row) => ({
      ...row,
      max_elevation_m: matchTrail(row)?.maxEleM ?? row.max_elevation_m,
    })),
  };
}

function normalizePairKey(mountain: string, route: string): string {
  const m = mountain
    .toLowerCase()
    .replace(/^(?:gunung|gn\.?|mt\.?)\s+/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const r = route
    .toLowerCase()
    .replace(/^(?:via|jalur)\s+/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return `${m}::${r}`;
}

const TRAIL_BY_FILE = new Map(TRAILS.map((trail) => [trail.fileName.toLowerCase(), trail]));
const TRAIL_BY_PAIR = new Map(
  TRAILS.map((trail) => [normalizePairKey(trail.mountain, trail.via), trail]),
);

export function matchTrail(row: PublicMountainTrail): GpxCatalogItem | undefined {
  return (
    TRAIL_BY_FILE.get((row.gpx_filename || '').trim().toLowerCase()) ??
    TRAIL_BY_PAIR.get(normalizePairKey(row.mountain_name, row.route_name))
  );
}

/** Info jalur dari backend per id katalog GPX. Kosong bila API tidak menjawab. */
export async function getLiveTrailInfo(): Promise<ReadonlyMap<string, PublicMountainTrail>> {
  const info = new Map<string, PublicMountainTrail>();
  for (const row of (await fetchCatalogTrails()) ?? []) {
    const trail = matchTrail(row);
    if (trail) info.set(trail.id, row);
  }
  return info;
}

// Menggabungkan katalog statis GPX dengan baris live backend Hiqeo agar jalur baru tampil otomatis.
export async function getPublicOfflineCatalogRoutes(): Promise<readonly GpxCatalogItem[]> {
  const rows = await fetchCatalogTrails();
  if (!rows) {
    return TRAILS;
  }

  const merged = new Map<string, GpxCatalogItem>();
  for (const item of TRAILS) {
    merged.set(normalizePairKey(item.mountain, item.via), item);
  }

  for (const row of rows) {
    // shortcut: angka jalur yang dikenal selalu dari GPX supaya sama di semua halaman; jalankan ulang ekstraktor bila GPX di server berubah.
    if (matchTrail(row)) continue;
    const pairKey = normalizePairKey(row.mountain_name, row.route_name);

    const shortMountain = row.mountain_name
      .replace(/^(?:gunung|gn\.?|mt\.?)\s+/i, '')
      .trim();
    const shortVia = row.route_name
      .replace(/^(?:via|jalur)\s+/i, '')
      .trim();
    const wps = Array.isArray(row.waypoint_names) ? row.waypoint_names.length : 0;
    const distanceKm = row.distance_km ?? 0;
    const gainM = row.elevation_gain_m ?? 0;
    const estAscentMin = Math.max(
      30,
      Math.min(1440, Math.round(((distanceKm / 5.0) + (gainM / 600.0)) * 60.0)),
    );
    merged.set(pairKey, {
      id: row.trail_id,
      mountain: shortMountain || row.mountain_name,
      via: shortVia || row.route_name,
      fileName: row.gpx_filename || `${row.trail_id}.gpx`,
      province: 'Indonesia',
      region: 'Jawa',
      lat: -7.5,
      lng: 110.5,
      startLat: -7.5,
      startLng: 110.5,
      distanceKm,
      startEleM: 0,
      maxEleM: row.max_elevation_m ?? 0,
      gainM,
      estAscentMin,
      trackpointCount: 0,
      waypointCount: wps,
      elevationProfile: [0, 20, 45, 72, 100],
      trailCoords: [[-7.5, 110.5], [-7.5, 110.5]],
    });
  }

  return Array.from(merged.values()).sort((a, b) =>
    `${a.mountain} ${a.via}`.localeCompare(`${b.mountain} ${b.via}`, 'id'),
  );
}
