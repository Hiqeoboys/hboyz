'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_SESSION_COOKIE,
} from '@/lib/api/security';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  getServerApiBaseUrl,
  revokeAdminSessionWithApi,
  serverApiFetch,
} from '@/lib/api/server';
import { AdminAuthError, requireAdminUser } from '@/lib/admin/auth';
import { sendAdminAlertWebhook } from '@/lib/admin-webhook';
import type {
  AdminDbFilter,
  AdminDbRowsResponse,
  AdminDbSchemaResponse,
  AdminSubscription,
  AdminSubscriptionChange,
  AppErrorLogRow,
  BlockedIpRow,
  BookingType,
  DifficultyLevel,
  GuidePolicy,
  MonitoringSummaryResponse,
  MountainTrailGuideRow,
  ReportStatus,
  SecurityEventRow,
  SecurityEventStatus,
  TrailStatus,
} from '@/lib/admin/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TRAIL_ID_REGEX = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
const ALLOWED_REPORT_STATUSES = new Set<ReportStatus>([
  'open',
  'in_review',
  'resolved',
  'dismissed',
]);
const ALLOWED_TRAIL_STATUSES = new Set<TrailStatus>(['open', 'restricted', 'closed']);
const ALLOWED_DIFFICULTIES = new Set<DifficultyLevel>(['pemula', 'menengah', 'mahir']);
const ALLOWED_GUIDE_POLICIES = new Set<GuidePolicy>(['optional', 'recommended', 'mandatory']);
const ALLOWED_BOOKING_TYPES = new Set<BookingType>(['online', 'onsite', 'both']);

function toNullableText(value: string | null | undefined, maxLength: number): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLength) : null;
}

function normalizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().slice(0, 80);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 25) break;
  }
  return out;
}

function safeActionError(context: string, error: unknown, fallback: string): string {
  if (error instanceof AdminAuthError) {
    return error.message;
  }
  console.error(`[admin.action:${context}]`, error);
  return fallback;
}

export interface ActionResult {
  ok: boolean;
  message: string;
}

export interface ReportActionResult extends ActionResult {
  updatedAt?: string;
  resolvedBy?: string | null;
}

export interface VerificationActionResult extends ActionResult {
  reviewedAt?: string;
  reviewedBy?: string;
  documentPurged?: boolean;
}

