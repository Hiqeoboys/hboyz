import { Suspense } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Bell,
  ExternalLink,
  Flag,
  GraduationCap,
  Siren,
  Users,
} from 'lucide-react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import {
  deriveSupabaseLogsUrl,
  formatAdminTimestamp,
  formatProfileLabel,
} from '@/lib/admin/types';
import { ReportCategoryBadge, ReportStatusBadge, SosStatusBadge } from '@/components/admin/AdminBadges';
import {
  AdminKpiGridSkeleton,
  AdminRecentEventsSkeleton,
} from '@/components/admin/AdminSkeletons';

type RecentEvent =
  | {
    kind: 'report';
    id: string;
    createdAt: string;
    actorId: string;
    title: string;
    category: string;
    status: string;
  }
  | {
    kind: 'sos';
    id: string;
    createdAt: string;
    actorId: string;
    title: string;
    coords: string;
    status: string;
  };

async function OverviewKpiSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;
  const nowIso = new Date().toISOString();
  const last24hIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [
    openReportsRes,
    pendingVerifsRes,
    sos24hRes,
    activeSosRes,
    totalUsersRes,
    activePlusRes,
  ] = await Promise.all([
    supabase
      .from('user_reports')
      .select('id', { count: 'exact', head: true })
      .in('status', ['open', 'in_review']),
    supabase
      .from('student_verifications')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending')
      .eq('verification_method', 'manual_ktm'),
    supabase
      .from('sos_events')
      .select('id', { count: 'exact', head: true })
      .gte('received_at', last24hIso),
    supabase
      .from('sos_events')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active'),
    supabase.from('profiles').select('id', { count: 'estimated', head: true }),
    supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('is_plus', true)
      .or(`plus_expires_at.is.null,plus_expires_at.gt.${nowIso}`),
  ]);

  const queryErrors = [
    openReportsRes.error?.message,
    pendingVerifsRes.error?.message,
    sos24hRes.error?.message,
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      {queryErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl bg-amber-400/10 border border-amber-400/35 p-4 flex items-start gap-3 text-sm text-frost"
        >
          <AlertCircle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-bold">Sebagian kueri admin gagal dimuat</div>
            <p className="text-xs text-slateMuted mt-1 leading-relaxed">
              Pastikan migrasi <code className="font-mono text-frost">20261129210000_admin_monitoring_panel.sql</code> sudah dijalankan.
              Detail: <span className="font-mono">{queryErrors[0]}</span>
            </p>
          </div>
        </div>
      )}

      <section aria-label="Ringkasan Metrik Operasional" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          href="/admin/reports"
          prefetch={false}
          className="group rounded-2xl bg-surface border border-white/10 hover:border-alpineTeal/40 p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-slateMuted">
            <span className="text-xs font-mono uppercase tracking-[0.1em]">Open Reports</span>
            <Flag className="w-4 h-4 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="mt-3 text-3xl font-mono font-bold text-frost">
            {openReportsRes.count ?? 0}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slateMuted">
            <span>Status open &amp; in review</span>
            <ArrowUpRight className="w-3.5 h-3.5 group-hover:text-alpineTeal transition-colors" aria-hidden="true" />
          </div>
        </Link>

        <Link
          href="/admin/verifications"
          prefetch={false}
          className="group rounded-2xl bg-surface border border-white/10 hover:border-alpineTeal/40 p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-slateMuted">
            <span className="text-xs font-mono uppercase tracking-[0.1em]">Pending Verifications</span>
            <GraduationCap className="w-4 h-4 text-alpineTeal" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="mt-3 text-3xl font-mono font-bold text-frost">
            {pendingVerifsRes.count ?? 0}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slateMuted">
            <span>Antrean KTM Hiqeo Plus</span>
            <ArrowUpRight className="w-3.5 h-3.5 group-hover:text-alpineTeal transition-colors" aria-hidden="true" />
          </div>
        </Link>

        <Link
          href="/admin/sos"
          prefetch={false}
          className="group rounded-2xl bg-surface border border-white/10 hover:border-alpineTeal/40 p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-slateMuted">
            <span className="text-xs font-mono uppercase tracking-[0.1em]">24h SOS Activations</span>
            <Siren className="w-4 h-4 text-sosCrimson" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="mt-3 text-3xl font-mono font-bold text-frost">
            {sos24hRes.count ?? 0}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slateMuted">
            <span>{activeSosRes.count ?? 0} sinyal sedang aktif</span>
            <ArrowUpRight className="w-3.5 h-3.5 group-hover:text-alpineTeal transition-colors" aria-hidden="true" />
          </div>
        </Link>

        <div className="rounded-2xl bg-surface border border-white/10 p-5">
          <div className="flex items-center justify-between text-slateMuted">
            <span className="text-xs font-mono uppercase tracking-[0.1em]">Users &amp; Plus</span>
            <Users className="w-4 h-4 text-emeraldCheck" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="mt-3 text-3xl font-mono font-bold text-frost">
            {totalUsersRes.count ?? 0}
          </div>
          <div className="mt-2 text-xs text-alpineTeal font-mono">
            {activePlusRes.count ?? 0} Active Hiqeo Plus
          </div>
        </div>
      </section>
    </div>
  );
}

