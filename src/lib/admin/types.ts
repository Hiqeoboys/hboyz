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
  target_table?: string | null;
  target_id: string;
  before_snapshot?: Record<string, unknown> | null;
  after_snapshot?: Record<string, unknown> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  admin_username?: string | null;
  admin_email?: string | null;
}

export type AdminDbColumnType =
  | 'uuid'
  | 'text'
  | 'boolean'
  | 'integer'
  | 'number'
  | 'timestamptz'
  | 'enum'
  | 'text_list';

export type AdminDbDeleteMode = 'none' | 'soft' | 'typed_confirm';
export type AdminDbFilterOp = 'eq' | 'neq' | 'gte' | 'lte' | 'ilike' | 'is_null' | 'not_null';

export interface AdminDbFilter {
  col: string;
  op: AdminDbFilterOp;
  val?: string;
}

export interface AdminDbColumnDescriptor {
  name: string;
  label: string;
  type: AdminDbColumnType;
  enumValues: string[] | null;
  /** Pilihan yang boleh ditulis admin, bila lebih sempit daripada `enumValues`. */
  writeValues: string[] | null;
  nullable: boolean;
  maxLength: number | null;
  min: number | null;
  max: number | null;
  httpsOnly: boolean;
  editable: boolean;
  creatable: boolean;
  requiredOnCreate: boolean;
  searchable: boolean;
  filterable: boolean;
  sortable: boolean;
  maskedInList: boolean;
}

export interface AdminDbTableDescriptor {
  name: string;
  label: string;
  description: string;
  category: 'users' | 'catalog' | 'moderation' | 'community' | 'activity';
  primaryKey: string;
  primaryKeyType: 'uuid' | 'text' | 'bigint';
  defaultSort: {
    column: string;
    direction: 'ASC' | 'DESC';
  };
  sensitiveRead: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  deleteMode: AdminDbDeleteMode;
  softDeleteLabel: string | null;
  columns: AdminDbColumnDescriptor[];
}

export interface AdminDbTablesResponse {
  tables: AdminDbTableDescriptor[];
  excludedTables: string[];
  roleIsolation: 'dedicated_pool' | 'shared_fallback';
  maxRowsPerRequest: number;
}

export interface AdminDbRowsResponse {
  table: string;
  rows: Record<string, unknown>[];
  hasMore: boolean;
  nextCursor: string | null;
  limit: number;
  sortCol: string;
  sortDir: 'ASC' | 'DESC';
}

export type ErrorLogSource = 'backend' | 'flutter' | 'web';
export type ErrorLogLevel = 'warn' | 'error' | 'fatal';
export type SecuritySeverity = 'low' | 'medium' | 'high' | 'critical';
export type SecurityEventStatus = 'open' | 'acknowledged' | 'mitigated' | 'false_positive';
export type SecurityEventType =
  | 'auth_bruteforce'
  | 'rate_limit_spike'
  | 'injection_probe'
  | 'idor_enumeration'
  | 'honeypot_hit'
  | 'scraper_anomaly'
  | 'gps_speed_anomaly'
  | 'leaderboard_manipulation'
  | 'token_reuse_detected'
  | 'ir_state_change';

export interface AppErrorLogRow {
  id: string;
  source: ErrorLogSource;
  level: ErrorLogLevel;
  error_code: string | null;
  message: string;
  stack_trace: string | null;
  fingerprint: string;
  route: string | null;
  http_method: string | null;
  http_status: number | null;
  user_id: string | null;
  user_username?: string | null;
  user_full_name?: string | null;
  ip_hash: string | null;
  app_version: string | null;
  platform: string | null;
  request_id: string | null;
  metadata: Record<string, unknown> | null;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
}

export interface SecurityEventRow {
  id: string;
  event_type: SecurityEventType;
  severity: SecuritySeverity;
  risk_score: number;
  status: SecurityEventStatus;
  ip_address: string | null;
  ip_hash: string;
  user_id: string | null;
  user_username?: string | null;
  user_full_name?: string | null;
  http_method: string | null;
  target_endpoint: string;
  user_agent: string | null;
  evidence_summary: string;
  evidence_metadata: Record<string, unknown> | null;
  mitigated_action: string | null;
  handled_by: string | null;
  handler_username?: string | null;
  handled_at: string | null;
  handler_notes: string | null;
  created_at: string;
}