export async function updateReportStatusAction(input: {
  reportId: string;
  status: ReportStatus;
  adminNotes: string;
}): Promise<ReportActionResult> {
  try {
    const { profile } = await requireAdminUser(['admin', 'moderator']);
    if (!UUID_REGEX.test(input.reportId)) {
      return { ok: false, message: 'ID laporan tidak valid.' };
    }
    if (!ALLOWED_REPORT_STATUSES.has(input.status)) {
      return { ok: false, message: 'Status laporan tidak dikenali.' };
    }

    const cleanNotes = input.adminNotes.trim().slice(0, 2000);
    const apiRes = await serverApiFetch<{
      updatedAt?: string;
      resolvedBy?: string | null;
    }>(`/v1/admin/reports/${input.reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: input.status,
        admin_notes: cleanNotes || null,
      }),
    });

    if (!apiRes.ok) {
      return {
        ok: false,
        message: apiRes.errorMessage || 'Gagal memperbarui status laporan.',
      };
    }

    const nowIso = apiRes.data?.updatedAt ?? new Date().toISOString();
    const resolvedBy =
      apiRes.data?.resolvedBy !== undefined
        ? apiRes.data.resolvedBy
        : input.status === 'resolved' || input.status === 'dismissed'
          ? profile.id
          : null;

    await sendAdminAlertWebhook({
      event: 'admin.report.updated',
      severity: input.status === 'resolved' ? 'info' : 'warning',
      title: `Laporan Diperbarui: ${input.status.toUpperCase()}`,
      summary: cleanNotes || 'Status laporan moderasi diperbarui oleh tim operasional.',
      fields: {
        report_id: input.reportId,
        status: input.status,
        actor: profile.username ? `@${profile.username}` : profile.id,
      },
    }).catch(() => {});

    revalidatePath('/admin');
    revalidatePath('/admin/reports');
    revalidatePath('/admin/audit');

    return {
      ok: true,
      message: 'Status laporan dan log audit tersimpan.',
      updatedAt: nowIso,
      resolvedBy,
    };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('updateReportStatus', error, 'Gagal memproses laporan.'),
    };
  }
}

export async function reviewStudentVerificationAction(input: {
  verificationId: string;
  decision: 'approved' | 'rejected';
  rejectionReason: string;
  adminNotes: string;
}): Promise<VerificationActionResult> {
  try {
    const { profile } = await requireAdminUser(['admin']);
    if (!UUID_REGEX.test(input.verificationId)) {
      return { ok: false, message: 'ID verifikasi tidak valid.' };
    }
    if (input.decision !== 'approved' && input.decision !== 'rejected') {
      return { ok: false, message: 'Keputusan verifikasi tidak valid.' };
    }

    const cleanReason = input.rejectionReason.trim().slice(0, 500);
    const cleanNotes = input.adminNotes.trim().slice(0, 2000);

    if (input.decision === 'rejected' && cleanReason.length < 3) {
      return {
        ok: false,
        message: 'Isi alasan penolakan minimal 3 karakter sebelum menolak verifikasi.',
      };
    }

    const apiRes = await serverApiFetch<{
      ok?: boolean;
      reviewedAt?: string;
      reviewedBy?: string;
      documentPurged?: boolean;
    }>(`/v1/admin/verifications/${input.verificationId}/review`, {
      method: 'POST',
      body: JSON.stringify({
        decision: input.decision,
        rejection_reason: input.decision === 'rejected' ? cleanReason : null,
        admin_notes: cleanNotes || null,
        purge_document: true,
      }),
    });

    if (!apiRes.ok) {
      return {
        ok: false,
        message: apiRes.errorMessage || 'Gagal menyimpan keputusan verifikasi.',
      };
    }

    const auditAction =
      input.decision === 'approved'
        ? 'student_verification.approved'
        : 'student_verification.rejected';

    await sendAdminAlertWebhook({
      event: `admin.${auditAction}`,
      severity: 'info',
      title: `Verifikasi Mahasiswa ${input.decision === 'approved' ? 'Disetujui' : 'Ditolak'}`,
      summary:
        input.decision === 'rejected'
          ? `Alasan: ${cleanReason}`
          : 'Pengajuan status mahasiswa diverifikasi.',
      fields: {
        verification_id: input.verificationId,
        decision: input.decision,
        actor: profile.username ? `@${profile.username}` : profile.id,
      },
    }).catch(() => {});

    revalidatePath('/admin');
    revalidatePath('/admin/verifications');
    revalidatePath('/admin/audit');

    return {
      ok: true,
      message:
        input.decision === 'approved'
          ? 'Verifikasi mahasiswa disetujui dan dokumen KTM dihapus otomatis.'
          : 'Verifikasi mahasiswa ditolak, dicatat ke audit, dan dokumen KTM dihapus otomatis.',
      reviewedAt: apiRes.data?.reviewedAt ?? new Date().toISOString(),
      reviewedBy: apiRes.data?.reviewedBy ?? profile.id,
      documentPurged: apiRes.data?.documentPurged ?? true,
    };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError(
        'reviewStudentVerification',
        error,
        'Gagal memperbarui verifikasi.',
      ),
    };
  }
}

export interface UpdateMountainGuideInput {
  trailId: string;
  trailStatus: TrailStatus;
  trailStatusNote: string;
  difficultyLevel: DifficultyLevel | '';
  beginnerFriendly: boolean;
  guidePolicy: GuidePolicy | '';
  htmEstimate: string;
  htmNote: string;
  bookingType: BookingType | '';
  bookingLabel: string;
  bookingUrl: string;
  requirements: string[];
  waterSourceInfo: string;
  facilitiesInfo: string;
  safetyNotes: string;
  verifyAction: 'draft' | 'verify' | 'unverify';
}

export interface MountainGuideActionResult extends ActionResult {
  guide?: MountainTrailGuideRow;
}

export async function updateMountainGuideAction(
  input: UpdateMountainGuideInput,
): Promise<MountainGuideActionResult> {
  try {
    await requireAdminUser(['admin']);

    if (!TRAIL_ID_REGEX.test(input.trailId)) {
      return { ok: false, message: 'ID jalur gunung tidak valid.' };
    }
    if (!ALLOWED_TRAIL_STATUSES.has(input.trailStatus)) {
      return { ok: false, message: 'Status jalur tidak dikenali.' };
    }

    const difficultyLevel = input.difficultyLevel || null;
    if (difficultyLevel !== null && !ALLOWED_DIFFICULTIES.has(difficultyLevel)) {
      return { ok: false, message: 'Tingkat kesulitan jalur tidak dikenali.' };
    }

    const guidePolicy = input.guidePolicy || null;
    if (guidePolicy !== null && !ALLOWED_GUIDE_POLICIES.has(guidePolicy)) {
      return { ok: false, message: 'Kebijakan pemandu tidak dikenali.' };
    }

    const bookingType = input.bookingType || null;
    if (bookingType !== null && !ALLOWED_BOOKING_TYPES.has(bookingType)) {
      return { ok: false, message: 'Jenis booking tidak dikenali.' };
    }

    const rawBookingUrl = toNullableText(input.bookingUrl, 500);
    if (rawBookingUrl !== null) {
      let validHttps = false;
      if (/^https:\/\//i.test(rawBookingUrl)) {
        try {
          const parsed = new URL(rawBookingUrl);
          validHttps = parsed.protocol === 'https:';
        } catch {
          validHttps = false;
        }
      }
      if (!validHttps) {
        return {
          ok: false,
          message: 'URL booking harus berupa tautan HTTPS yang valid (diawali https://).',
        };
      }
    }

    const cleanRequirements = normalizeStringArray(input.requirements);

    const apiRes = await serverApiFetch<{
      trail?: Omit<MountainTrailGuideRow, 'waypoint_names' | 'requirements'> & {
        waypoint_names: unknown;
        requirements: unknown;
      };
    }>(`/v1/admin/mountains/${input.trailId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        trail_status: input.trailStatus,
        trail_status_note: toNullableText(input.trailStatusNote, 500),
        difficulty_level: difficultyLevel,
        beginner_friendly: input.beginnerFriendly,
        guide_policy: guidePolicy,
        htm_estimate: toNullableText(input.htmEstimate, 120),
        htm_note: toNullableText(input.htmNote, 300),
        booking_type: bookingType,
        booking_label: toNullableText(input.bookingLabel, 120),
        booking_url: rawBookingUrl,
        requirements: cleanRequirements,
        water_source_info: toNullableText(input.waterSourceInfo, 1500),
        facilities_info: toNullableText(input.facilitiesInfo, 1500),
        safety_notes: toNullableText(input.safetyNotes, 2000),
        verify_action: input.verifyAction,
      }),
    });

    if (!apiRes.ok || !apiRes.data?.trail) {
      return {
        ok: false,
        message: apiRes.errorMessage || 'Gagal menyimpan info gunung atau data tidak ditemukan.',
      };
    }

    const rawRow = apiRes.data.trail;
    const updatedGuide: MountainTrailGuideRow = {
      ...rawRow,
      waypoint_names: Array.isArray(rawRow.waypoint_names)
        ? rawRow.waypoint_names.filter((item): item is string => typeof item === 'string')
        : [],
      requirements: normalizeStringArray(rawRow.requirements),
    };

    revalidatePath('/admin');
    revalidatePath('/admin/mountains');
    revalidatePath('/admin/audit');
    revalidatePath('/');
    revalidatePath('/peta-offline');

    return {
      ok: true,
      message:
        input.verifyAction === 'verify'
          ? 'Info gunung tersimpan dan ditandai terverifikasi.'
          : 'Draf info gunung tersimpan.',
      guide: updatedGuide,
    };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError(
        'updateMountainGuide',
        error,
        'Gagal memperbarui info gunung.',
      ),
    };
  }
}

