import { Suspense } from 'react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import type { SosAlertRow } from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { SosAuditTable } from '@/components/admin/SosAuditTable';

async function SosDataSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  const [rowsRes, countRes] = await Promise.all([
    supabase
      .from('sos_alerts')
      .select(
        'id, user_id, lat, lng, accuracy_m, altitude_m, battery_pct, sos_mode, category, mountain_name, area_label, local_time_hhmm, message, status, push_dispatched_at, created_at, received_at, cancelled_at, dispatch_count, delivery_status'
      )
      .order('received_at', { ascending: false })
      .limit(100),
    supabase.from('sos_alerts').select('id', { count: 'exact', head: true }),
  ]);

  const alerts = (rowsRes.data ?? []) as SosAlertRow[];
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
    />
  );
}

export default function AdminSosPage() {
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

      <Suspense fallback={<AdminTableContentSkeleton />}>
        <SosDataSection />
      </Suspense>
    </div>
  );
}
