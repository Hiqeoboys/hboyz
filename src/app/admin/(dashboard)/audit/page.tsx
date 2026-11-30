import { Suspense } from 'react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import type { AdminAuditLogRow } from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { AuditLogTable } from '@/components/admin/AuditLogTable';

async function AuditDataSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  const [rowsRes, countRes] = await Promise.all([
    supabase
      .from('admin_audit_logs')
      .select('id, admin_id, action, target_type, target_id, metadata, created_at')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase.from('admin_audit_logs').select('id', { count: 'exact', head: true }),
  ]);

  const logs = (rowsRes.data ?? []) as AdminAuditLogRow[];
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
    />
  );
}

export default function AdminAuditPage() {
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

      <Suspense fallback={<AdminTableContentSkeleton />}>
        <AuditDataSection />
      </Suspense>
    </div>
  );
}