export async function signOutAdminAction(): Promise<void> {
  const baseUrl = getServerApiBaseUrl();
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value?.trim();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value?.trim();
  const adminSessionToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value?.trim();

  if (adminSessionToken) {
    await revokeAdminSessionWithApi({
      adminSessionToken,
      accessToken,
    });
  }

  if (baseUrl && refreshToken) {
    await fetch(`${baseUrl}/v1/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    }).catch(() => {});
  }

  cookieStore.delete(ACCESS_COOKIE);
  cookieStore.delete(REFRESH_COOKIE);
  cookieStore.delete(ADMIN_SESSION_COOKIE);
  cookieStore.delete(ADMIN_CSRF_COOKIE);
  redirect('/admin/login');
}

// ---------------------------------------------------------------------------
// Admin Database Explorer Actions (Admin-Only, Allowlisted, Audited)
// ---------------------------------------------------------------------------
const SAFE_TABLE_REGEX = /^[a-z_][a-z0-9_]{0,63}$/;

export interface DbRowsActionResult {
  ok: boolean;
  message?: string;
  data?: AdminDbRowsResponse;
}

export interface DbRowDetailActionResult {
  ok: boolean;
  code?: string;
  message?: string;
  row?: Record<string, unknown>;
}

export async function fetchAdminDbRowsAction(input: {
  table: string;
  limit?: number;
  cursor?: string | null;
  q?: string;
  filters?: AdminDbFilter[];
  sortCol?: string;
  sortDir?: 'ASC' | 'DESC';
}): Promise<DbRowsActionResult> {
  try {
    await requireAdminUser(['admin']);
    if (!SAFE_TABLE_REGEX.test(input.table)) {
      return { ok: false, message: 'Nama tabel tidak valid.' };
    }

    const qs = new URLSearchParams();
    qs.set('limit', String(Math.min(100, Math.max(1, input.limit ?? 25))));
    if (input.cursor) qs.set('cursor', input.cursor);
    if (input.q?.trim()) qs.set('q', input.q.trim());
    if (input.filters?.length) qs.set('filters', JSON.stringify(input.filters));
    if (input.sortCol) qs.set('sortCol', input.sortCol);
    if (input.sortDir) qs.set('sortDir', input.sortDir);

    const res = await serverApiFetch<AdminDbRowsResponse>(
      `/v1/admin/db/tables/${encodeURIComponent(input.table)}/rows?${qs.toString()}`,
    );
    if (!res.ok || !res.data) {
      return { ok: false, message: res.errorMessage || 'Gagal memuat baris tabel.' };
    }
    return { ok: true, data: res.data };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('fetchAdminDbRows', error, 'Gagal memuat baris tabel.'),
    };
  }
}

export async function fetchAdminDbRowDetailAction(input: {
  table: string;
  id: string;
}): Promise<DbRowDetailActionResult> {
  try {
    await requireAdminUser(['admin']);
    if (!SAFE_TABLE_REGEX.test(input.table) || !input.id.trim()) {
      return { ok: false, message: 'Parameter tabel atau ID tidak valid.' };
    }
    const res = await serverApiFetch<{ row?: Record<string, unknown> }>(
      `/v1/admin/db/tables/${encodeURIComponent(input.table)}/rows/${encodeURIComponent(input.id.trim())}`,
    );
    if (!res.ok || !res.data?.row) {
      return { ok: false, message: res.errorMessage || 'Baris data tidak ditemukan.' };
    }
    return { ok: true, row: res.data.row };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('fetchAdminDbRowDetail', error, 'Gagal memuat detail baris.'),
    };
  }
}

export async function createAdminDbRowAction(input: {
  table: string;
  values: Record<string, unknown>;
  reason: string;
}): Promise<DbRowDetailActionResult> {
  try {
    await requireAdminUser(['admin']);
    if (!SAFE_TABLE_REGEX.test(input.table)) {
      return { ok: false, message: 'Nama tabel tidak valid.' };
    }
    const res = await serverApiFetch<{ row?: Record<string, unknown> }>(
      `/v1/admin/db/tables/${encodeURIComponent(input.table)}/rows`,
      {
        method: 'POST',
        body: JSON.stringify({ values: input.values, reason: input.reason.trim() }),
      },
    );
    if (!res.ok || !res.data?.row) {
      return {
        ok: false,
        code: res.errorCode,
        message: res.errorMessage || 'Gagal membuat baris baru.',
      };
    }
    revalidatePath('/admin/database');
    revalidatePath('/admin/audit');
    return { ok: true, message: 'Baris baru tersimpan dan tercatat di log audit.', row: res.data.row };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('createAdminDbRow', error, 'Gagal membuat baris baru.'),
    };
  }
}

export async function updateAdminDbRowAction(input: {
  table: string;
  id: string;
  values: Record<string, unknown>;
  /** Nilai lama setiap kolom yang diubah; server menolak bila sudah berbeda. */
  expected: Record<string, unknown>;
  reason: string;
}): Promise<DbRowDetailActionResult> {
  try {
    await requireAdminUser(['admin']);
    if (!SAFE_TABLE_REGEX.test(input.table) || !input.id.trim()) {
      return { ok: false, message: 'Parameter tabel atau ID tidak valid.' };
    }
    const res = await serverApiFetch<{ row?: Record<string, unknown> }>(
      `/v1/admin/db/tables/${encodeURIComponent(input.table)}/rows/${encodeURIComponent(input.id.trim())}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          values: input.values,
          expected: input.expected,
          reason: input.reason.trim(),
        }),
      },
    );
    if (!res.ok || !res.data?.row) {
      return {
        ok: false,
        code: res.errorCode,
        message: res.errorMessage || 'Gagal menyimpan perubahan baris.',
        row: res.data?.row,
      };
    }
    revalidatePath('/admin/database');
    revalidatePath('/admin/audit');
    return { ok: true, message: 'Perubahan tersimpan dan tercatat di log audit.', row: res.data.row };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('updateAdminDbRow', error, 'Gagal memperbarui baris.'),
    };
  }
}

