import { Suspense } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Bell,
  Database,
  ExternalLink,
  Flag,
  GraduationCap,
  ShieldAlert,
  Siren,
  Users,
} from 'lucide-react';
import { loadProfilesMap, requireAdminPageSession } from '@/lib/admin/auth';
import { serverApiFetch } from '@/lib/api/server';
import {
  deriveApiHealthUrl,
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

interface OverviewResponse {
  kpi?: {
    open_reports: number;
    pending_verifications: number;
    active_sos: number;
    sos_last_24h: number;
    total_users: number;
    active_plus_users: number;
  };
  recentReports?: Array<{
    id: string;
    reporter_id: string;
    reason: string;
    category: string;
    status: string;
    created_at: string;
  }>;
  recentSos?: Array<{
    id: string;
    user_id: string;
    mountain_name: string | null;
    area_label: string | null;
    lat: number;
    lng: number;
    status: string;
    received_at: string;
  }>;
}

async function OverviewKpiSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;

  const res = await serverApiFetch<OverviewResponse>('/v1/admin/overview');
  const kpi = res.data?.kpi;

  return (
    <div className="space-y-4">
      {!res.ok && (
        <div
          role="alert"
          className="rounded-xl bg-amber-400/10 border border-amber-400/35 p-4 flex items-start gap-3 text-sm text-frost"
        >
          <AlertCircle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-bold">Sebagian metrik admin gagal dimuat</div>
            <p className="text-xs text-slateMuted mt-1 leading-relaxed">
              Detail: <span className="font-mono">{res.errorMessage || 'API tidak terjangkau'}</span>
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
            {kpi?.open_reports ?? 0}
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
            {kpi?.pending_verifications ?? 0}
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
            {kpi?.sos_last_24h ?? 0}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slateMuted">
            <span>{kpi?.active_sos ?? 0} sinyal sedang aktif</span>
            <ArrowUpRight className="w-3.5 h-3.5 group-hover:text-alpineTeal transition-colors" aria-hidden="true" />
          </div>
        </Link>

        <div className="rounded-2xl bg-surface border border-white/10 p-5">
          <div className="flex items-center justify-between text-slateMuted">
            <span className="text-xs font-mono uppercase tracking-[0.1em]">Users &amp; Plus</span>
            <Users className="w-4 h-4 text-emeraldCheck" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="mt-3 text-3xl font-mono font-bold text-frost">
            {kpi?.total_users ?? 0}
          </div>
          <div className="mt-2 text-xs text-alpineTeal font-mono">
            {kpi?.active_plus_users ?? 0} Active Hiqeo Plus
          </div>
        </div>
      </section>
    </div>
  );
}

async function OverviewRecentEventsSection() {
  const session = await requireAdminPageSession();
  if (!session) return null;

  const res = await serverApiFetch<OverviewResponse>('/v1/admin/overview');
  const queryError = !res.ok ? (res.errorMessage ?? 'Gagal memuat kejadian terbaru.') : null;
  const reportRows = res.data?.recentReports ?? [];
  const sosRows = res.data?.recentSos ?? [];

  const actorIds = [
    ...reportRows.map((r) => r.reporter_id).filter(Boolean),
    ...sosRows.map((s) => s.user_id).filter(Boolean),
  ];
  const profilesMap = await loadProfilesMap(actorIds);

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
  const rawSentryDashboardUrl = process.env.NEXT_PUBLIC_SENTRY_DASHBOARD_URL?.trim() || null;
  let sentryDashboardUrl: string | null = null;
  if (rawSentryDashboardUrl) {
    try {
      const parsed = new URL(rawSentryDashboardUrl);
      if (parsed.protocol === 'https:') sentryDashboardUrl = parsed.toString();
    } catch {
      sentryDashboardUrl = null;
    }
  }
  const apiHealthUrl = deriveApiHealthUrl();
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
          JWT RBAC Server-Verified
        </div>
      </div>

      {/* Sentry & Backend Health Integration Panel */}
      <Suspense fallback={<AdminKpiGridSkeleton />}>
        <OverviewKpiSection />
      </Suspense>

      <section aria-label="Integrasi Sentry dan Status Server" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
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
                AWS EC2 Infrastructure
              </span>
              <Activity className="w-4 h-4 text-alpineTeal" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 className="mt-2 text-base font-bold text-frost">
              Fastify API, Redis &amp; PostgreSQL
            </h2>
            <p className="mt-1.5 text-xs text-slateMuted leading-relaxed">
              Worker FCM, pengirim WhatsApp SOS, dan kueri PostGIS 5 km berjalan di instance tunggal <span className="font-mono text-frost">t4g.medium</span>.
            </p>
          </div>
          {apiHealthUrl ? (
            <a
              href={apiHealthUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-obsidian border border-white/15 hover:border-alpineTeal/40 text-xs font-semibold text-frost inline-flex items-center justify-between transition-colors"
            >
              <span>Periksa Endpoint /health</span>
              <ExternalLink className="w-3.5 h-3.5 text-alpineTeal" aria-hidden="true" />
            </a>
          ) : (
            <div className="text-[11px] font-mono text-slateMuted rounded-xl bg-obsidian/60 border border-white/10 px-3 py-2.5">
              Endpoint API terdeteksi otomatis setelah env disetel.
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
              Notifikasi tindak lanjut moderasi dan verifikasi dikirim ke Discord/Telegram dari server admin.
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

      <section aria-label="Pintasan Modul Keamanan dan Database" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/admin/monitoring"
          prefetch={false}
          className="group rounded-2xl bg-surface border border-white/10 hover:border-alpineTeal/40 p-5 flex items-center justify-between gap-4 transition-colors"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-alpineTeal text-xs font-mono uppercase">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Incident Response</span>
            </div>
            <h2 className="text-base font-bold text-frost">Monitoring Log &amp; Aktivitas Tidak Wajar</h2>
            <p className="text-xs text-slateMuted">
              Pantau error backend/Flutter, deteksi brute-force/probe/GPS anomaly, blokir IP, dan revoke sesi.
            </p>
          </div>
          <ArrowUpRight className="w-5 h-5 text-slateMuted group-hover:text-alpineTeal shrink-0" aria-hidden="true" />
        </Link>

        <Link
          href="/admin/database"
          prefetch={false}
          className="group rounded-2xl bg-surface border border-white/10 hover:border-alpineTeal/40 p-5 flex items-center justify-between gap-4 transition-colors"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-alpineTeal text-xs font-mono uppercase">
              <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>PostgreSQL Safe CRUD</span>
            </div>
            <h2 className="text-base font-bold text-frost">Admin Database Explorer</h2>
            <p className="text-xs text-slateMuted">
              Eksplorasi dan ubah tabel allowlist secara terparameterisasi dengan audit trail append-only.
            </p>
          </div>
          <ArrowUpRight className="w-5 h-5 text-slateMuted group-hover:text-alpineTeal shrink-0" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
