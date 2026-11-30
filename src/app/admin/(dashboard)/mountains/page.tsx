import { Suspense } from 'react';
import { requireAdminPageSession } from '@/lib/admin/auth';
import { isGuideNeedsCompletion, type MountainTrailGuideRow } from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { MountainsManager } from '@/components/admin/MountainsManager';

const MOUNTAIN_GUIDE_SELECT =
  'trail_id, mountain_name, route_name, gpx_filename, distance_km, max_elevation_m, elevation_gain_m, estimated_ascent_minutes, estimated_descent_minutes, waypoint_names, gpx_synced_at, trail_status, trail_status_note, difficulty_level, beginner_friendly, htm_estimate, htm_note, booking_type, booking_url, booking_label, guide_policy, requirements, water_source_info, facilities_info, safety_notes, verified_at, updated_at';

function toStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

async function MountainsDataSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  const [rowsRes, totalRes, verifiedRes, needsCompletionRes, closedRes] = await Promise.all([
    supabase
      .from('mountain_trail_guides')
      .select(MOUNTAIN_GUIDE_SELECT)
      .order('mountain_name', { ascending: true })
      .order('route_name', { ascending: true })
      .limit(200),
    supabase.from('mountain_trail_guides').select('trail_id', { count: 'exact', head: true }),
    supabase
      .from('mountain_trail_guides')
      .select('trail_id', { count: 'exact', head: true })
      .not('verified_at', 'is', null),
    supabase
      .from('mountain_trail_guides')
      .select('trail_id', { count: 'exact', head: true })
      .or('verified_at.is.null,htm_estimate.is.null'),
    supabase
      .from('mountain_trail_guides')
      .select('trail_id', { count: 'exact', head: true })
      .eq('trail_status', 'closed'),
  ]);

  const guides: MountainTrailGuideRow[] = (rowsRes.data ?? []).map((row) => {
    const typed = row as Omit<MountainTrailGuideRow, 'waypoint_names' | 'requirements'> & {
      waypoint_names: unknown;
      requirements: unknown;
    };
    return {
      ...typed,
      waypoint_names: toStringArray(typed.waypoint_names),
      requirements: toStringArray(typed.requirements),
    };
  });

  const initialCounts = {
    total: totalRes.count ?? guides.length,
    verified: verifiedRes.count ?? guides.filter((g) => g.verified_at !== null).length,
    needsCompletion:
      needsCompletionRes.count ?? guides.filter((g) => isGuideNeedsCompletion(g)).length,
    closed: closedRes.count ?? guides.filter((g) => g.trail_status === 'closed').length,
  };

  return (
    <MountainsManager
      initialGuides={guides}
      initialCounts={initialCounts}
      loadError={rowsRes.error?.message ?? null}
    />
  );
}

export default function AdminMountainsPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-[0.16em] text-alpineTeal">
          Kurasi Jalur Pendakian
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">
          Info Gunung &amp; Perizinan
        </h1>
      </div>

      <Suspense fallback={<AdminTableContentSkeleton showStats />}>
        <MountainsDataSection />
      </Suspense>
    </div>
  );
}
