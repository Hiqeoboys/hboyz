import { Suspense } from 'react';
import { AlertCircle, ShieldAlert } from 'lucide-react';
import { requireAdminPageSession } from '@/lib/admin/auth';
import { serverApiFetch } from '@/lib/api/server';
import type { AdminStats } from '@/lib/admin/types';
import { AdminStatisticsSkeleton } from '@/components/admin/AdminSkeletons';
import { StatisticsDashboard } from '@/components/admin/StatisticsDashboard';

async function StatisticsSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;

  if (session.profile.role !== 'admin') {
    return (
      <div role="alert" className="rounded-2xl bg-surface border border-warning/35 p-6 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-warningText shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-frost">Khusus role admin</h2>
          <p className="text-sm text-slateMuted">
            Halaman ini memuat angka pendapatan. Akun Anda berstatus {session.profile.role}.
          </p>
        </div>
      </div>
    );
  }

  const res = await serverApiFetch<AdminStats>('/v1/admin/stats');
  if (!res.ok || !res.data) {
    return (
      <div role="alert" className="rounded-2xl bg-surface border border-zoneClimb/35 p-6 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-zoneClimb shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-frost">Statistik gagal dimuat</h2>
            <p className="text-sm text-slateMuted">
              {res.errorMessage || 'Server tidak menjawab.'} Tidak ada data yang berubah.
            </p>
          </div>
          <form action="/admin/statistics">
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl border border-white/15 text-sm font-semibold text-frost hover:bg-white/5 transition-colors"
            >
              Muat ulang
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <StatisticsDashboard stats={res.data} />;
}

export default function AdminStatisticsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">Statistik</h1>
      <Suspense fallback={<AdminStatisticsSkeleton />}>
        <StatisticsSection />
      </Suspense>
    </div>
  );
}
