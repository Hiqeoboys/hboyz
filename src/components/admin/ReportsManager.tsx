'use client';

import React, { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2, Search, X } from 'lucide-react';
import { updateReportStatusAction } from '@/app/admin/(dashboard)/actions';
import { ReportCategoryBadge, ReportStatusBadge } from '@/components/admin/AdminBadges';
import { AdminCursorPager } from '@/components/admin/AdminCursorPager';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  formatAdminTimestamp,
  formatProfileLabel,
  type ProfileLite,
  type ReportCategory,
  type ReportStatus,
  type UserReportRow,
} from '@/lib/admin/types';
import { cn } from '@/lib/utils';

const STATUS_FILTERS: Array<{ value: 'all' | ReportStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'in_review', label: 'In Review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
];

const CATEGORY_FILTERS: Array<{ value: 'all' | ReportCategory; label: string }> = [
  { value: 'all', label: 'All Categories' },
  { value: 'account', label: 'Account' },
  { value: 'chat', label: 'Chat' },
  { value: 'bug', label: 'Bug' },
];

export function ReportsManager({
  reports,
  profilesMap,
  totalCount,
  loadError,
  initialStatus = 'all',
  initialCategory = 'all',
  hasCursor = false,
  nextCursor = null,
}: {
  reports: UserReportRow[];
  profilesMap: Record<string, ProfileLite>;
  totalCount?: number;
  loadError: string | null;
  initialStatus?: 'all' | ReportStatus;
  initialCategory?: 'all' | ReportCategory;
  hasCursor?: boolean;
  nextCursor?: string | null;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<UserReportRow[]>(reports);
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>(initialStatus);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ReportCategory>(initialCategory);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 150);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const hasMutationsRef = useRef(false);

  useEffect(() => {
    setRows(reports);
  }, [reports]);

  useEffect(() => {
    setStatusFilter(initialStatus);
  }, [initialStatus]);

  useEffect(() => {
    setCategoryFilter(initialCategory);
  }, [initialCategory]);

  function navigateWithFilters(
    nextStatus: 'all' | ReportStatus,
    nextCategory: 'all' | ReportCategory
  ) {
    setStatusFilter(nextStatus);
    setCategoryFilter(nextCategory);
    const sp = new URLSearchParams();
    if (nextStatus !== 'all') sp.set('status', nextStatus);
    if (nextCategory !== 'all') sp.set('category', nextCategory);
    const qs = sp.toString();
    router.push(qs ? `/admin/reports?${qs}` : '/admin/reports');
  }

  const selected = useMemo(
    () => rows.find((r) => r.id === selectedId) ?? null,
    [rows, selectedId]
  );

  function closeDrawer() {
    setSelectedId(null);
    if (hasMutationsRef.current) {
      hasMutationsRef.current = false;
      router.refresh();
    }
  }

  useEffect(() => {
    if (!selectedId) return;
    const target = rows.find((r) => r.id === selectedId);
    if (target) {
      setAdminNotes(target.admin_notes ?? '');
      setFeedback(null);
    }
    // Only reset drawer draft notes when switching the selected report ID.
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
      if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
      if (!q) return true;
      const reporter = formatProfileLabel(profilesMap[row.reporter_id], row.reporter_id).toLowerCase();
      const target = row.target_user_id
        ? formatProfileLabel(profilesMap[row.target_user_id], row.target_user_id).toLowerCase()
        : (row.target_ref ?? '').toLowerCase();
      return (
        row.reason.toLowerCase().includes(q) ||
        (row.details ?? '').toLowerCase().includes(q) ||
        reporter.includes(q) ||
        target.includes(q) ||
        row.id.toLowerCase().includes(q)
      );
    });
  }, [rows, profilesMap, statusFilter, categoryFilter, debouncedQuery]);

  function handleStatusChange(nextStatus: ReportStatus) {
    if (!selected) return;
    const targetId = selected.id;
    const trimmedNotes = adminNotes.trim().slice(0, 2000) || null;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateReportStatusAction({
        reportId: targetId,
        status: nextStatus,
        adminNotes,
      });
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) {
        setRows((prev) =>
          prev.map((row) =>
            row.id === targetId
              ? {
                  ...row,
                  status: nextStatus,
                  admin_notes: trimmedNotes,
                  resolved_by:
                    res.resolvedBy !== undefined ? res.resolvedBy : row.resolved_by,
                  updated_at: res.updatedAt ?? new Date().toISOString(),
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
          <span>Gagal memuat tabel user_reports: {loadError}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl bg-surface border border-white/10 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => navigateWithFilters(f.value, categoryFilter)}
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

          <div className="text-xs font-mono text-slateMuted whitespace-nowrap">
            {filtered.length} / {resolvedTotal} laporan
            {resolvedTotal > rows.length ? ` (halaman maks. 50)` : ''}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORY_FILTERS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => navigateWithFilters(statusFilter, c.value)}
                className={cn(
                  'min-h-[44px] px-3.5 rounded-lg text-xs font-mono border transition-colors',
                  categoryFilter === c.value
                    ? 'bg-white/10 text-frost border-white/25'
                    : 'bg-obsidian/40 text-slateMuted border-white/10 hover:text-frost'
                )}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slateMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari alasan, username, ID..."
              aria-label="Cari laporan"
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
            />
          </div>
        </div>
      </div>

      {/* Reports Table */}
      <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slateMuted">
            Tidak ada laporan yang cocok dengan filter saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase tracking-[0.1em] text-slateMuted bg-obsidian/40">
                  <th className="py-3.5 px-4">Waktu</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">Alasan</th>
                  <th className="py-3.5 px-4">Pelapor</th>
                  <th className="py-3.5 px-4">Terlapor</th>
                  <th className="py-3.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {filtered.map((row) => {
                  const reporter = profilesMap[row.reporter_id];
                  const target = row.target_user_id ? profilesMap[row.target_user_id] : null;
                  const activeRow = selected?.id === row.id;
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
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <ReportCategoryBadge category={row.category} />
                      </td>
                      <td className="py-2.5 px-4 max-w-xs">
                        <button
                          type="button"
                          onClick={() => setSelectedId(row.id)}
                          className="w-full min-h-[44px] text-left rounded-lg py-1 group"
                        >
                          <div className="font-semibold text-frost group-hover:text-alpineTeal transition-colors truncate">
                            {row.reason}
                          </div>
                          {row.content_snippet && (
                            <div className="text-xs text-slateMuted truncate mt-0.5">
                              {row.content_snippet}
                            </div>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-frost whitespace-nowrap">
                        {formatProfileLabel(reporter, row.reporter_id)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slateMuted whitespace-nowrap">
                        {row.target_user_id
                          ? formatProfileLabel(target, row.target_user_id)
                          : row.target_ref || '-'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <ReportStatusBadge status={row.status} />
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
        basePath="/admin/reports"
        queryParams={{ status: statusFilter, category: categoryFilter }}
        hasPrevious={hasCursor}
        nextCursor={nextCursor}
        pageCount={rows.length}
        itemLabel="laporan"
      />

      {/* Slide-over Detail Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-drawer-title"
        >
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => closeDrawer()}
          />
          <div className="relative z-10 w-full max-w-lg bg-surface border-l border-white/10 h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <ReportCategoryBadge category={selected.category} />
                  <ReportStatusBadge status={selected.status} />
                </div>
                <h2 id="report-drawer-title" className="mt-2.5 text-lg font-extrabold text-frost">
                  Detail Laporan
                </h2>
                <p className="mt-1 text-xs font-mono text-slateMuted">{selected.id}</p>
              </div>
              <button
                type="button"
                onClick={() => closeDrawer()}
                aria-label="Tutup detail laporan"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-slateMuted hover:text-frost hover:bg-white/5"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-xl bg-obsidian/70 border border-white/10 p-4 space-y-3 text-xs">
              <div>
                <span className="font-mono uppercase text-slateMuted">Pelapor</span>
                <div className="mt-0.5 text-sm font-semibold text-frost">
                  {formatProfileLabel(profilesMap[selected.reporter_id], selected.reporter_id)}
                </div>
                <div className="font-mono text-[11px] text-slateMuted">{selected.reporter_id}</div>
              </div>
              <div className="pt-2 border-t border-white/10">
                <span className="font-mono uppercase text-slateMuted">Terlapor / Target</span>
                <div className="mt-0.5 text-sm font-semibold text-frost">
                  {selected.target_user_id
                    ? formatProfileLabel(
                      profilesMap[selected.target_user_id],
                      selected.target_user_id
                    )
                    : 'Non-akun / Referensi target'}
                </div>
                <div className="font-mono text-[11px] text-slateMuted">
                  {selected.target_user_id ?? selected.target_ref ?? '-'}
                </div>
              </div>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between font-mono text-[11px] text-slateMuted">
                <span>Dibuat: {formatAdminTimestamp(selected.created_at)}</span>
                <span>Diubah: {formatAdminTimestamp(selected.updated_at)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="text-xs font-mono uppercase tracking-[0.1em] text-slateMuted">
                  Alasan Pelaporan
                </div>
                <p className="mt-1 text-sm font-semibold text-frost">{selected.reason}</p>
              </div>
              {selected.details && (
                <div>
                  <div className="text-xs font-mono uppercase tracking-[0.1em] text-slateMuted">
                    Keterangan Tambahan
                  </div>
                  <p className="mt-1 text-sm text-frost/90 whitespace-pre-wrap rounded-xl bg-obsidian/50 border border-white/10 p-3">
                    {selected.details}
                  </p>
                </div>
              )}
              {selected.content_snippet && (
                <div>
                  <div className="text-xs font-mono uppercase tracking-[0.1em] text-slateMuted">
                    Cuplikan Konten Dilaporkan
                  </div>
                  <p className="mt-1 text-xs font-mono text-frost/90 whitespace-pre-wrap rounded-xl bg-obsidian/50 border border-white/10 p-3">
                    {selected.content_snippet}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="report-admin-notes"
                className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted"
              >
                Catatan Internal Admin
              </label>
              <textarea
                id="report-admin-notes"
                rows={4}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Catat hasil investigasi atau tindakan moderasi..."
                className="w-full rounded-xl bg-obsidian border border-white/15 p-3 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
              />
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

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs font-mono uppercase tracking-[0.1em] text-slateMuted">
                Perbarui Status &amp; Catat ke Audit Log
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {(['open', 'in_review', 'resolved', 'dismissed'] as ReportStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={isPending}
                    onClick={() => handleStatusChange(st)}
                    className={cn(
                      'min-h-[44px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50',
                      st === 'resolved'
                        ? 'bg-emeraldCheck/15 border-emeraldCheck/35 text-emeraldCheck hover:bg-emeraldCheck/25'
                        : st === 'in_review'
                          ? 'bg-amber-400/15 border-amber-400/35 text-amber-300 hover:bg-amber-400/25'
                          : st === 'open'
                            ? 'bg-sosCrimson/15 border-sosCrimson/35 text-sosCrimson hover:bg-sosCrimson/25'
                            : 'bg-white/5 border-white/15 text-slateMuted hover:text-frost hover:bg-white/10'
                    )}
                  >
                    {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                    <span>Set {st === 'in_review' ? 'In Review' : st.charAt(0).toUpperCase() + st.slice(1)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