export interface BlockedIpRow {
  id: string;
  ip_address: string;
  ip_hash: string;
  reason: string;
  blocked_by: string;
  blocked_by_username?: string | null;
  expires_at: string;
  revoked_at: string | null;
  revoked_by: string | null;
  created_at: string;
  is_active: boolean;
}

export interface MonitoringSummaryResponse {
  errors24h: {
    total_24h: number;
    fatal_24h: number;
    error_24h: number;
    warn_24h: number;
    backend_24h: number;
    flutter_24h: number;
    web_24h: number;
    unresolved_24h: number;
  };
  security24h: {
    total_24h: number;
    critical_open_24h: number;
    high_open_24h: number;
    open_total: number;
    mitigated_24h: number;
    avg_mitigation_sec: number | null;
  };
  activeIpBlocks: number;
  topOffendingIps: Array<{
    ip_address: string | null;
    ip_hash: string;
    event_count: number;
    max_risk_score: number;
    critical_count: number;
    last_seen: string;
    is_blocked: boolean;
  }>;
  topOffendingAccounts: Array<{
    user_id: string;
    username: string | null;
    full_name: string | null;
    role: string | null;
    event_count: number;
    max_risk_score: number;
    last_seen: string;
  }>;
  hourlyTrend: Array<{
    bucket: string;
    error_count: number;
    security_count: number;
  }>;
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

export type PlanCategory = 'ticket' | 'monthly' | 'student' | 'annual' | 'lifetime' | 'other';

/** Respons `GET /v1/admin/stats`. Hari dan bulan mengikuti WIB; pembanding `null` berarti datanya belum cukup. */
export interface AdminStats {
  generatedAt: string;
  active: {
    dau: number;
    wau: number;
    mau: number;
    total: number;
    trackedSince: string | null;
    yesterday: number | null;
    dayBefore: number | null;
    previousWau: number | null;
    previousMau: number | null;
    daily: Array<{ day: string; users: number }>;
  };
  subscribers: Array<{
    category: PlanCategory;
    active: number;
    paid: number;
    granted: number;
    unrecorded: number;
    buyers: number;
    repeatBuyers: number;
  }>;
  revenue: {
    currentMonth: string;
    months: Array<{ month: string; amount: number; orders: number; refunded: number }>;
    previousMonthToDate: number;
    previousYearToDate: number;
  };
  mountains: {
    items: Array<{ name: string; hikes: number; hikers: number; lastHikedAt: string | null }>;
    tooShort: number;
    unknownMountain: number;
  };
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

export function deriveApiHealthUrl(): string | null {
  const raw = (
    process.env.HIQEO_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  if (!raw || raw.includes('YOUR_')) return null;
  try {
    const parsed = new URL(raw);
    return `${parsed.origin}/health`;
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

export interface AdminDbSchemaResponse {
  table: string;
  columns: Array<{
    name: string;
    data_type: string;
    nullable: boolean;
    default_value: string | null;
  }>;
  constraints: Array<{
    name: string;
    type: 'p' | 'u' | 'f' | 'c';
    definition: string;
    columns: string[];
  }>;
  dependents: Array<{ table: string; on_delete: string }>;
}

export interface AdminSubscription {
  profile: {
    id: string;
    username: string | null;
    full_name: string | null;
    is_plus: boolean;
    plus_plan_id: string | null;
    plus_started_at: string | null;
    plus_expires_at: string | null;
    student_verified_at: string | null;
    active: boolean;
  };
  history: Array<{
    id: string;
    plan_id: string;
    plan_title: string | null;
    status: 'active' | 'expired' | 'cancelled' | 'grace' | 'refunded';
    started_at: string;
    expires_at: string | null;
    amount_idr: number;
    source: 'manual_grant' | 'manual_payment' | 'play_billing' | 'midtrans';
    provider_order_id: string | null;
    paid_at: string | null;
    created_at: string;
  }>;
  plans: Array<{
    id: string;
    title: string;
    priceIdr: number | null;
    durationDays: number | null;
  }>;
}

export interface AdminSubscriptionPayment {
  amount_idr: number;
  paid_at: string;
  provider_order_id: string | null;
}

export type AdminSubscriptionChange =
  | {
      action: 'activate';
      body: { plan_id: string; expires_at: string | null; payment: AdminSubscriptionPayment | null };
    }
  | { action: 'extend'; body: { days: number; payment: AdminSubscriptionPayment | null } }
  | { action: 'revoke'; body: { refund: boolean } };
