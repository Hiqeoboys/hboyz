import { Suspense } from 'react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import { serverApiFetch } from '@/lib/api/server';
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

  const qs = new URLSearchParams({ limit: String(PAGE_SIZE + 1) });
  if (statusFilter !== 'all') qs.set('status', statusFilter);
  if (categoryFilter !== 'all') qs.set('category', categoryFilter);
  if (beforeCursor) qs.set('before', beforeCursor);

  const res = await serverApiFetch<{ reports?: UserReportRow[]; totalCount?: number }>(
    `/v1/admin/reports?${qs.toString()}`,
  );

  const rawReports = res.data?.reports ?? [];
  const hasMore = rawReports.length > PAGE_SIZE;
  const reports = hasMore ? rawReports.slice(0, PAGE_SIZE) : rawReports;
  const nextCursor = hasMore ? reports[reports.length - 1]?.created_at ?? null : null;

  const profileIds = reports.flatMap((r) => [r.reporter_id, r.target_user_id, r.resolved_by]);
  const profilesMap = await loadProfilesMap(profileIds);

  return (
    <ReportsManager
      reports={reports}
      profilesMap={profilesMap}
      totalCount={res.data?.totalCount ?? reports.length}
      loadError={!res.ok ? (res.errorMessage ?? 'Gagal memuat laporan.') : null}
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
