import { loadProfilesMap, requireAdminUser } from '@/lib/admin/auth';
import type { AdminAuditLogRow } from '@/lib/admin/types';
import { AuditLogTable } from '@/components/admin/AuditLogTable';

export default async function AdminAuditPage() {
  const { supabase } = await requireAdminUser();

  const { data, error } = await supabase
    .from('admin_audit_logs')
    .select('id, admin_id, action, target_type, target_id, metadata, created_at')
    .order('created_at', { ascending: false })
    .limit(200);

  const logs = (data ?? []) as AdminAuditLogRow[];
  const profilesMap = await loadProfilesMap(
    supabase,
    logs.map((l) => l.admin_id)
  );

  return (
    <AuditLogTable
      logs={logs}
      profilesMap={profilesMap}
      loadError={error?.message ?? null}
    />
  );
}