export async function deleteAdminDbRowAction(input: {
  table: string;
  id: string;
  reason: string;
  confirmText?: string;
}): Promise<ActionResult & { mode?: 'soft' | 'hard' }> {
  try {
    await requireAdminUser(['admin']);
    if (!SAFE_TABLE_REGEX.test(input.table) || !input.id.trim()) {
      return { ok: false, message: 'Parameter tabel atau ID tidak valid.' };
    }
    const cleanReason = input.reason.trim();
    if (cleanReason.length < 3) {
      return { ok: false, message: 'Alasan penghapusan minimal 3 karakter.' };
    }
    const res = await serverApiFetch<{ mode?: 'soft' | 'hard' }>(
      `/v1/admin/db/tables/${encodeURIComponent(input.table)}/rows/${encodeURIComponent(input.id.trim())}`,
      {
        method: 'DELETE',
        body: JSON.stringify({
          reason: cleanReason,
          confirm_text: input.confirmText?.trim() || undefined,
        }),
      },
    );
    if (!res.ok) {
      return { ok: false, message: res.errorMessage || 'Gagal menghapus baris.' };
    }
    revalidatePath('/admin/database');
    revalidatePath('/admin/audit');
    return {
      ok: true,
      mode: res.data?.mode,
      message:
        res.data?.mode === 'soft'
          ? 'Baris dinonaktifkan dan tercatat di log audit.'
          : 'Baris dihapus permanen. Isi terakhirnya tersimpan di log audit.',
    };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('deleteAdminDbRow', error, 'Gagal memproses penghapusan.'),
    };
  }
}

