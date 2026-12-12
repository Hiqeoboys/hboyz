import { Suspense } from 'react';
import { requireAdminPageSession } from '@/lib/admin/auth';
import { serverApiFetch } from '@/lib/api/server';
import { isGuideNeedsCompletion, type MountainTrailGuideRow } from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { MountainsManager } from '@/components/admin/MountainsManager';

function toStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

async function MountainsDataSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;

  const res = await serverApiFetch<{
    trails?: Array<
      Omit<MountainTrailGuideRow, 'waypoint_names' | 'requirements'> & {
        waypoint_names: unknown;
        requirements: unknown;
      }
    >;
  }>('/v1/admin/mountains');

  const guides: MountainTrailGuideRow[] = (res.data?.trails ?? []).map((typed) => ({
    ...typed,
    waypoint_names: toStringArray(typed.waypoint_names),
    requirements: toStringArray(typed.requirements),
  }));

  const initialCounts = {
    total: guides.length,
    verified: guides.filter((g) => g.verified_at !== null).length,
    needsCompletion: guides.filter((g) => isGuideNeedsCompletion(g)).length,
    closed: guides.filter((g) => g.trail_status === 'closed').length,
  };

  return (
    <MountainsManager
      initialGuides={guides}
      initialCounts={initialCounts}
      loadError={!res.ok ? (res.errorMessage ?? 'Gagal memuat daftar jalur gunung.') : null}
    />
  );
}

export default function AdminMountainsPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-[0.16em] text-alpineTeal">
          Kurasi Jalur Pendakian
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">
          Info Gunung &amp; Perizinan
        </h1>
      </div>

      <Suspense fallback={<AdminTableContentSkeleton showStats />}>
        <MountainsDataSection />
      </Suspense>
    </div>
  );
}
