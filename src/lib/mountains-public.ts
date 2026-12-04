import { createClient } from '@supabase/supabase-js';
import { GPX_CATALOG, type GpxCatalogItem } from '@/data/gpx-catalog';

export interface PublicMountainTrail {
  trail_id: string;
  mountain_name: string;
  route_name: string;
  max_elevation_m: number | null;
  distance_km: number | null;
  trail_status: string;
  htm_estimate: string | null;
  difficulty_level: string | null;
  verified_at: string | null;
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

function createPublicSupabaseClient() {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  if (
    !url ||
    !key ||
    url.includes('YOUR_PROJECT_REF') ||
    key.includes('YOUR_SUPABASE')
  ) {
    return null;
  }

  // Cookie-free public anon client keeps ISR (revalidate = 300) active.
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function getPublicMountainCatalog(): Promise<PublicMountainCatalogResult> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return EMPTY_CATALOG;
  }

  try {
    const [totalRes, openRes, verifiedRes, rowsRes] = await Promise.all([
      supabase
        .from('mountain_trail_guides')
        .select('trail_id', { count: 'exact', head: true }),
      supabase
        .from('mountain_trail_guides')
        .select('trail_id', { count: 'exact', head: true })
        .eq('trail_status', 'open'),
      supabase
        .from('mountain_trail_guides')
        .select('trail_id', { count: 'exact', head: true })
        .not('verified_at', 'is', null),
      supabase
        .from('mountain_trail_guides')
        .select(
          'trail_id, mountain_name, route_name, max_elevation_m, distance_km, trail_status, htm_estimate, difficulty_level, verified_at'
        )
        .eq('trail_status', 'open')
        .order('verified_at', { ascending: false, nullsFirst: false })
        .order('max_elevation_m', { ascending: false, nullsFirst: false })
        .limit(200),
    ]);

    if (rowsRes.error) {
      return EMPTY_CATALOG;
    }

    const candidates = (rowsRes.data ?? []) as PublicMountainTrail[];
    const seenMountains = new Set<string>();
    const featured: PublicMountainTrail[] = [];

    for (const row of candidates) {
      const normalizedMountain = row.mountain_name.trim().toLowerCase();
      if (seenMountains.has(normalizedMountain)) continue;
      seenMountains.add(normalizedMountain);
      featured.push(row);
      if (featured.length >= 6) break;
    }

    if (featured.length < 6) {
      const selectedIds = new Set(featured.map((item) => item.trail_id));
      for (const row of candidates) {
        if (selectedIds.has(row.trail_id)) continue;
        featured.push(row);
        if (featured.length >= 6) break;
      }
    }

    return {
      available: true,
      totalCount: totalRes.count ?? candidates.length,
      openCount: openRes.count ?? candidates.length,
      verifiedCount:
        verifiedRes.count ?? candidates.filter((item) => item.verified_at !== null).length,
      featured,
    };
  } catch {
    return EMPTY_CATALOG;
  }
}

interface SupabaseGuideRow {
  trail_id: string;
  mountain_name: string;
  route_name: string;
  gpx_filename: string | null;
  distance_km: number | null;
  max_elevation_m: number | null;
  elevation_gain_m: number | null;
  waypoint_names: unknown;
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

// Menggabungkan katalog statis GPX dengan baris live Supabase agar jalur baru tampil otomatis.
export async function getPublicOfflineCatalogRoutes(): Promise<readonly GpxCatalogItem[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return GPX_CATALOG;
  }

  try {
    const res = await supabase
      .from('mountain_trail_guides')
      .select(
        'trail_id, mountain_name, route_name, gpx_filename, distance_km, max_elevation_m, elevation_gain_m, waypoint_names'
      )
      .order('mountain_name', { ascending: true })
      .order('route_name', { ascending: true })
      .limit(200);

    if (res.error || !Array.isArray(res.data)) {
      return GPX_CATALOG;
    }

    const staticByFile = new Map<string, GpxCatalogItem>();
    const staticByPair = new Map<string, GpxCatalogItem>();
    for (const item of GPX_CATALOG) {
      staticByFile.set(item.fileName.toLowerCase(), item);
      staticByPair.set(normalizePairKey(item.mountain, item.via), item);
    }

    const merged = new Map<string, GpxCatalogItem>();
    for (const item of GPX_CATALOG) {
      merged.set(normalizePairKey(item.mountain, item.via), item);
    }

    for (const row of res.data as SupabaseGuideRow[]) {
      const fileKey = (row.gpx_filename || '').trim().toLowerCase();
      const pairKey = normalizePairKey(row.mountain_name, row.route_name);
      const matched = (fileKey ? staticByFile.get(fileKey) : undefined) ?? staticByPair.get(pairKey);
      if (matched) {
        merged.set(normalizePairKey(matched.mountain, matched.via), {
          ...matched,
          distanceKm: row.distance_km ?? matched.distanceKm,
          maxEleM: row.max_elevation_m ?? matched.maxEleM,
          gainM: row.elevation_gain_m ?? matched.gainM,
        });
        continue;
      }

      const shortMountain = row.mountain_name
        .replace(/^(?:gunung|gn\.?|mt\.?)\s+/i, '')
        .trim();
      const shortVia = row.route_name
        .replace(/^(?:via|jalur)\s+/i, '')
        .trim();
      const wps = Array.isArray(row.waypoint_names) ? row.waypoint_names.length : 0;
      merged.set(pairKey, {
        id: row.trail_id,
        mountain: shortMountain || row.mountain_name,
        via: shortVia || row.route_name,
        fileName: row.gpx_filename || `${row.trail_id}.gpx`,
        distanceKm: row.distance_km ?? 0,
        startEleM: 0,
        maxEleM: row.max_elevation_m ?? 0,
        gainM: row.elevation_gain_m ?? 0,
        trackpointCount: 0,
        waypointCount: wps,
      });
    }

    return Array.from(merged.values()).sort((a, b) =>
      `${a.mountain} ${a.via}`.localeCompare(`${b.mountain} ${b.via}`, 'id')
    );
  } catch {
    return GPX_CATALOG;
  }
}
