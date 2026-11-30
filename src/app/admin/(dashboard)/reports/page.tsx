import { Suspense } from 'react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import type { UserReportRow } from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { ReportsManager } from '@/components/admin/ReportsManager';

async function ReportsDataSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  const [rowsRes, countRes] = await Promise.all([
    supabase
      .from('user_reports')
      .select(
        'id, reporter_id, target_user_id, reason, details, category, status, admin_notes, resolved_by, content_snippet, target_ref, metadata, created_at, updated_at'
      )
      .order('created_at', { ascending: false })
      .limit(100),
    supabase.from('user_reports').select('id', { count: 'exact', head: true }),
  ]);

  const reports = (rowsRes.data ?? []) as UserReportRow[];
  const profileIds = reports.flatMap((r) => [r.reporter_id, r.target_user_id, r.resolved_by]);
  const profilesMap = await loadProfilesMap(supabase, profileIds);

  return (
    <ReportsManager
      reports={reports}
      profilesMap={profilesMap}
      totalCount={countRes.count ?? reports.length}
      loadError={rowsRes.error?.message ?? null}
    />
  );
}

export default function AdminReportsPage() {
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

      <Suspense fallback={<AdminTableContentSkeleton />}>
        <ReportsDataSection />
      </Suspense>
    </div>
  );
}