export async function fetchAdminDbSchemaAction(
  table: string,
): Promise<{ ok: boolean; message?: string; schema?: AdminDbSchemaResponse }> {
  try {
    await requireAdminUser(['admin']);
    if (!SAFE_TABLE_REGEX.test(table)) {
      return { ok: false, message: 'Nama tabel tidak valid.' };
    }
    const res = await serverApiFetch<AdminDbSchemaResponse>(
      `/v1/admin/db/tables/${encodeURIComponent(table)}/schema`,
    );
    if (!res.ok || !res.data) {
      return { ok: false, message: res.errorMessage || 'Gagal memuat skema tabel.' };
    }
    return { ok: true, schema: res.data };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('fetchAdminDbSchema', error, 'Gagal memuat skema tabel.'),
    };
  }
}

// ---------------------------------------------------------------------------
// Subscription Actions (Admin-Only, one database transaction per action)
// ---------------------------------------------------------------------------
export interface SubscriptionActionResult {
  ok: boolean;
  code?: string;
  message?: string;
  subscription?: AdminSubscription;
}

export async function fetchSubscriptionAction(userId: string): Promise<SubscriptionActionResult> {
  try {
    await requireAdminUser(['admin']);
    if (!UUID_REGEX.test(userId)) {
      return { ok: false, message: 'ID akun tidak valid.' };
    }
    const res = await serverApiFetch<AdminSubscription>(`/v1/admin/subscriptions/${userId}`);
    if (!res.ok || !res.data) {
      return { ok: false, code: res.errorCode, message: res.errorMessage || 'Gagal memuat langganan.' };
    }
    return { ok: true, subscription: res.data };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('fetchSubscription', error, 'Gagal memuat langganan.'),
    };
  }
}

