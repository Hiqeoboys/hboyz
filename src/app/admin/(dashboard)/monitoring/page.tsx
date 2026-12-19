import { Suspense } from 'react';
import { requireAdminPageSession } from '@/lib/admin/auth';
import { serverApiFetch } from '@/lib/api/server';
import type {
  AppErrorLogRow,
  BlockedIpRow,
  MonitoringSummaryResponse,
  SecurityEventRow,
} from '@/lib/admin/types';
import { AdminTableContentSkeleton } from '@/components/admin/AdminSkeletons';
import { MonitoringDashboard } from '@/components/admin/MonitoringDashboard';

async function MonitoringDataSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;

  const [summaryRes, eventsRes, errorsRes, blocksRes] = await Promise.all([
    serverApiFetch<MonitoringSummaryResponse>('/v1/admin/monitoring/summary'),
    serverApiFetch<{ events?: SecurityEventRow[] }>('/v1/admin/monitoring/events?range=24h&limit=50'),
    serverApiFetch<{ errors?: AppErrorLogRow[] }>('/v1/admin/monitoring/errors?range=24h&limit=50'),
    serverApiFetch<{ blocks?: BlockedIpRow[] }>('/v1/admin/monitoring/blocked-ips'),
  ]);

  const firstError =
    (!summaryRes.ok && summaryRes.errorMessage) ||
    (!eventsRes.ok && eventsRes.errorMessage) ||
    null;

  return (
    <MonitoringDashboard
      isAdmin={session.profile.role === 'admin'}
      initialSummary={summaryRes.ok ? summaryRes.data : null}
      initialEvents={eventsRes.data?.events ?? []}
      initialErrors={errorsRes.data?.errors ?? []}
      initialBlocks={blocksRes.data?.blocks ?? []}
      initialError={firstError}
    />
  );
}

export default function AdminMonitoringPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-alpineTeal">
            Incident Response &amp; Error Telemetry
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">
            Monitoring Log &amp; Anomali Keamanan
          </h1>
        </div>
        <div className="text-xs font-mono text-slateMuted">
          Scrubbed Text-Only · Real-Time Rules
        </div>
      </div>

      <Suspense fallback={<AdminTableContentSkeleton showStats />}>
        <MonitoringDataSection />
      </Suspense>
    </div>
  );
}
