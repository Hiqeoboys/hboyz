import { Suspense } from 'react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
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
  const { supabase } = session;

  let rowsQuery = supabase
    .from('student_verifications')
    .select(
      'id, user_id, full_name, institution_name, student_id_number, document_bucket, document_path, verification_method, academic_email_domain, status, rejection_reason, admin_notes, reviewed_by, reviewed_at, created_at, updated_at'
    )
    .order('created_at', { ascending: false })
    .limit(PAGE_SIZE + 1);

  let countQuery = supabase.from('student_verifications').select('id', { count: 'exact', head: true });

  if (statusFilter !== 'all') {
    rowsQuery = rowsQuery.eq('status', statusFilter);
    countQuery = countQuery.eq('status', statusFilter);
  }
  if (methodFilter !== 'all') {
    rowsQuery = rowsQuery.eq('verification_method', methodFilter);
    countQuery = countQuery.eq('verification_method', methodFilter);
  }
  if (beforeCursor) {
    rowsQuery = rowsQuery.lt('created_at', beforeCursor);
  }

  const [rowsRes, countRes] = await Promise.all([rowsQuery, countQuery]);

  const rawRows = (rowsRes.data ?? []) as StudentVerificationRow[];
  const hasMore = rawRows.length > PAGE_SIZE;
  const verifications = hasMore ? rawRows.slice(0, PAGE_SIZE) : rawRows;
  const nextCursor = hasMore ? verifications[verifications.length - 1]?.created_at ?? null : null;

  const ids = verifications.flatMap((v) => [v.user_id, v.reviewed_by]);
  const profilesMap = await loadProfilesMap(supabase, ids);

  return (
    <VerificationsManager
      verifications={verifications}
      profilesMap={profilesMap}
      totalCount={countRes.count ?? verifications.length}
      loadError={rowsRes.error?.message ?? null}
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
