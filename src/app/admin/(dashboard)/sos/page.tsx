import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import type { SosAlertRow } from '@/lib/admin/types';
import { SosAuditTable } from '@/components/admin/SosAuditTable';

export default async function AdminSosPage() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  const { data, error } = await supabase
    .from('sos_alerts')
    .select(
      'id, user_id, lat, lng, accuracy_m, altitude_m, battery_pct, sos_mode, category, mountain_name, area_label, local_time_hhmm, message, status, push_dispatched_at, created_at, received_at, cancelled_at, dispatch_count, delivery_status'
    )
    .order('received_at', { ascending: false })
    .limit(150);

  const alerts = (data ?? []) as SosAlertRow[];
  const profilesMap = await loadProfilesMap(
    supabase,
    alerts.map((a) => a.user_id)
  );

  return (
    <SosAuditTable
      alerts={alerts}
      profilesMap={profilesMap}
      loadError={error?.message ?? null}
    />
  );
}