export async function changeSubscriptionAction(
  input: {
    userId: string;
    reason: string;
    /** Keadaan yang dilihat admin, supaya klik ganda tidak memperpanjang dua kali. */
    expected: { plan_id: string | null; started_at: string | null; expires_at: string | null };
  } & AdminSubscriptionChange,
): Promise<SubscriptionActionResult> {
  try {
    await requireAdminUser(['admin']);
    if (!UUID_REGEX.test(input.userId) || !['activate', 'extend', 'revoke'].includes(input.action)) {
      return { ok: false, message: 'Permintaan tidak valid.' };
    }
    const res = await serverApiFetch<AdminSubscription>(
      `/v1/admin/subscriptions/${input.userId}/${input.action}`,
      {
        method: 'POST',
        body: JSON.stringify({
          ...input.body,
          reason: input.reason.trim(),
          expected: input.expected,
        }),
      },
    );
    if (!res.ok || !res.data) {
      return { ok: false, code: res.errorCode, message: res.errorMessage || 'Gagal mengubah langganan.' };
    }
    revalidatePath('/admin/database');
    revalidatePath('/admin/audit');
    revalidatePath('/admin/statistics');
    return { ok: true, subscription: res.data };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('changeSubscription', error, 'Gagal mengubah langganan.'),
    };
  }
}

