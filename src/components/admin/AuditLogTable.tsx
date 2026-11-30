'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Search } from 'lucide-react';
import { AdminCursorPager } from '@/components/admin/AdminCursorPager';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  formatAdminTimestamp,
  formatProfileLabel,
  type AdminAuditLogRow,
  type ProfileLite,
} from '@/lib/admin/types';
import { cn } from '@/lib/utils';

export type AuditScopeFilter = 'all' | 'report' | 'student_verification' | 'other';

const FILTERS: Array<{ value: AuditScopeFilter; label: string }> = [
  { value: 'all', label: 'All Actions' },
  { value: 'report', label: 'Reports' },
  { value: 'student_verification', label: 'Verifications' },
  { value: 'other', label: 'System / Other' },
];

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
  const debouncedQuery = useDebouncedValue(query, 150);

  useEffect(() => {
    setFilter(initialScope);
  }, [initialScope]);

  function navigateScope(nextScope: AuditScopeFilter) {
    setFilter(nextScope);
    router.push(
      nextScope !== 'all'
        ? `/admin/audit?scope=${encodeURIComponent(nextScope)}`
        : '/admin/audit'
    );
  }

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return logs.filter((row) => {
      if (filter === 'report' && !row.action.startsWith('report.')) return false;
      if (
        filter === 'student_verification' &&
        !row.action.startsWith('student_verification.')
      ) {
        return false;
      }
      if (
        filter === 'other' &&
        (row.action.startsWith('report.') || row.action.startsWith('student_verification.'))
      ) {
        return false;
      }
      if (!q) return true;
      const actor = formatProfileLabel(profilesMap[row.admin_id], row.admin_id).toLowerCase();
      return (
        row.action.toLowerCase().includes(q) ||
        row.target_id.toLowerCase().includes(q) ||
        row.target_type.toLowerCase().includes(q) ||
        actor.includes(q)
      );
    });
  }, [logs, profilesMap, filter, debouncedQuery]);

  const resolvedTotal = totalCount ?? logs.length;

  return (
    <div className="space-y-6">
      {loadError && (
        <div
          role="alert"
          className="rounded-xl bg-sosCrimson/10 border border-sosCrimson/35 p-4 flex items-center gap-3 text-xs text-frost"
        >
          <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0" aria-hidden="true" />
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
              className={cn(
                'min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border transition-colors',
                filter === f.value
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
            {filtered.length} / {resolvedTotal} entri
            {resolvedTotal > logs.length ? ` (memuat ${logs.length} terbaru)` : ''}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slateMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari aksi, admin, target ID..."
              aria-label="Cari aktivitas admin"
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slateMuted">
            Belum ada aktivitas admin yang tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase tracking-[0.1em] text-slateMuted bg-obsidian/40">
                  <th className="py-3.5 px-4">Waktu</th>
                  <th className="py-3.5 px-4">Admin</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Target</th>
                  <th className="py-3.5 px-4">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {filtered.map((row) => {
                  const actor = profilesMap[row.admin_id];
                  const metaText =
                    row.metadata && Object.keys(row.metadata).length > 0
                      ? JSON.stringify(row.metadata)
                      : '-';
                  return (
                    <tr key={row.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs text-slateMuted whitespace-nowrap">
                        {formatAdminTimestamp(row.created_at)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs font-semibold text-frost">
                          {formatProfileLabel(actor, row.admin_id)}
                        </div>
                        {actor?.role && (
                          <span className="font-mono text-[10px] uppercase text-alpineTeal">
                            {actor.role}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-alpineTeal whitespace-nowrap">
                        {row.action}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-frost whitespace-nowrap">
                        {row.target_type}: {row.target_id.slice(0, 12)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slateMuted max-w-sm truncate">
                        {metaText}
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
