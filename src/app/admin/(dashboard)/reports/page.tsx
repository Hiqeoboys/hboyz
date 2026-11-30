import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import type { UserReportRow } from '@/lib/admin/types';
import { ReportsManager } from '@/components/admin/ReportsManager';

export default async function AdminReportsPage() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  const { data, error } = await supabase
    .from('user_reports')
    .select(
      'id, reporter_id, target_user_id, reason, details, category, status, admin_notes, resolved_by, content_snippet, target_ref, metadata, created_at, updated_at'
    )
    .order('created_at', { ascending: false })
    .limit(150);

  const reports = (data ?? []) as UserReportRow[];
  const profileIds = reports.flatMap((r) => [r.reporter_id, r.target_user_id, r.resolved_by]);
  const profilesMap = await loadProfilesMap(supabase, profileIds);

  return (
    <ReportsManager
      reports={reports}
      profilesMap={profilesMap}
      loadError={error?.message ?? null}
    />
  );
}