// ---------------------------------------------------------------------------
// Monitoring, Error Logs & Security IR Actions
// ---------------------------------------------------------------------------
export async function fetchMonitoringStreamAction(input: {
  tab: 'events' | 'errors' | 'blocks';
  range?: string;
  severity?: string;
  status?: string;
  eventType?: string;
  source?: string;
  level?: string;
  resolved?: string;
  q?: string;
  before?: string | null;
  limit?: number;
  includeSummary?: boolean;
}): Promise<{
  ok: boolean;
  message?: string;
  summary?: MonitoringSummaryResponse;
  events?: SecurityEventRow[];
  errors?: AppErrorLogRow[];
  blocks?: BlockedIpRow[];
  totalCount?: number;
  hasMore?: boolean;
  nextCursor?: string | null;
}> {
  try {
    await requireAdminUser(['admin', 'moderator']);
    const summaryPromise = input.includeSummary
      ? serverApiFetch<MonitoringSummaryResponse>('/v1/admin/monitoring/summary')
      : Promise.resolve(null);

    if (input.tab === 'blocks') {
      const [blocksRes, summaryRes] = await Promise.all([
        serverApiFetch<{ blocks?: BlockedIpRow[] }>('/v1/admin/monitoring/blocked-ips'),
        summaryPromise,
      ]);
      if (!blocksRes.ok) {
        return { ok: false, message: blocksRes.errorMessage || 'Gagal memuat daftar IP diblokir.' };
      }
      return {
        ok: true,
        blocks: blocksRes.data?.blocks ?? [],
        summary: summaryRes?.ok ? (summaryRes.data ?? undefined) : undefined,
      };
    }

    const qs = new URLSearchParams();
    qs.set('limit', String(Math.min(100, Math.max(1, input.limit ?? 50))));
    if (input.range) qs.set('range', input.range);
    if (input.q?.trim()) qs.set('q', input.q.trim());
    if (input.before) qs.set('before', input.before);

    if (input.tab === 'events') {
      if (input.severity && input.severity !== 'all') qs.set('severity', input.severity);
      if (input.status && input.status !== 'all') qs.set('status', input.status);
      if (input.eventType && input.eventType !== 'all') qs.set('eventType', input.eventType);

      const [res, summaryRes] = await Promise.all([
        serverApiFetch<{
          events?: SecurityEventRow[];
          totalCount?: number;
          hasMore?: boolean;
          nextCursor?: string | null;
        }>(`/v1/admin/monitoring/events?${qs.toString()}`),
        summaryPromise,
      ]);
      if (!res.ok) {
        return { ok: false, message: res.errorMessage || 'Gagal memuat security events.' };
      }
      return {
        ok: true,
        events: res.data?.events ?? [],
        totalCount: res.data?.totalCount ?? 0,
        hasMore: Boolean(res.data?.hasMore),
        nextCursor: res.data?.nextCursor ?? null,
        summary: summaryRes?.ok ? (summaryRes.data ?? undefined) : undefined,
      };
    }

    if (input.source && input.source !== 'all') qs.set('source', input.source);
    if (input.level && input.level !== 'all') qs.set('level', input.level);
    if (input.resolved && input.resolved !== 'all') qs.set('resolved', input.resolved);

    const [res, summaryRes] = await Promise.all([
      serverApiFetch<{
        errors?: AppErrorLogRow[];
        totalCount?: number;
        hasMore?: boolean;
        nextCursor?: string | null;
      }>(`/v1/admin/monitoring/errors?${qs.toString()}`),
      summaryPromise,
    ]);
    if (!res.ok) {
      return { ok: false, message: res.errorMessage || 'Gagal memuat app error logs.' };
    }
    return {
      ok: true,
      errors: res.data?.errors ?? [],
      totalCount: res.data?.totalCount ?? 0,
      hasMore: Boolean(res.data?.hasMore),
      nextCursor: res.data?.nextCursor ?? null,
      summary: summaryRes?.ok ? (summaryRes.data ?? undefined) : undefined,
    };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('fetchMonitoringStream', error, 'Gagal memuat data monitoring.'),
    };
  }
}

export async function handleSecurityEventAction(input: {
  eventId: string;
  status: SecurityEventStatus;
  notes?: string;
}): Promise<ActionResult> {
  try {
    await requireAdminUser(['admin', 'moderator']);
    if (!UUID_REGEX.test(input.eventId)) {
      return { ok: false, message: 'ID insiden tidak valid.' };
    }
    const res = await serverApiFetch(`/v1/admin/monitoring/events/${input.eventId}/handle`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: input.status,
        notes: input.notes?.trim() || null,
      }),
    });
    if (!res.ok) {
      return { ok: false, message: res.errorMessage || 'Gagal memperbarui status insiden.' };
    }
    revalidatePath('/admin/monitoring');
    revalidatePath('/admin/audit');
    return { ok: true, message: 'Status insiden diperbarui dan dicatat ke log audit.' };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('handleSecurityEvent', error, 'Gagal menangani insiden.'),
    };
  }
}

