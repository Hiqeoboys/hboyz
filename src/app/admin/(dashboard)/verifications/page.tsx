import { Suspense } from 'react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import { serverApiFetch } from '@/lib/api/server';
import type {
  StudentVerificationRow,
  VerificationMethod,
  VerificationStatus,
} from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { VerificationsManager } from '@/components/admin/VerificationsManager';

const PAGE_SIZE = 50;
const VALID_STATUSES = new Set<VerificationStatus>(['pending', 'approved', 'rejected']);
const VALID_METHODS = new Set<VerificationMethod>(['manual_ktm', 'academic_email']);

function readSingleParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? '';
}

function parseIsoCursor(raw: string): string | null {
  if (!raw) return null;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

async function VerificationsDataSection({
  statusFilter,
  methodFilter,
  beforeCursor,
}: {
  statusFilter: 'all' | VerificationStatus;
  methodFilter: 'all' | VerificationMethod;
  beforeCursor: string | null;
}) {
  const session = await requireAdminPageSession();
  if (!session) return null;

  const qs = new URLSearchParams({ limit: String(PAGE_SIZE + 1) });
  if (statusFilter !== 'all') qs.set('status', statusFilter);
  if (methodFilter !== 'all') qs.set('method', methodFilter);
  if (beforeCursor) qs.set('before', beforeCursor);

  const res = await serverApiFetch<{
    verifications?: Array<Partial<StudentVerificationRow> & { id: string; user_id: string }>;
    totalCount?: number;
  }>(`/v1/admin/verifications?${qs.toString()}`);

  const rawRows = (res.data?.verifications ?? []).map((row) => ({
    ...row,
    document_bucket: row.document_bucket ?? 'student-verifications',
  })) as StudentVerificationRow[];
  const hasMore = rawRows.length > PAGE_SIZE;
  const verifications = hasMore ? rawRows.slice(0, PAGE_SIZE) : rawRows;
  const nextCursor = hasMore ? verifications[verifications.length - 1]?.created_at ?? null : null;

  const ids = verifications.flatMap((v) => [v.user_id, v.reviewed_by]);
  const profilesMap = await loadProfilesMap(ids);

  return (
    <VerificationsManager
      verifications={verifications}
      profilesMap={profilesMap}
      totalCount={res.data?.totalCount ?? verifications.length}
      loadError={!res.ok ? (res.errorMessage ?? 'Gagal memuat data verifikasi.') : null}
      initialStatus={statusFilter}
      initialMethod={methodFilter}
      hasCursor={Boolean(beforeCursor)}
      nextCursor={nextCursor}
    />
  );
}

export default async function AdminVerificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const rawStatus = readSingleParam(resolved.status) as VerificationStatus;
  const statusFilter: 'all' | VerificationStatus = VALID_STATUSES.has(rawStatus)
    ? rawStatus
    : 'all';
  const rawMethod = readSingleParam(resolved.method) as VerificationMethod;
  const methodFilter: 'all' | VerificationMethod = VALID_METHODS.has(rawMethod)
    ? rawMethod
    : 'all';
  const beforeCursor = parseIsoCursor(readSingleParam(resolved.before));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-[0.16em] text-alpineTeal">
          Hiqeo Plus Student
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">
          Verifikasi Pelajar &amp; Mahasiswa
        </h1>
      </div>

      <Suspense
        key={`${statusFilter}-${methodFilter}-${beforeCursor ?? 'head'}`}
        fallback={<AdminTableContentSkeleton />}
      >
        <VerificationsDataSection
          statusFilter={statusFilter}
          methodFilter={methodFilter}
          beforeCursor={beforeCursor}
        />
      </Suspense>
    </div>
  );
}
