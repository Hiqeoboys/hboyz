import { requireAdminPageSession } from '@/lib/admin/auth';
import type { MountainTrailGuideRow } from '@/lib/admin/types';
import { MountainsManager } from '@/components/admin/MountainsManager';

const MOUNTAIN_GUIDE_SELECT =
  'trail_id, mountain_name, route_name, gpx_filename, distance_km, max_elevation_m, elevation_gain_m, estimated_ascent_minutes, estimated_descent_minutes, waypoint_names, gpx_synced_at, trail_status, trail_status_note, difficulty_level, beginner_friendly, htm_estimate, htm_note, booking_type, booking_url, booking_label, guide_policy, requirements, water_source_info, facilities_info, safety_notes, verified_at, updated_at';

function toStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

export default async function AdminMountainsPage() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  const { data, error } = await supabase
    .from('mountain_trail_guides')
    .select(MOUNTAIN_GUIDE_SELECT)
    .order('mountain_name', { ascending: true })
    .order('route_name', { ascending: true });

  const guides: MountainTrailGuideRow[] = (data ?? []).map((row) => {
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

  return (
    <MountainsManager
      initialGuides={guides}
      loadError={error?.message ?? null}
    />
  );
}