export async function resolveAppErrorAction(input: {
  errorId: string;
  resolved: boolean;
}): Promise<ActionResult> {
  try {
    await requireAdminUser(['admin', 'moderator']);
    if (!UUID_REGEX.test(input.errorId)) {
      return { ok: false, message: 'ID log error tidak valid.' };
    }
    const res = await serverApiFetch(`/v1/admin/monitoring/errors/${input.errorId}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ resolved: input.resolved }),
    });
    if (!res.ok) {
      return { ok: false, message: res.errorMessage || 'Gagal memperbarui status error.' };
    }
    revalidatePath('/admin/monitoring');
    return {
      ok: true,
      message: input.resolved ? 'Log error ditandai selesai.' : 'Log error dibuka kembali.',
    };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('resolveAppError', error, 'Gagal memperbarui log error.'),
    };
  }
}

export async function blockIpAction(input: {
  ipAddress: string;
  durationMinutes: number;
  reason: string;
  eventId?: string | null;
}): Promise<ActionResult> {
  try {
    await requireAdminUser(['admin']);
    const cleanIp = input.ipAddress.trim();
    const cleanReason = input.reason.trim();
    if (!cleanIp || cleanReason.length < 3) {
      return { ok: false, message: 'Alamat IP dan alasan minimal 3 karakter wajib diisi.' };
    }
    const res = await serverApiFetch('/v1/admin/monitoring/actions/block-ip', {
      method: 'POST',
      body: JSON.stringify({
        ip_address: cleanIp,
        duration_minutes: input.durationMinutes,
        reason: cleanReason,
        event_id: input.eventId ?? null,
      }),
    });
    if (!res.ok) {
      return { ok: false, message: res.errorMessage || 'Gagal memblokir IP.' };
    }
    revalidatePath('/admin/monitoring');
    revalidatePath('/admin/audit');
    return { ok: true, message: `IP ${cleanIp} diblokir sementara selama ${input.durationMinutes} menit.` };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('blockIp', error, 'Gagal memblokir alamat IP.'),
    };
  }
}

export async function unblockIpAction(blockId: string): Promise<ActionResult> {
  try {
    await requireAdminUser(['admin']);
    if (!UUID_REGEX.test(blockId)) {
      return { ok: false, message: 'ID blokir IP tidak valid.' };
    }
    const res = await serverApiFetch(`/v1/admin/monitoring/actions/block-ip/${blockId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      return { ok: false, message: res.errorMessage || 'Gagal mencabut blokir IP.' };
    }
    revalidatePath('/admin/monitoring');
    revalidatePath('/admin/audit');
    return { ok: true, message: 'Blokir IP berhasil dicabut.' };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('unblockIp', error, 'Gagal mencabut blokir IP.'),
    };
  }
}

export async function revokeUserSessionsAction(input: {
  userId: string;
  reason: string;
  eventId?: string | null;
}): Promise<ActionResult> {
  try {
    await requireAdminUser(['admin']);
    if (!UUID_REGEX.test(input.userId)) {
      return { ok: false, message: 'User ID tidak valid.' };
    }
    const cleanReason = input.reason.trim();
    if (cleanReason.length < 3) {
      return { ok: false, message: 'Alasan pencabutan sesi minimal 3 karakter.' };
    }
    const res = await serverApiFetch<{ revokedTokens?: number }>(
      '/v1/admin/monitoring/actions/revoke-sessions',
      {
        method: 'POST',
        body: JSON.stringify({
          user_id: input.userId,
          reason: cleanReason,
          event_id: input.eventId ?? null,
        }),
      },
    );
    if (!res.ok) {
      return { ok: false, message: res.errorMessage || 'Gagal mencabut sesi pengguna.' };
    }
    revalidatePath('/admin/monitoring');
    revalidatePath('/admin/audit');
    const count = res.data?.revokedTokens ?? 0;
    return {
      ok: true,
      message: `Semua sesi aktif dicabut segera (${count} refresh token dibatalkan).`,
    };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError('revokeUserSessions', error, 'Gagal mencabut sesi pengguna.'),
    };
  }
}
