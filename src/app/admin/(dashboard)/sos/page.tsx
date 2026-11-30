import { Suspense } from 'react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import type { SosAlertRow, SosStatus } from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { SosAuditTable } from '@/components/admin/SosAuditTable';

const PAGE_SIZE = 50;
const VALID_STATUSES = new Set<SosStatus>(['active', 'cancelled', 'resolved']);

function readSingleParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? '';
}

function parseIsoCursor(raw: string): string | null {
  if (!raw) return null;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

async function SosDataSection({
  statusFilter,
  beforeCursor,
}: {
  statusFilter: 'all' | SosStatus;
  beforeCursor: string | null;
}) {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  let rowsQuery = supabase
    .from('sos_alerts')
    .select(
      'id, user_id, lat, lng, accuracy_m, altitude_m, battery_pct, sos_mode, category, mountain_name, area_label, local_time_hhmm, message, status, push_dispatched_at, created_at, received_at, cancelled_at, dispatch_count, delivery_status'
    )
    .order('received_at', { ascending: false })
    .limit(PAGE_SIZE + 1);

  let countQuery = supabase.from('sos_alerts').select('id', { count: 'exact', head: true });

  if (statusFilter !== 'all') {
    rowsQuery = rowsQuery.eq('status', statusFilter);
    countQuery = countQuery.eq('status', statusFilter);
  }
  if (beforeCursor) {
    rowsQuery = rowsQuery.lt('received_at', beforeCursor);
  }

  const [rowsRes, countRes] = await Promise.all([rowsQuery, countQuery]);

  const rawAlerts = (rowsRes.data ?? []) as SosAlertRow[];
  const hasMore = rawAlerts.length > PAGE_SIZE;
  const alerts = hasMore ? rawAlerts.slice(0, PAGE_SIZE) : rawAlerts;
  const nextCursor = hasMore ? alerts[alerts.length - 1]?.received_at ?? null : null;

  const profilesMap = await loadProfilesMap(
    supabase,
    alerts.map((a) => a.user_id)
  );

  return (
    <SosAuditTable
      alerts={alerts}
      profilesMap={profilesMap}
      totalCount={countRes.count ?? alerts.length}
      loadError={rowsRes.error?.message ?? null}
      initialStatus={statusFilter}
      hasCursor={Boolean(beforeCursor)}
      nextCursor={nextCursor}
    />
  );
}

export default async function AdminSosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const rawStatus = readSingleParam(resolved.status) as SosStatus;
  const statusFilter: 'all' | SosStatus = VALID_STATUSES.has(rawStatus) ? rawStatus : 'all';
  const beforeCursor = parseIsoCursor(readSingleParam(resolved.before));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-[0.16em] text-sosCrimson">
          Emergency Audit Trail
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">
          Hybrid SOS Audit Log
        </h1>
      </div>

      <Suspense
        key={`${statusFilter}-${beforeCursor ?? 'head'}`}
        fallback={<AdminTableContentSkeleton />}
      >
        <SosDataSection
          statusFilter={statusFilter}
          beforeCursor={beforeCursor}
        />
      </Suspense>
    </div>
  );
}
