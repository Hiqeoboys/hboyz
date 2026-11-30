'use client';

import React, { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { reviewStudentVerificationAction } from '@/app/admin/(dashboard)/actions';
import {
  VerificationMethodBadge,
  VerificationStatusBadge,
} from '@/components/admin/AdminBadges';
import { AdminCursorPager } from '@/components/admin/AdminCursorPager';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  formatAdminTimestamp,
  formatProfileLabel,
  type ProfileLite,
  type StudentVerificationRow,
  type VerificationMethod,
  type VerificationStatus,
} from '@/lib/admin/types';
import { cn } from '@/lib/utils';

const STATUS_FILTERS: Array<{ value: 'all' | VerificationStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const METHOD_FILTERS: Array<{ value: 'all' | VerificationMethod; label: string }> = [
  { value: 'all', label: 'Semua Metode' },
  { value: 'manual_ktm', label: 'Upload KTM' },
  { value: 'academic_email', label: 'Email Akademik' },
];

export function VerificationsManager({
  verifications,
  profilesMap,
  totalCount,
  loadError,
  initialStatus = 'all',
  initialMethod = 'all',
  hasCursor = false,
  nextCursor = null,
}: {
  verifications: StudentVerificationRow[];
  profilesMap: Record<string, ProfileLite>;
  totalCount?: number;
  loadError: string | null;
  initialStatus?: 'all' | VerificationStatus;
  initialMethod?: 'all' | VerificationMethod;
  hasCursor?: boolean;
  nextCursor?: string | null;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<StudentVerificationRow[]>(verifications);
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>(initialStatus);
  const [methodFilter, setMethodFilter] = useState<'all' | VerificationMethod>(initialMethod);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 150);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const hasMutationsRef = useRef(false);

  useEffect(() => {
    setRows(verifications);
  }, [verifications]);

  useEffect(() => {
    setStatusFilter(initialStatus);
  }, [initialStatus]);

  useEffect(() => {
    setMethodFilter(initialMethod);
  }, [initialMethod]);

  function navigateFilters(
    nextStatus: 'all' | VerificationStatus,
    nextMethod: 'all' | VerificationMethod
  ) {
    setStatusFilter(nextStatus);
    setMethodFilter(nextMethod);
    const sp = new URLSearchParams();
    if (nextStatus !== 'all') sp.set('status', nextStatus);
    if (nextMethod !== 'all') sp.set('method', nextMethod);
    const qs = sp.toString();
    router.push(qs ? `/admin/verifications?${qs}` : '/admin/verifications');
  }

  const selected = useMemo(
    () => rows.find((v) => v.id === selectedId) ?? null,
    [rows, selectedId]
  );

  const isSelectedAcademicEmail = selected?.verification_method === 'academic_email';
  const isSelectedDocumentPurged = Boolean(
    selected &&
      !isSelectedAcademicEmail &&
      (!selected.document_path || selected.document_path === '__purged__')
  );

  function closeDrawer() {
    setSelectedId(null);
    if (hasMutationsRef.current) {
      hasMutationsRef.current = false;
      router.refresh();
    }
  }

  async function fetchSignedDocument(id: string) {
    setDocLoading(true);
    setDocError(null);
    setImgFailed(false);
    setSignedUrl(null);
    try {
      const res = await fetch(`/api/admin/verifications/${id}/document`, {
        cache: 'no-store',
      });
      const json = (await res.json()) as { signedUrl?: string; error?: string };
      if (!res.ok || !json.signedUrl) {
        setDocError(json.error || 'Dokumen verifikasi tidak dapat dimuat.');
        return;
      }
      setSignedUrl(json.signedUrl);
    } catch {
      setDocError('Gagal menghubungi server untuk signed URL dokumen.');
    } finally {
      setDocLoading(false);
    }
  }

  useEffect(() => {
    if (!selectedId) return;
    const target = rows.find((v) => v.id === selectedId);
    if (target) {
      setRejectionReason(target.rejection_reason ?? '');
      setAdminNotes(target.admin_notes ?? '');
      setFeedback(null);
      if (
        target.verification_method === 'academic_email' ||
        !target.document_path ||
        target.document_path === '__purged__'
      ) {
        setSignedUrl(null);
        setDocError(null);
        setImgFailed(false);
        setDocLoading(false);
        return;
      }
    }
    void fetchSignedDocument(selectedId);
    // Only fetch signed document & reset draft when switching the opened verification ID.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      const rowMethod: VerificationMethod =
        row.verification_method === 'academic_email' ? 'academic_email' : 'manual_ktm';
      if (methodFilter !== 'all' && rowMethod !== methodFilter) return false;
      if (!q) return true;
      const applicant = formatProfileLabel(profilesMap[row.user_id], row.user_id).toLowerCase();
      return (
        row.institution_name.toLowerCase().includes(q) ||
        (row.academic_email_domain ?? '').toLowerCase().includes(q) ||
        (row.full_name ?? '').toLowerCase().includes(q) ||
        (row.student_id_number ?? '').toLowerCase().includes(q) ||
        applicant.includes(q) ||
        row.id.toLowerCase().includes(q)
      );
    });
  }, [rows, profilesMap, statusFilter, methodFilter, debouncedQuery]);

  function submitDecision(decision: 'approved' | 'rejected') {
    if (!selected) return;
    const targetId = selected.id;
    const trimmedReason = decision === 'rejected' ? rejectionReason.trim().slice(0, 500) : null;
    const trimmedNotes = adminNotes.trim().slice(0, 2000) || null;
    setFeedback(null);
    startTransition(async () => {
      const res = await reviewStudentVerificationAction({
        verificationId: targetId,
        decision,
        rejectionReason,
        adminNotes,
      });
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) {
        setSignedUrl(null);
        setDocError(null);
        setRows((prev) =>
          prev.map((row) =>
            row.id === targetId
              ? {
                  ...row,
                  status: decision,
                  rejection_reason: trimmedReason,
                  admin_notes: trimmedNotes,
                  reviewed_at: res.reviewedAt ?? new Date().toISOString(),
                  reviewed_by: res.reviewedBy ?? row.reviewed_by,
                  document_path: res.documentPurged ? '__purged__' : row.document_path,
                }
              : row
          )
        );
        hasMutationsRef.current = true;
      }
    });
  }

  const resolvedTotal = totalCount ?? rows.length;

  return (
    <div className="space-y-6">
      {loadError && (
        <div
          role="alert"
          className="rounded-xl bg-sosCrimson/10 border border-sosCrimson/35 p-4 flex items-center gap-3 text-xs text-frost"
        >
          <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0" aria-hidden="true" />
          <span>Gagal memuat tabel student_verifications: {loadError}</span>
        </div>
      )}

      {/* Filter & Search */}
      <div className="rounded-2xl bg-surface border border-white/10 p-4 flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => navigateFilters(f.value, methodFilter)}
                className={cn(
                  'min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border transition-colors',
                  statusFilter === f.value
                    ? 'bg-alpineTeal/15 text-alpineTeal border-alpineTeal/35'
                    : 'bg-obsidian/60 text-slateMuted border-white/10 hover:text-frost'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
            <div className="text-xs font-mono text-slateMuted whitespace-nowrap">
              {filtered.length} / {resolvedTotal} pengajuan
              {resolvedTotal > rows.length ? ` (halaman maks. 50)` : ''}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slateMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari kampus, domain, NIM, username..."
                aria-label="Cari pengajuan verifikasi"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
          <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-slateMuted mr-1">
            Metode:
          </span>
          {METHOD_FILTERS.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => navigateFilters(statusFilter, m.value)}
              className={cn(
                'min-h-[44px] px-3 rounded-lg text-xs font-semibold border transition-colors',
                methodFilter === m.value
                  ? 'bg-frost/10 text-frost border-white/30'
                  : 'bg-obsidian/60 text-slateMuted border-white/10 hover:text-frost'
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slateMuted">
            Belum ada pengajuan verifikasi pelajar atau mahasiswa yang sesuai filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[880px]">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase tracking-[0.1em] text-slateMuted bg-obsidian/40">
                  <th className="py-3.5 px-4">Diajukan</th>
                  <th className="py-3.5 px-4">Pengguna</th>
                  <th className="py-3.5 px-4">Institusi</th>
                  <th className="py-3.5 px-4">Metode</th>
                  <th className="py-3.5 px-4">NIM / NISN</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Peninjau</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {filtered.map((row) => {
                  const applicant = profilesMap[row.user_id];
                  const reviewer = row.reviewed_by ? profilesMap[row.reviewed_by] : null;
                  const activeRow = selected?.id === row.id;
                  const isAutoEmail = row.verification_method === 'academic_email';
                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        'transition-colors hover:bg-white/[0.04]',
                        activeRow && 'bg-alpineTeal/[0.07]'
                      )}
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-slateMuted whitespace-nowrap">
                        {formatAdminTimestamp(row.created_at)}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedId(row.id)}
                          className="w-full min-h-[44px] text-left rounded-lg py-1 text-xs font-semibold text-frost hover:text-alpineTeal transition-colors"
                        >
                          {row.full_name || formatProfileLabel(applicant, row.user_id)}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-sm text-frost max-w-xs truncate">
                        {row.academic_email_domain || row.institution_name}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <VerificationMethodBadge method={row.verification_method} />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slateMuted whitespace-nowrap">
                        {row.student_id_number || '-'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <VerificationStatusBadge status={row.status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slateMuted whitespace-nowrap">
                        {row.reviewed_by
                          ? formatProfileLabel(reviewer, row.reviewed_by)
                          : isAutoEmail
                            ? 'Sistem (Otomatis)'
                            : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdminCursorPager
        basePath="/admin/verifications"
        queryParams={{ status: statusFilter, method: methodFilter }}
        hasPrevious={hasCursor}
        nextCursor={nextCursor}
        pageCount={rows.length}
        itemLabel="pengajuan"
      />

      {/* Review Slide-Over */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="verif-drawer-title"
        >
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => closeDrawer()}
          />
          <div className="relative z-10 w-full max-w-xl bg-surface border-l border-white/10 h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <VerificationStatusBadge status={selected.status} />
                  <VerificationMethodBadge method={selected.verification_method} />
                </div>
                <h2 id="verif-drawer-title" className="mt-2.5 text-lg font-extrabold text-frost">
                  {isSelectedAcademicEmail
                    ? 'Detail Verifikasi Email Akademik'
                    : 'Tinjau Dokumen Mahasiswa'}
                </h2>
                <p className="mt-1 text-xs font-mono text-slateMuted">{selected.id}</p>
              </div>
              <button
                type="button"
                onClick={() => closeDrawer()}
                aria-label="Tutup panel tinjauan verifikasi"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-slateMuted hover:text-frost hover:bg-white/5"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-xl bg-obsidian/70 border border-white/10 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="font-mono uppercase text-slateMuted">Nama Dokumen</span>
                <div className="mt-0.5 text-sm font-semibold text-frost">
                  {selected.full_name || formatProfileLabel(profilesMap[selected.user_id], selected.user_id)}
                </div>
              </div>
              <div>
                <span className="font-mono uppercase text-slateMuted">Akun Terkait</span>
                <div className="mt-0.5 text-sm font-semibold text-frost">
                  {formatProfileLabel(profilesMap[selected.user_id], selected.user_id)}
                </div>
              </div>
              <div>
                <span className="font-mono uppercase text-slateMuted">Institusi</span>
                <div className="mt-0.5 text-sm text-frost">{selected.institution_name}</div>
              </div>
              <div>
                <span className="font-mono uppercase text-slateMuted">
                  {isSelectedAcademicEmail ? 'Domain Email Akademik' : 'NIM / Kartu Pelajar'}
                </span>
                <div className="mt-0.5 font-mono text-sm text-alpineTeal">
                  {isSelectedAcademicEmail
                    ? selected.academic_email_domain || selected.institution_name
                    : selected.student_id_number || '-'}
                </div>
              </div>
            </div>

            {/* Signed Document Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-[0.1em] text-slateMuted">
                  {isSelectedAcademicEmail
                    ? 'Bukti Verifikasi'
                    : 'Pratinjau Dokumen (Signed URL 5 Menit)'}
                </span>
                {!isSelectedAcademicEmail && !isSelectedDocumentPurged && (
                  <button
                    type="button"
                    onClick={() => void fetchSignedDocument(selected.id)}
                    disabled={docLoading}
                    className="min-h-[44px] px-3.5 rounded-lg border border-white/15 text-xs font-semibold text-slateMuted hover:text-frost inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={cn('w-3.5 h-3.5', docLoading && 'animate-spin')} aria-hidden="true" />
                    <span>Segarkan</span>
                  </button>
                )}
              </div>

              <div className="rounded-xl bg-obsidian border border-white/10 min-h-[220px] flex items-center justify-center p-3 overflow-hidden">
                {isSelectedAcademicEmail ? (
                  <div className="text-center space-y-2 px-4">
                    <CheckCircle2 className="w-7 h-7 text-alpineTeal mx-auto" aria-hidden="true" />
                    <p className="text-xs font-medium text-frost">
                      Terverifikasi otomatis melalui OTP email akademik. Tidak ada foto KTM yang disimpan.
                    </p>
                  </div>
                ) : isSelectedDocumentPurged ? (
                  <div className="text-center space-y-2 px-4">
                    <CheckCircle2 className="w-7 h-7 text-emeraldCheck mx-auto" aria-hidden="true" />
                    <p className="text-xs font-medium text-frost">
                      Dokumen dihapus otomatis demi privasi setelah verifikasi.
                    </p>
                  </div>
                ) : docLoading ? (
                  <div className="flex items-center gap-2 text-xs text-slateMuted">
                    <Loader2 className="w-4 h-4 animate-spin text-alpineTeal" aria-hidden="true" />
                    <span>Membuat tautan terotentikasi...</span>
                  </div>
                ) : docError ? (
                  <div className="text-center space-y-1 px-4">
                    <p className="text-xs text-sosCrimson">{docError}</p>
                    <p className="text-[11px] font-mono text-slateMuted break-all">
                      {selected.document_bucket}/{selected.document_path}
                    </p>
                  </div>
                ) : signedUrl && !imgFailed ? (
                  <div className="w-full space-y-2">
                    <div className="relative w-full aspect-[4/3] rounded-lg bg-black/40 overflow-hidden flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={signedUrl}
                        alt={`Dokumen verifikasi ${selected.institution_name}`}
                        width={800}
                        height={600}
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex justify-end">
                      <a
                        href={signedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-2 text-xs font-mono text-alpineTeal hover:underline inline-flex items-center gap-1"
                      >
                        <span>Buka ukuran penuh</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                ) : signedUrl ? (
                  <div className="text-center space-y-3">
                    <FileText className="w-8 h-8 text-alpineTeal mx-auto" aria-hidden="true" />
                    <p className="text-xs text-slateMuted">
                      Berkas bukan pratinjau gambar standar (kemungkinan PDF).
                    </p>
                    <a
                      href={signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-4 rounded-xl bg-alpineTeal/15 border border-alpineTeal/35 text-xs font-bold text-alpineTeal inline-flex items-center gap-2"
                    >
                      <span>Buka Dokumen di Tab Baru</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="verif-rejection-reason"
                  className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                >
                  Alasan Penolakan (Wajib jika Reject)
                </label>
                <input
                  id="verif-rejection-reason"
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Contoh: Foto KTM buram atau masa berlaku habis"
                  className="w-full min-h-[44px] rounded-xl bg-obsidian border border-white/15 px-3.5 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                />
              </div>

              <div>
                <label
                  htmlFor="verif-admin-notes"
                  className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                >
                  Catatan Internal Tim
                </label>
                <textarea
                  id="verif-admin-notes"
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Catatan verifikasi opsional..."
                  className="w-full rounded-xl bg-obsidian border border-white/15 p-3 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                />
              </div>
            </div>

            {feedback && (
              <div
                role="status"
                className={cn(
                  'rounded-xl px-4 py-3 text-xs border flex items-center gap-2',
                  feedback.ok
                    ? 'bg-emeraldCheck/10 border-emeraldCheck/35 text-emeraldCheck'
                    : 'bg-sosCrimson/10 border-sosCrimson/35 text-sosCrimson'
                )}
              >
                {feedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {isSelectedAcademicEmail && (
              <div className="rounded-xl bg-alpineTeal/10 border border-alpineTeal/25 px-4 py-3 text-xs text-frost/90">
                Verifikasi ini disetujui otomatis oleh sistem OTP email akademik dan tidak memerlukan peninjauan manual. Gunakan tombol Reject hanya jika perlu mencabut akses karena penyalahgunaan.
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                disabled={isPending}
                onClick={() => submitDecision('approved')}
                className="min-h-[46px] px-4 rounded-xl bg-emeraldCheck text-ctaInk text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-emeraldCheck/90 transition-colors disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Approve</span>
              </button>

              <button
                type="button"
                disabled={isPending}
                onClick={() => submitDecision('rejected')}
                className="min-h-[46px] px-4 rounded-xl bg-sosCrimson/15 border border-sosCrimson/40 text-sosCrimson text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-sosCrimson/25 transition-colors disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Reject</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
