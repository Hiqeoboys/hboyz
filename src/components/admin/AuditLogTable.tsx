'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ChevronDown, ChevronUp, Lock, Search } from 'lucide-react';
import { AdminCursorPager } from '@/components/admin/AdminCursorPager';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  formatAdminTimestamp,
  formatProfileLabel,
  type AdminAuditLogRow,
  type ProfileLite,
} from '@/lib/admin/types';
import { cn } from '@/lib/utils';

export type AuditScopeFilter =
  | 'all'
  | 'db'
  | 'subscription'
  | 'security'
  | 'report'
  | 'student_verification'
  | 'other';

const FILTERS: Array<{ value: AuditScopeFilter; label: string }> = [
  { value: 'all', label: 'Semua Aksi' },
  { value: 'db', label: 'Database' },
  { value: 'subscription', label: 'Langganan' },
  { value: 'security', label: 'Keamanan & IR' },
  { value: 'report', label: 'Reports' },
  { value: 'student_verification', label: 'Verifications' },
  { value: 'other', label: 'Lainnya' },
];

function formatSnapshotJson(value: Record<string, unknown> | null | undefined): string {
  if (!value || Object.keys(value).length === 0) return '(tidak ada)';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function AuditLogTable({
  logs,
  profilesMap,
  totalCount,
  loadError,
  initialScope = 'all',
  hasCursor = false,
  nextCursor = null,
}: {
  logs: AdminAuditLogRow[];
  profilesMap: Record<string, ProfileLite>;
  totalCount?: number;
  loadError: string | null;
  initialScope?: AuditScopeFilter;
  hasCursor?: boolean;
  nextCursor?: string | null;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<AuditScopeFilter>(initialScope);
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query, 150);

  useEffect(() => {
    setFilter(initialScope);
  }, [initialScope]);

  function navigateScope(nextScope: AuditScopeFilter) {
    setFilter(nextScope);
    router.push(
      nextScope !== 'all'
        ? `/admin/audit?scope=${encodeURIComponent(nextScope)}`
        : '/admin/audit',
    );
  }

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return logs.filter((row) => {
      if (filter === 'db' && !row.action.startsWith('db.')) return false;
      if (filter === 'subscription' && !row.action.startsWith('subscription.')) return false;
      if (
        filter === 'security' &&
        !row.action.startsWith('security.') &&
        !row.action.startsWith('monitoring.')
      ) {
        return false;
      }
      if (filter === 'report' && !row.action.startsWith('report.')) return false;
      if (
        filter === 'student_verification' &&
        !row.action.startsWith('student_verification.')
      ) {
        return false;
      }
      if (
        filter === 'other' &&
        (row.action.startsWith('report.') ||
          row.action.startsWith('student_verification.') ||
          row.action.startsWith('db.') ||
          row.action.startsWith('subscription.') ||
          row.action.startsWith('security.') ||
          row.action.startsWith('monitoring.'))
      ) {
        return false;
      }
      if (!q) return true;
      const actor = formatProfileLabel(profilesMap[row.admin_id], row.admin_id).toLowerCase();
      const targetTable = (row.target_table ?? row.target_type ?? '').toLowerCase();
      return (
        row.action.toLowerCase().includes(q) ||
        row.target_id.toLowerCase().includes(q) ||
        targetTable.includes(q) ||
        (row.ip_address ?? '').toLowerCase().includes(q) ||
        actor.includes(q)
      );
    });
  }, [logs, profilesMap, filter, debouncedQuery]);

  const resolvedTotal = totalCount ?? logs.length;

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-surface border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slateMuted">
        <div className="inline-flex items-center gap-2 text-frost">
          <Lock className="w-4 h-4 text-alabaster shrink-0" aria-hidden="true" />
          <span className="font-semibold">Append-Only Immutable Audit Trail</span>
        </div>
        <span>
          Semua entri direkam atomik bersama transaksi DB dan dilindungi trigger anti-ubah/hapus.
        </span>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl bg-warning/10 border border-warning/35 p-4 flex items-center gap-3 text-xs text-frost"
        >
          <AlertCircle className="w-4 h-4 text-warningText shrink-0" aria-hidden="true" />
          <span>Gagal memuat admin_audit_logs: {loadError}</span>
        </div>
      )}

      <div className="rounded-2xl bg-surface border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => navigateScope(f.value)}
              aria-pressed={filter === f.value}
              className={cn(
                'min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border transition-colors',
                filter === f.value
                  ? 'bg-alabaster text-ctaInk border-alabaster'
                  : 'bg-obsidian/60 text-slateMuted border-white/10 hover:text-frost',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
          <div className="text-xs font-mono text-slateMuted whitespace-nowrap">
            {filtered.length} / {resolvedTotal} entri
            {resolvedTotal > logs.length ? ` (memuat ${logs.length} terbaru)` : ''}
          </div>
          <div className="relative w-full sm:w-72">
            <label htmlFor="audit-search-input" className="sr-only">
              Cari aktivitas admin
            </label>
            <Search
              className="w-4 h-4 text-slateMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="audit-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari aksi, tabel, IP, admin..."
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted focus:border-alabaster"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-frost">
              {query.trim()
                ? 'Tidak ada entri audit yang cocok dengan pencarian ini.'
                : 'Belum ada aktivitas admin pada cakupan ini.'}
            </p>
            <p className="text-xs text-slateMuted">
              Setiap operasi baca sensitif, perubahan database, dan aksi keamanan akan tercatat otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase tracking-[0.08em] text-slateMuted bg-obsidian/40">
                  <th className="py-3.5 px-4">Waktu</th>
                  <th className="py-3.5 px-4">Admin</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Tabel &amp; Target</th>
                  <th className="py-3.5 px-4">IP</th>
                  <th className="py-3.5 px-4 text-right">Snapshot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {filtered.map((row) => {
                  const actor = profilesMap[row.admin_id];
                  const isOpen = expandedId === row.id;
                  const targetTable = row.target_table || row.target_type;
                  const hasDetail =
                    Boolean(row.before_snapshot) ||
                    Boolean(row.after_snapshot) ||
                    Boolean(row.user_agent) ||
                    Boolean(row.metadata && Object.keys(row.metadata).length > 0);

                  return (
                    <React.Fragment key={row.id}>
                      <tr className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs text-slateMuted whitespace-nowrap">
                          {formatAdminTimestamp(row.created_at)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="text-xs font-semibold text-frost">
                            {formatProfileLabel(actor, row.admin_id)}
                          </div>
                          {actor?.role && (
                            <span className="font-mono text-[10px] uppercase text-slateMuted">
                              {actor.role}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-alabaster whitespace-nowrap">
                          {row.action}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-frost whitespace-nowrap">
                          <span>{targetTable}</span>
                          <span className="text-slateMuted"> / {row.target_id.slice(0, 18)}</span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slateMuted whitespace-nowrap">
                          {row.ip_address || '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {hasDetail ? (
                            <button
                              type="button"
                              onClick={() => setExpandedId(isOpen ? null : row.id)}
                              aria-expanded={isOpen}
                              className="min-h-[44px] px-3 rounded-lg border border-white/15 bg-obsidian/70 hover:border-alabaster/40 text-xs font-semibold text-frost inline-flex items-center gap-1.5"
                            >
                              <span>{isOpen ? 'Tutup' : 'Inspeksi'}</span>
                              {isOpen ? (
                                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                          ) : (
                            <span className="text-xs font-mono text-slateMuted">-</span>
                          )}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-obsidian/70">
                          <td colSpan={6} className="p-4">
                            <div className="space-y-3">
                              {row.user_agent && (
                                <div className="text-xs text-slateMuted">
                                  <span className="font-mono uppercase text-[10px] text-frost mr-2">
                                    User-Agent:
                                  </span>
                                  <span className="font-mono break-all">{row.user_agent}</span>
                                </div>
                              )}
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                <div className="rounded-xl bg-surface border border-white/10 p-3">
                                  <div className="text-[11px] font-mono uppercase text-slateMuted mb-2">
                                    Before Snapshot (Redacted)
                                  </div>
                                  <pre className="font-mono text-xs text-frost/90 whitespace-pre-wrap break-words max-h-60 overflow-y-auto">
                                    {formatSnapshotJson(row.before_snapshot)}
                                  </pre>
                                </div>
                                <div className="rounded-xl bg-surface border border-white/10 p-3">
                                  <div className="text-[11px] font-mono uppercase text-slateMuted mb-2">
                                    After Snapshot / Metadata
                                  </div>
                                  <pre className="font-mono text-xs text-frost/90 whitespace-pre-wrap break-words max-h-60 overflow-y-auto">
                                    {formatSnapshotJson(row.after_snapshot ?? row.metadata)}
                                  </pre>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdminCursorPager
        basePath="/admin/audit"
        queryParams={{ scope: filter }}
        hasPrevious={hasCursor}
        nextCursor={nextCursor}
        pageCount={logs.length}
        itemLabel="entri"
      />
    </div>
  );
}
