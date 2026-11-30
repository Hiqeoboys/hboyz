import { Suspense } from 'react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import type { StudentVerificationRow } from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { VerificationsManager } from '@/components/admin/VerificationsManager';

async function VerificationsDataSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  const [rowsRes, countRes] = await Promise.all([
    supabase
      .from('student_verifications')
      .select(
        'id, user_id, full_name, institution_name, student_id_number, document_bucket, document_path, status, rejection_reason, admin_notes, reviewed_by, reviewed_at, created_at, updated_at'
      )
      .order('created_at', { ascending: false })
      .limit(100),
    supabase.from('student_verifications').select('id', { count: 'exact', head: true }),
  ]);

  const verifications = (rowsRes.data ?? []) as StudentVerificationRow[];
  const ids = verifications.flatMap((v) => [v.user_id, v.reviewed_by]);
  const profilesMap = await loadProfilesMap(supabase, ids);

  return (
    <VerificationsManager
      verifications={verifications}
      profilesMap={profilesMap}
      totalCount={countRes.count ?? verifications.length}
      loadError={rowsRes.error?.message ?? null}
    />
  );
}

export default function AdminVerificationsPage() {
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

      <Suspense fallback={<AdminTableContentSkeleton />}>
        <VerificationsDataSection />
      </Suspense>
    </div>
  );
}