async function OverviewRecentEventsSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;
  const { supabase } = session;

  const [recentReportsRes, recentSosRes] = await Promise.all([
    supabase
      .from('user_reports')
      .select('id, reporter_id, reason, category, status, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('sos_alerts')
      .select('id, user_id, mountain_name, area_label, lat, lng, status, received_at')
      .order('received_at', { ascending: false })
      .limit(5),
  ]);

  const queryError = recentReportsRes.error?.message ?? recentSosRes.error?.message ?? null;

  const reportRows = (recentReportsRes.data ?? []) as Array<{
    id: string;
    reporter_id: string;
    reason: string;
    category: string;
    status: string;
    created_at: string;
  }>;
  const sosRows = (recentSosRes.data ?? []) as Array<{
    id: string;
    user_id: string;
    mountain_name: string | null;
    area_label: string | null;
    lat: number;
    lng: number;
    status: string;
    received_at: string;
  }>;

  const actorIds = [
    ...reportRows.map((r) => r.reporter_id),
    ...sosRows.map((s) => s.user_id),
  ];
  const profilesMap = await loadProfilesMap(supabase, actorIds);

  const mergedEvents: RecentEvent[] = [
    ...reportRows.map((r) => ({
      kind: 'report' as const,
      id: r.id,
      createdAt: r.created_at,
      actorId: r.reporter_id,
      title: r.reason,
      category: r.category,
      status: r.status,
    })),
    ...sosRows.map((s) => ({
      kind: 'sos' as const,
      id: s.id,
      createdAt: s.received_at,
      actorId: s.user_id,
      title: s.mountain_name || s.area_label || 'Aktivasi SOS Hybrid',
      coords: `${Number(s.lat).toFixed(4)}, ${Number(s.lng).toFixed(4)}`,
      status: s.status,
    })),
  ]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 5);

  return (
    <section aria-label="5 Kejadian Operasional Terbaru" className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
      <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-frost">5 Kejadian Terbaru (Reports &amp; SOS)</h2>
          <p className="text-xs text-slateMuted mt-0.5">
            Gabungan kronologis laporan pengguna dan aktivasi darurat terbaru.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/reports"
            prefetch={false}
            className="min-h-[44px] px-3.5 rounded-lg border border-white/10 text-xs font-semibold text-slateMuted hover:text-frost hover:bg-white/5 inline-flex items-center"
          >
            Semua Reports
          </Link>
          <Link
            href="/admin/sos"
            prefetch={false}
            className="min-h-[44px] px-3.5 rounded-lg border border-white/10 text-xs font-semibold text-slateMuted hover:text-frost hover:bg-white/5 inline-flex items-center"
          >
            Log SOS
          </Link>
        </div>
      </div>

      {queryError && (
        <div
          role="alert"
          className="px-5 py-3 bg-amber-400/10 border-b border-amber-400/25 flex items-center gap-2 text-xs text-frost"
        >
          <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          <span className="font-mono">{queryError}</span>
        </div>
      )}

      {mergedEvents.length === 0 ? (
        <div className="p-10 text-center text-sm text-slateMuted">
          Belum ada laporan atau aktivasi SOS yang tercatat.
        </div>
      ) : (
        <div className="divide-y divide-white/10">
          {mergedEvents.map((event) => {
            const actor = profilesMap[event.actorId];
            return (
              <Link
                key={`${event.kind}-${event.id}`}
                href={event.kind === 'report' ? '/admin/reports' : '/admin/sos'}
                prefetch={false}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {event.kind === 'report' ? (
                      <>
                        <ReportCategoryBadge category={event.category} />
                        <ReportStatusBadge status={event.status} />
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center px-2 py-0.5 rounded border border-sosCrimson/35 bg-sosCrimson/15 text-[11px] font-mono uppercase text-sosCrimson">
                          SOS
                        </span>
                        <SosStatusBadge status={event.status} />
                      </>
                    )}
                    <span className="text-xs font-mono text-slateMuted">
                      {formatAdminTimestamp(event.createdAt)}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-frost truncate">
                    {event.title}
                  </div>
                  <div className="text-xs text-slateMuted">
                    {formatProfileLabel(actor, event.actorId)}
                    {event.kind === 'sos' ? (
                      <span className="font-mono text-alpineTeal ml-2">{event.coords}</span>
                    ) : null}
                  </div>
                </div>

                <span className="text-xs font-mono text-slateMuted shrink-0">
                  {event.id.slice(0, 8)}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function AdminOverviewPage() {
  const sentryDsnConfigured = Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN?.trim());
  const sentryDashboardUrl = process.env.NEXT_PUBLIC_SENTRY_DASHBOARD_URL?.trim() || null;
  const supabaseLogsUrl = deriveSupabaseLogsUrl();
  const webhookConfigured = Boolean(process.env.ADMIN_ALERT_WEBHOOK_URL?.trim());

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.16em] text-alpineTeal">
            System Telemetry
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-frost">
            Overview &amp; System Health
          </h1>
        </div>
        <div className="text-xs font-mono text-slateMuted">
          RLS Server-Verified
        </div>
      </div>

      <Suspense fallback={<AdminKpiGridSkeleton />}>
        <OverviewKpiSection />
      </Suspense>

      {/* Sentry & Supabase Logs Integration Panel */}
      <section aria-label="Integrasi Sentry dan Log Supabase" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-surface border border-white/10 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-[0.12em] text-slateMuted">
                Sentry Error Tracking
              </span>
              <span
                className={
                  sentryDsnConfigured
                    ? 'px-2 py-0.5 rounded border text-[10px] font-mono uppercase bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35'
                    : 'px-2 py-0.5 rounded border text-[10px] font-mono uppercase bg-white/5 text-slateMuted border-white/15'
                }
              >
                {sentryDsnConfigured ? 'Active' : 'Disabled Local'}
              </span>
            </div>
            <h2 className="mt-2 text-base font-bold text-frost">
              @sentry/nextjs &amp; Privacy Scrubber
            </h2>
            <p className="mt-1.5 text-xs text-slateMuted leading-relaxed">
              Trace rate <span className="font-mono text-frost">0.2</span>, redaksi token/sandi/chat otomatis via <span className="font-mono text-frost">beforeSend</span>.
            </p>
          </div>
          {sentryDashboardUrl ? (
            <a
              href={sentryDashboardUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-obsidian border border-white/15 hover:border-alpineTeal/40 text-xs font-semibold text-frost inline-flex items-center justify-between transition-colors"
            >
              <span>Buka Sentry Dashboard</span>
              <ExternalLink className="w-3.5 h-3.5 text-alpineTeal" aria-hidden="true" />
            </a>
          ) : (
            <div className="text-[11px] font-mono text-slateMuted rounded-xl bg-obsidian/60 border border-white/10 px-3 py-2.5">
              Setel NEXT_PUBLIC_SENTRY_DASHBOARD_URL untuk tautan langsung.
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-surface border border-white/10 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-[0.12em] text-slateMuted">
                Supabase Infrastructure
              </span>
              <Activity className="w-4 h-4 text-alpineTeal" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 className="mt-2 text-base font-bold text-frost">
              Supabase Edge &amp; DB Logs
            </h2>
            <p className="mt-1.5 text-xs text-slateMuted leading-relaxed">
              Pantau eksekusi Edge Functions (<span className="font-mono text-frost">send-push-notif</span>, <span className="font-mono text-frost">send-sos-whatsapp</span>) dan kueri Postgres.
            </p>
          </div>
          {supabaseLogsUrl ? (
            <a
              href={supabaseLogsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-obsidian border border-white/15 hover:border-alpineTeal/40 text-xs font-semibold text-frost inline-flex items-center justify-between transition-colors"
            >
              <span>Buka Supabase Edge Logs</span>
              <ExternalLink className="w-3.5 h-3.5 text-alpineTeal" aria-hidden="true" />
            </a>
          ) : (
            <div className="text-[11px] font-mono text-slateMuted rounded-xl bg-obsidian/60 border border-white/10 px-3 py-2.5">
              URL proyek Supabase terdeteksi otomatis setelah env disetel.
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-surface border border-white/10 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-[0.12em] text-slateMuted">
                Discord / Telegram Alerts
              </span>
              <span
                className={
                  webhookConfigured
                    ? 'px-2 py-0.5 rounded border text-[10px] font-mono uppercase bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35'
                    : 'px-2 py-0.5 rounded border text-[10px] font-mono uppercase bg-white/5 text-slateMuted border-white/15'
                }
              >
                {webhookConfigured ? 'Connected' : 'Optional'}
              </span>
            </div>
            <h2 className="mt-2 text-base font-bold text-frost">
              Webhook Notifikasi Kritis
            </h2>
            <p className="mt-1.5 text-xs text-slateMuted leading-relaxed">
              Endpoint receiver siap di <span className="font-mono text-frost">/api/admin/webhooks/supabase</span> untuk ping SOS dan laporan baru.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-slateMuted rounded-xl bg-obsidian/60 border border-white/10 px-3 py-2.5">
            <Bell className="w-3.5 h-3.5 text-alpineTeal shrink-0" aria-hidden="true" />
            <span className="truncate">Env: ADMIN_ALERT_WEBHOOK_URL</span>
          </div>
        </div>
      </section>

      <Suspense fallback={<AdminRecentEventsSkeleton />}>
        <OverviewRecentEventsSection />
      </Suspense>
    </div>
  );
}
