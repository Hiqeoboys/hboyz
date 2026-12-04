'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AdminAuthError, logAdminAudit, requireAdminUser } from '@/lib/admin/auth';
import { sendAdminAlertWebhook } from '@/lib/admin-webhook';
import type {
  BookingType,
  DifficultyLevel,
  GuidePolicy,
  MountainTrailGuideRow,
  ReportStatus,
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

const MOUNTAIN_GUIDE_SELECT =
  'trail_id, mountain_name, route_name, gpx_filename, distance_km, max_elevation_m, elevation_gain_m, estimated_ascent_minutes, estimated_descent_minutes, waypoint_names, gpx_synced_at, trail_status, trail_status_note, difficulty_level, beginner_friendly, htm_estimate, htm_note, booking_type, booking_url, booking_label, guide_policy, requirements, water_source_info, facilities_info, safety_notes, verified_at, updated_at';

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

const SAFE_OBJECT_PATH_REGEX = /^[0-9a-f-]{36}\/[a-zA-Z0-9._-]+$/i;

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
    const { supabase, profile } = await requireAdminUser(['admin', 'moderator']);
    if (!UUID_REGEX.test(input.reportId)) {
      return { ok: false, message: 'ID laporan tidak valid.' };
    }
    if (!ALLOWED_REPORT_STATUSES.has(input.status)) {
      return { ok: false, message: 'Status laporan tidak dikenali.' };
    }

    const cleanNotes = input.adminNotes.trim().slice(0, 2000);
    const resolvedBy =
      input.status === 'resolved' || input.status === 'dismissed' ? profile.id : null;

    const { error: updateError } = await supabase
      .from('user_reports')
      .update({
        status: input.status,
        admin_notes: cleanNotes || null,
        resolved_by: resolvedBy,
      })
      .eq('id', input.reportId);

    if (updateError) {
      return {
        ok: false,
        message: safeActionError(
          'updateReportStatus',
          updateError,
          'Gagal memperbarui status laporan.'
        ),
      };
    }

    const nowIso = new Date().toISOString();
    const legacyStatus = input.status === 'in_review' ? 'reviewing' : input.status;

    await Promise.allSettled([
      supabase
        .from('moderation_reports')
        .update({ status: legacyStatus })
        .eq('id', input.reportId),
      logAdminAudit(supabase, {
        adminId: profile.id,
        action: 'report.status_updated',
        targetType: 'user_report',
        targetId: input.reportId,
        metadata: {
          status: input.status,
          has_notes: cleanNotes.length > 0,
        },
      }),
      sendAdminAlertWebhook({
        event: 'admin.report.updated',
        severity: input.status === 'resolved' ? 'info' : 'warning',
        title: `Laporan Diperbarui: ${input.status.toUpperCase()}`,
        summary: cleanNotes || 'Status laporan moderasi diperbarui oleh tim operasional.',
        fields: {
          report_id: input.reportId,
          status: input.status,
          actor: profile.username ? `@${profile.username}` : profile.id,
        },
      }),
    ]);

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
    const { supabase, profile } = await requireAdminUser(['admin']);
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

    const { data: existingRow, error: lookupError } = await supabase
      .from('student_verifications')
      .select('id, user_id, document_path')
      .eq('id', input.verificationId)
      .maybeSingle();

    if (lookupError || !existingRow) {
      return { ok: false, message: 'Data pengajuan verifikasi tidak ditemukan.' };
    }

    const nowIso = new Date().toISOString();
    const rawPath = String(existingRow.document_path ?? '').trim().replace(/^\/+/, '');
    const ownerPrefix = `${String(existingRow.user_id ?? '').trim().toLowerCase()}/`;
    const canDeleteObject =
      Boolean(rawPath) &&
      rawPath !== '__purged__' &&
      !rawPath.includes('..') &&
      SAFE_OBJECT_PATH_REGEX.test(rawPath) &&
      rawPath.toLowerCase().startsWith(ownerPrefix);

    if (canDeleteObject) {
      const { error: removeError } = await supabase.storage
        .from('student-verifications')
        .remove([rawPath]);
      if (removeError) {
        console.error('[admin.action:purgeVerificationDoc]', removeError);
      }
    }

    const { error: updateError } = await supabase
      .from('student_verifications')
      .update({
        status: input.decision,
        rejection_reason: input.decision === 'rejected' ? cleanReason : null,
        admin_notes: cleanNotes || null,
        reviewed_by: profile.id,
        reviewed_at: nowIso,
        document_path: '__purged__',
      })
      .eq('id', input.verificationId);

    if (updateError) {
      return {
        ok: false,
        message: safeActionError(
          'reviewStudentVerification',
          updateError,
          'Gagal menyimpan keputusan verifikasi.'
        ),
      };
    }

    const auditAction =
      input.decision === 'approved'
        ? 'student_verification.approved'
        : 'student_verification.rejected';

    await Promise.allSettled([
      logAdminAudit(supabase, {
        adminId: profile.id,
        action: auditAction,
        targetType: 'student_verification',
        targetId: input.verificationId,
        metadata: {
          decision: input.decision,
          rejection_reason: input.decision === 'rejected' ? cleanReason : null,
          document_purged: true,
        },
      }),
      sendAdminAlertWebhook({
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
      }),
    ]);

    revalidatePath('/admin');
    revalidatePath('/admin/verifications');
    revalidatePath('/admin/audit');

    return {
      ok: true,
      message:
        input.decision === 'approved'
          ? 'Verifikasi mahasiswa disetujui dan dokumen KTM dihapus otomatis.'
          : 'Verifikasi mahasiswa ditolak, dicatat ke audit, dan dokumen KTM dihapus otomatis.',
      reviewedAt: nowIso,
      reviewedBy: profile.id,
      documentPurged: true,
    };
  } catch (error) {
    return {
      ok: false,
      message: safeActionError(
        'reviewStudentVerification',
        error,
        'Gagal memperbarui verifikasi.'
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
  input: UpdateMountainGuideInput
): Promise<MountainGuideActionResult> {
  try {
    const { supabase, profile } = await requireAdminUser(['admin']);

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
    const nowIso = new Date().toISOString();

    const updatePayload: Record<string, unknown> = {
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
      updated_at: nowIso,
    };

    if (input.verifyAction === 'verify') {
      updatePayload.verified_at = nowIso;
    } else if (input.verifyAction === 'unverify') {
      updatePayload.verified_at = null;
    }

    const { data, error: updateError } = await supabase
      .from('mountain_trail_guides')
      .update(updatePayload)
      .eq('trail_id', input.trailId)
      .select(MOUNTAIN_GUIDE_SELECT)
      .single();

    if (updateError || !data) {
      return {
        ok: false,
        message: safeActionError(
          'updateMountainGuide',
          updateError,
          'Gagal menyimpan info gunung atau data tidak ditemukan.'
        ),
      };
    }

    const rawRow = data as Omit<MountainTrailGuideRow, 'waypoint_names' | 'requirements'> & {
      waypoint_names: unknown;
      requirements: unknown;
    };
    const updatedGuide: MountainTrailGuideRow = {
      ...rawRow,
      waypoint_names: Array.isArray(rawRow.waypoint_names)
        ? rawRow.waypoint_names.filter((item): item is string => typeof item === 'string')
        : [],
      requirements: normalizeStringArray(rawRow.requirements),
    };

    try {
      await logAdminAudit(supabase, {
        adminId: profile.id,
        action: 'mountain_guide.updated',
        targetType: 'mountain_trail_guide',
        targetId: input.trailId,
        metadata: {
          trail_status: input.trailStatus,
          verify_action: input.verifyAction,
          verified: updatedGuide.verified_at !== null,
        },
      });
    } catch {
      // Best-effort audit entry so a saved mountain guide update is never masked.
    }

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
        'Gagal memperbarui info gunung.'
      ),
    };
  }
}

export async function signOutAdminAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect('/admin/login');
}
