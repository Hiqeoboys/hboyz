export type AdminRole = 'user' | 'moderator' | 'admin';

export type ReportCategory = 'account' | 'chat' | 'bug';
export type ReportStatus = 'open' | 'in_review' | 'resolved' | 'dismissed';
export type VerificationStatus = 'pending' | 'approved' | 'rejected';
export type VerificationMethod = 'manual_ktm' | 'academic_email';
export type SosStatus = 'active' | 'cancelled' | 'resolved';
export type TrailStatus = 'open' | 'restricted' | 'closed';
export type DifficultyLevel = 'pemula' | 'menengah' | 'mahir';
export type GuidePolicy = 'optional' | 'recommended' | 'mandatory';
export type BookingType = 'online' | 'onsite' | 'both';

export interface AdminProfile {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: AdminRole;
}

export interface ProfileLite {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url?: string | null;
  role?: string | null;
}

export interface UserReportRow {
  id: string;
  reporter_id: string;
  target_user_id: string | null;
  reason: string;
  details: string | null;
  category: ReportCategory;
  status: ReportStatus;
  admin_notes: string | null;
  resolved_by: string | null;
  content_snippet: string | null;
  target_ref: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface StudentVerificationRow {
  id: string;
  user_id: string;
  full_name: string | null;
  institution_name: string;
  student_id_number: string | null;
  document_bucket: string;
  document_path: string | null;
  verification_method?: VerificationMethod | null;
  academic_email_domain?: string | null;
  status: VerificationStatus;
  rejection_reason: string | null;
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SosAlertRow {
  id: string;
  user_id: string;
  lat: number;
  lng: number;
  accuracy_m: number | null;
  altitude_m: number | null;
  battery_pct: number | null;
  sos_mode: string;
  category: number;
  mountain_name: string | null;
  area_label: string | null;
  local_time_hhmm: string | null;
  message: string | null;
  status: SosStatus;
  push_dispatched_at: string | null;
  created_at: string;
  received_at: string;
  cancelled_at: string | null;
  dispatch_count: number;
  delivery_status: string;
}

export interface AdminAuditLogRow {
  id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface MountainTrailGuideRow {
  trail_id: string;
  mountain_name: string;
  route_name: string;
  gpx_filename: string;
  distance_km: number | null;
  max_elevation_m: number | null;
  elevation_gain_m: number | null;
  estimated_ascent_minutes: number | null;
  estimated_descent_minutes: number | null;
  waypoint_names: string[];
  gpx_synced_at: string;
  trail_status: TrailStatus;
  trail_status_note: string | null;
  difficulty_level: DifficultyLevel | null;
  beginner_friendly: boolean | null;
  htm_estimate: string | null;
  htm_note: string | null;
  booking_type: BookingType | null;
  booking_url: string | null;
  booking_label: string | null;
  guide_policy: GuidePolicy | null;
  requirements: string[];
  water_source_info: string | null;
  facilities_info: string | null;
  safety_notes: string | null;
  verified_at: string | null;
  updated_at: string;
}

export function isGuideNeedsCompletion(
  guide: Pick<MountainTrailGuideRow, 'verified_at' | 'htm_estimate'>
): boolean {
  return guide.verified_at === null || !guide.htm_estimate?.trim();
}

export function formatDurationMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || minutes <= 0) return '-';
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hours > 0 && mins > 0) return `${hours} jam ${mins} mnt`;
  if (hours > 0) return `${hours} jam`;
  return `${mins} mnt`;
}

export function formatAdminTimestamp(iso: string | null | undefined): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    year: '2-digit',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${formatted} WIB`;
}

export function formatProfileLabel(
  profile: ProfileLite | null | undefined,
  fallbackId?: string | null
): string {
  if (profile) {
    const name = profile.full_name?.trim();
    const uname = profile.username?.trim();
    if (name && uname) return `${name} (@${uname})`;
    if (name) return name;
    if (uname) return `@${uname}`;
  }
  if (!fallbackId) return 'Tidak diketahui';
  return fallbackId.length > 12 ? `${fallbackId.slice(0, 8)}...` : fallbackId;
}

export function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function deriveSupabaseLogsUrl(): string | null {
  const raw = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim();
  if (!raw || raw.includes('YOUR_PROJECT_REF')) return null;
  try {
    const host = new URL(raw).hostname;
    const projectRef = host.split('.')[0];
    if (!projectRef) return null;
    return `https://supabase.com/dashboard/project/${projectRef}/logs/edge-logs`;
  } catch {
    return null;
  }
}

export async function fetchProfilesByIds(
  ids: (string | null | undefined)[],
  loader: (uniqueIds: string[]) => Promise<ProfileLite[]>
): Promise<Record<string, ProfileLite>> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id): id is string => Boolean(id && id.trim().length > 0)))
  );
  if (uniqueIds.length === 0) return {};
  const rows = await loader(uniqueIds);
  const map: Record<string, ProfileLite> = {};
  for (const row of rows) {
    map[row.id] = row;
  }
  return map;
}
