import { Suspense } from 'react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import type { AdminAuditLogRow } from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { AuditLogTable, type AuditScopeFilter } from '@/components/admin/AuditLogTable';

const PAGE_SIZE = 50;
const VALID_SCOPES = new Set<AuditScopeFilter>(['report', 'student_verification', 'other']);

function readSingleParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? '';
}

function parseIsoCursor(raw: string): string | null {
  if (!raw) return null;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

async function AuditDataSection({
  scopeFilter,
  beforeCursor,
}: {
  scopeFilter: AuditScopeFilter;
  beforeCursor: string | null;
}) {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  let rowsQuery = supabase
    .from('admin_audit_logs')
    .select('id, admin_id, action, target_type, target_id, metadata, created_at')
    .order('created_at', { ascending: false })
    .limit(PAGE_SIZE + 1);

  let countQuery = supabase.from('admin_audit_logs').select('id', { count: 'exact', head: true });

  if (scopeFilter === 'report') {
    rowsQuery = rowsQuery.like('action', 'report.%');
    countQuery = countQuery.like('action', 'report.%');
  } else if (scopeFilter === 'student_verification') {
    rowsQuery = rowsQuery.like('action', 'student_verification.%');
    countQuery = countQuery.like('action', 'student_verification.%');
  } else if (scopeFilter === 'other') {
    rowsQuery = rowsQuery
      .not('action', 'like', 'report.%')
      .not('action', 'like', 'student_verification.%');
    countQuery = countQuery
      .not('action', 'like', 'report.%')
      .not('action', 'like', 'student_verification.%');
  }

  if (beforeCursor) {
    rowsQuery = rowsQuery.lt('created_at', beforeCursor);
  }

  const [rowsRes, countRes] = await Promise.all([rowsQuery, countQuery]);

  const rawLogs = (rowsRes.data ?? []) as AdminAuditLogRow[];
  const hasMore = rawLogs.length > PAGE_SIZE;
  const logs = hasMore ? rawLogs.slice(0, PAGE_SIZE) : rawLogs;
  const nextCursor = hasMore ? logs[logs.length - 1]?.created_at ?? null : null;

  const profilesMap = await loadProfilesMap(
    supabase,
    logs.map((l) => l.admin_id)
  );

  return (
    <AuditLogTable
      logs={logs}
      profilesMap={profilesMap}
      totalCount={countRes.count ?? logs.length}
      loadError={rowsRes.error?.message ?? null}
      initialScope={scopeFilter}
      hasCursor={Boolean(beforeCursor)}
      nextCursor={nextCursor}
    />
  );
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const rawScope = readSingleParam(resolved.scope) as AuditScopeFilter;
  const scopeFilter: AuditScopeFilter = VALID_SCOPES.has(rawScope) ? rawScope : 'all';
  const beforeCursor = parseIsoCursor(readSingleParam(resolved.before));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-[0.16em] text-alpineTeal">
          Accountability
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">
          Admin Activity Log
        </h1>
      </div>

      <Suspense
        key={`${scopeFilter}-${beforeCursor ?? 'head'}`}
        fallback={<AdminTableContentSkeleton />}
      >
        <AuditDataSection
          scopeFilter={scopeFilter}
          beforeCursor={beforeCursor}
        />
      </Suspense>
    </div>
  );
}
