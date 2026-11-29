'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { logAdminAudit, requireAdminUser } from '@/lib/admin/auth';
import { sendAdminAlertWebhook } from '@/lib/admin-webhook';
import type { ReportStatus } from '@/lib/admin/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_REPORT_STATUSES = new Set<ReportStatus>([
  'open',
  'in_review',
  'resolved',
  'dismissed',
]);

export interface ActionResult {
  ok: boolean;
  message: string;
}

export async function updateReportStatusAction(input: {
  reportId: string;
  status: ReportStatus;
  adminNotes: string;
}): Promise<ActionResult> {
  try {
    const { supabase, profile } = await requireAdminUser();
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
      return { ok: false, message: `Gagal memperbarui laporan: ${updateError.message}` };
    }

    const legacyStatus = input.status === 'in_review' ? 'reviewing' : input.status;
    await supabase
      .from('moderation_reports')
      .update({ status: legacyStatus })
      .eq('id', input.reportId);

    await logAdminAudit(supabase, {
      adminId: profile.id,
      action: 'report.status_updated',
      targetType: 'user_report',
      targetId: input.reportId,
      metadata: {
        status: input.status,
        has_notes: cleanNotes.length > 0,
      },
    });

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
    });

    revalidatePath('/admin');
    revalidatePath('/admin/reports');
    revalidatePath('/admin/audit');

    return { ok: true, message: 'Status laporan dan log audit tersimpan.' };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'Gagal memproses laporan.',
    };
  }
}

export async function reviewStudentVerificationAction(input: {
  verificationId: string;
  decision: 'approved' | 'rejected';
  rejectionReason: string;
  adminNotes: string;
}): Promise<ActionResult> {
  try {
    const { supabase, profile } = await requireAdminUser();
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

    const nowIso = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('student_verifications')
      .update({
        status: input.decision,
        rejection_reason: input.decision === 'rejected' ? cleanReason : null,
        admin_notes: cleanNotes || null,
        reviewed_by: profile.id,
        reviewed_at: nowIso,
      })
      .eq('id', input.verificationId);

    if (updateError) {
      return {
        ok: false,
        message: `Gagal menyimpan keputusan verifikasi: ${updateError.message}`,
      };
    }

    const auditAction =
      input.decision === 'approved'
        ? 'student_verification.approved'
        : 'student_verification.rejected';

    await logAdminAudit(supabase, {
      adminId: profile.id,
      action: auditAction,
      targetType: 'student_verification',
      targetId: input.verificationId,
      metadata: {
        decision: input.decision,
        rejection_reason: input.decision === 'rejected' ? cleanReason : null,
      },
    });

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
    });

    revalidatePath('/admin');
    revalidatePath('/admin/verifications');
    revalidatePath('/admin/audit');

    return {
      ok: true,
      message:
        input.decision === 'approved'
          ? 'Verifikasi mahasiswa disetujui.'
          : 'Verifikasi mahasiswa ditolak dan dicatat ke log audit.',
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'Gagal memperbarui verifikasi.',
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
