import { Suspense } from 'react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import type { ReportCategory, ReportStatus, UserReportRow } from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { ReportsManager } from '@/components/admin/ReportsManager';

const PAGE_SIZE = 50;
const VALID_STATUSES = new Set<ReportStatus>(['open', 'in_review', 'resolved', 'dismissed']);
const VALID_CATEGORIES = new Set<ReportCategory>(['account', 'chat', 'bug']);

function readSingleParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? '';
}

function parseIsoCursor(raw: string): string | null {
  if (!raw) return null;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

async function ReportsDataSection({
  statusFilter,
  categoryFilter,
  beforeCursor,
}: {
  statusFilter: 'all' | ReportStatus;
  categoryFilter: 'all' | ReportCategory;
  beforeCursor: string | null;
}) {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  let rowsQuery = supabase
    .from('user_reports')
    .select(
      'id, reporter_id, target_user_id, reason, details, category, status, admin_notes, resolved_by, content_snippet, target_ref, metadata, created_at, updated_at'
    )
    .order('created_at', { ascending: false })
    .limit(PAGE_SIZE + 1);

  let countQuery = supabase.from('user_reports').select('id', { count: 'exact', head: true });

  if (statusFilter !== 'all') {
    rowsQuery = rowsQuery.eq('status', statusFilter);
    countQuery = countQuery.eq('status', statusFilter);
  }
  if (categoryFilter !== 'all') {
    rowsQuery = rowsQuery.eq('category', categoryFilter);
    countQuery = countQuery.eq('category', categoryFilter);
  }
  if (beforeCursor) {
    rowsQuery = rowsQuery.lt('created_at', beforeCursor);
  }

  const [rowsRes, countRes] = await Promise.all([rowsQuery, countQuery]);

  const rawReports = (rowsRes.data ?? []) as UserReportRow[];
  const hasMore = rawReports.length > PAGE_SIZE;
  const reports = hasMore ? rawReports.slice(0, PAGE_SIZE) : rawReports;
  const nextCursor = hasMore ? reports[reports.length - 1]?.created_at ?? null : null;

  const profileIds = reports.flatMap((r) => [r.reporter_id, r.target_user_id, r.resolved_by]);
  const profilesMap = await loadProfilesMap(supabase, profileIds);

  return (
    <ReportsManager
      reports={reports}
      profilesMap={profilesMap}
      totalCount={countRes.count ?? reports.length}
      loadError={rowsRes.error?.message ?? null}
      initialStatus={statusFilter}
      initialCategory={categoryFilter}
      hasCursor={Boolean(beforeCursor)}
      nextCursor={nextCursor}
    />
  );
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const rawStatus = readSingleParam(resolved.status) as ReportStatus;
  const rawCategory = readSingleParam(resolved.category) as ReportCategory;
  const statusFilter: 'all' | ReportStatus = VALID_STATUSES.has(rawStatus) ? rawStatus : 'all';
  const categoryFilter: 'all' | ReportCategory = VALID_CATEGORIES.has(rawCategory)
    ? rawCategory
    : 'all';
  const beforeCursor = parseIsoCursor(readSingleParam(resolved.before));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-[0.16em] text-alpineTeal">
          Moderation Queue
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">
          Account, Chat &amp; Bug Reports
        </h1>
      </div>

      <Suspense
        key={`${statusFilter}-${categoryFilter}-${beforeCursor ?? 'head'}`}
        fallback={<AdminTableContentSkeleton />}
      >
        <ReportsDataSection
          statusFilter={statusFilter}
          categoryFilter={categoryFilter}
          beforeCursor={beforeCursor}
        />
      </Suspense>
    </div>
  );
}
