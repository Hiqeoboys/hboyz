import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import type { StudentVerificationRow } from '@/lib/admin/types';
import { VerificationsManager } from '@/components/admin/VerificationsManager';

export default async function AdminVerificationsPage() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  const { data, error } = await supabase
    .from('student_verifications')
    .select(
      'id, user_id, full_name, institution_name, student_id_number, document_bucket, document_path, status, rejection_reason, admin_notes, reviewed_by, reviewed_at, created_at, updated_at'
    )
    .order('created_at', { ascending: false })
    .limit(150);

  const verifications = (data ?? []) as StudentVerificationRow[];
  const ids = verifications.flatMap((v) => [v.user_id, v.reviewed_by]);
  const profilesMap = await loadProfilesMap(supabase, ids);

  return (
    <VerificationsManager
      verifications={verifications}
      profilesMap={profilesMap}
      loadError={error?.message ?? null}
    />
  );
}
