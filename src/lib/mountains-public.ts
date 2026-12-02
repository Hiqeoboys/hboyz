import { createClient } from '@supabase/supabase-js';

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

export async function getPublicMountainCatalog(): Promise<PublicMountainCatalogResult> {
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
    return EMPTY_CATALOG;
  }

  try {
    // Cookie-free public anon client keeps ISR (revalidate = 300) active on `/`.
    const supabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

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
        .limit(18),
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
