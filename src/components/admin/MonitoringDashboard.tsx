'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Eye,
  KeyRound,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import {
  blockIpAction,
  fetchMonitoringStreamAction,
  handleSecurityEventAction,
  resolveAppErrorAction,
  revokeUserSessionsAction,
  unblockIpAction,
} from '@/app/admin/(dashboard)/actions';
import {
  ErrorLevelBadge,
  ErrorSourceBadge,
  SecuritySeverityBadge,
  SecurityStatusBadge,
} from '@/components/admin/AdminBadges';
import {
  formatAdminTimestamp,
  type AppErrorLogRow,
  type BlockedIpRow,
  type MonitoringSummaryResponse,
  type SecurityEventRow,
  type SecurityEventStatus,
} from '@/lib/admin/types';
import { cn } from '@/lib/utils';

type MonitorTab = 'events' | 'errors' | 'blocks';

const EVENT_TYPE_LABELS: Record<string, string> = {
  all: 'Semua Tipe Anomali',
  auth_bruteforce: 'Brute-Force / Credential Stuffing',
  rate_limit_spike: 'Lonjakan 429 Rate Limit',
  injection_probe: 'Probe SQLi / XSS / Traversal / SSRF',
  idor_enumeration: 'Enumerasi ID / IDOR',
  honeypot_hit: 'Akses Honeypot / Decoy',
  scraper_anomaly: 'Scraper / Scanner Otomatis',
  gps_speed_anomaly: 'Anomali Kecepatan GPS',
  leaderboard_manipulation: 'Manipulasi Leaderboard',
  token_reuse_detected: 'Replay / Reuse Refresh Token',
  ir_state_change: 'Perubahan Baseline IR',
};

const RANGE_OPTIONS = [
  { value: '1h', label: '1 Jam' },
  { value: '6h', label: '6 Jam' },
  { value: '24h', label: '24 Jam' },
  { value: '7d', label: '7 Hari' },
  { value: '30d', label: '30 Hari' },
] as const;

const BLOCK_DURATIONS = [
  { value: 15, label: '15 Menit' },
  { value: 60, label: '1 Jam' },
  { value: 360, label: '6 Jam' },
  { value: 1440, label: '24 Jam' },
  { value: 10080, label: '7 Hari' },
] as const;

function formatMitigationLatency(sec: number | null | undefined): string {
  if (sec === null || sec === undefined || !Number.isFinite(sec) || sec < 0) {
    return 'Belum ada data mitigasi';
  }
  if (sec < 60) return `${Math.round(sec)} detik`;
  if (sec < 3600) return `${Math.round(sec / 60)} menit`;
  return `${(sec / 3600).toFixed(1)} jam`;
}

function safeFormatJson(obj: Record<string, unknown> | null | undefined): string {
  if (!obj || Object.keys(obj).length === 0) return '{}';
  try {
    return JSON.stringify(obj, null, 2);
  } catch {
    return '{}';
  }
}

export function MonitoringDashboard({
  isAdmin,
  initialSummary,
  initialEvents,
  initialErrors,
  initialBlocks,
  initialError,
}: {
  isAdmin: boolean;
  initialSummary: MonitoringSummaryResponse | null;
  initialEvents: SecurityEventRow[];
  initialErrors: AppErrorLogRow[];
  initialBlocks: BlockedIpRow[];
  initialError: string | null;
}) {
  const [activeTab, setActiveTab] = useState<MonitorTab>('events');
  const [summary, setSummary] = useState<MonitoringSummaryResponse | null>(initialSummary);
  const [events, setEvents] = useState<SecurityEventRow[]>(initialEvents);
  const [errors, setErrors] = useState<AppErrorLogRow[]>(initialErrors);
  const [blocks, setBlocks] = useState<BlockedIpRow[]>(initialBlocks);
  const [totalCount, setTotalCount] = useState<number>(initialEvents.length);
  const [loadError, setLoadError] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Shared & per-tab filters
  const [range, setRange] = useState('24h');
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [eventTypeFilter, setEventTypeFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [resolvedFilter, setResolvedFilter] = useState('all');

  // Inspectors & containment modals
  const [selectedEvent, setSelectedEvent] = useState<SecurityEventRow | null>(null);
  const [selectedError, setSelectedError] = useState<AppErrorLogRow | null>(null);
  const [handleStatus, setHandleStatus] = useState<SecurityEventStatus>('mitigated');
  const [handleNotes, setHandleNotes] = useState('');

  const [blockModal, setBlockModal] = useState<{ ip: string; eventId?: string | null } | null>(null);
  const [blockDuration, setBlockDuration] = useState<number>(60);
  const [blockReason, setBlockReason] = useState('');

  const [revokeModal, setRevokeModal] = useState<{
    userId: string;
    label: string;
    eventId?: string | null;
  } | null>(null);
  const [revokeReason, setRevokeReason] = useState('');

  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [isMutating, startMutation] = useTransition();
  const focusReturnRef = useRef<HTMLButtonElement | null>(null);

  const fetchTabData = useCallback(
    async (tab: MonitorTab, includeSummary = true) => {
      setIsLoading(true);
      setLoadError(null);
      const res = await fetchMonitoringStreamAction({
        tab,
        range,
        severity: severityFilter,
        status: statusFilter,
        eventType: eventTypeFilter,
        source: sourceFilter,
        level: levelFilter,
        resolved: resolvedFilter,
        q: searchQuery,
        limit: 50,
        includeSummary,
      });
      setIsLoading(false);
      if (!res.ok) {
        setLoadError(res.message || 'Gagal memuat stream monitoring.');
        return;
      }
      if (res.summary) setSummary(res.summary);
      if (tab === 'events' && res.events) {
        setEvents(res.events);
        setTotalCount(res.totalCount ?? res.events.length);
      } else if (tab === 'errors' && res.errors) {
        setErrors(res.errors);
        setTotalCount(res.totalCount ?? res.errors.length);
      } else if (tab === 'blocks' && res.blocks) {
        setBlocks(res.blocks);
        setTotalCount(res.blocks.length);
      }
    },
    [
      range,
      severityFilter,
      statusFilter,
      eventTypeFilter,
      sourceFilter,
      levelFilter,
      resolvedFilter,
      searchQuery,
    ],
  );

  // Explicit opt-in live polling with pause control (R-39 compliant)
  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void fetchTabData(activeTab, true);
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, activeTab, fetchTabData]);

  // Escape closes drawers/modals
  useEffect(() => {
    if (!selectedEvent && !selectedError && !blockModal && !revokeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedEvent(null);
        setSelectedError(null);
        setBlockModal(null);
        setRevokeModal(null);
        focusReturnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEvent, selectedError, blockModal, revokeModal]);

  const switchTab = (next: MonitorTab) => {
    setActiveTab(next);
    void fetchTabData(next, false);
  };

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchTabData(activeTab, true);
  };

  const openEventInspector = (ev: SecurityEventRow, btn?: HTMLButtonElement | null) => {
    focusReturnRef.current = btn ?? null;
    setSelectedError(null);
    setSelectedEvent(ev);
    setHandleStatus(ev.status === 'open' ? 'mitigated' : ev.status);
    setHandleNotes(ev.handler_notes ?? '');
  };

  const openErrorInspector = (errRow: AppErrorLogRow, btn?: HTMLButtonElement | null) => {
    focusReturnRef.current = btn ?? null;
    setSelectedEvent(null);
    setSelectedError(errRow);
  };

  const submitHandleEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    startMutation(async () => {
      const res = await handleSecurityEventAction({
        eventId: selectedEvent.id,
        status: handleStatus,
        notes: handleNotes,
      });
      if (!res.ok) {
        setToast({ kind: 'err', text: res.message });
        return;
      }
      setToast({ kind: 'ok', text: res.message });
      setSelectedEvent(null);
      void fetchTabData('events', true);
    });
  };

  const submitBlockIp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockModal) return;
    startMutation(async () => {
      const res = await blockIpAction({
        ipAddress: blockModal.ip,
        durationMinutes: blockDuration,
        reason: blockReason,
        eventId: blockModal.eventId ?? null,
      });
      if (!res.ok) {
        setToast({ kind: 'err', text: res.message });
        return;
      }
      setToast({ kind: 'ok', text: res.message });
      setBlockModal(null);
      setBlockReason('');
      setSelectedEvent(null);
      void fetchTabData(activeTab, true);
    });
  };

  const submitUnblockIp = (blockId: string) => {
    startMutation(async () => {
      const res = await unblockIpAction(blockId);
      setToast({ kind: res.ok ? 'ok' : 'err', text: res.message });
      if (res.ok) void fetchTabData('blocks', true);
    });
  };

  const submitRevokeSessions = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeModal) return;
    startMutation(async () => {
      const res = await revokeUserSessionsAction({
        userId: revokeModal.userId,
        reason: revokeReason,
        eventId: revokeModal.eventId ?? null,
      });
      if (!res.ok) {
        setToast({ kind: 'err', text: res.message });
        return;
      }
      setToast({ kind: 'ok', text: res.message });
      setRevokeModal(null);
      setRevokeReason('');
      setSelectedEvent(null);
      void fetchTabData(activeTab, true);
    });
  };

  const toggleResolveError = (errRow: AppErrorLogRow) => {
    const nextResolved = !errRow.resolved_at;
    startMutation(async () => {
      const res = await resolveAppErrorAction({
        errorId: errRow.id,
        resolved: nextResolved,
      });
      setToast({ kind: res.ok ? 'ok' : 'err', text: res.message });
      if (res.ok) {
        setSelectedError(null);
        void fetchTabData('errors', true);
      }
    });
  };

  const hourlyTrend = useMemo(
    () => summary?.hourlyTrend ?? [],
    [summary?.hourlyTrend],
  );
  const maxHourlyTotal = useMemo(() => {
    let max = 1;
    for (const h of hourlyTrend) {
      max = Math.max(max, h.error_count + h.security_count);
    }
    return max;
  }, [hourlyTrend]);

  const criticalOpen = summary?.security24h.critical_open_24h ?? 0;
  const highOpen = summary?.security24h.high_open_24h ?? 0;

  return (
    <div className="space-y-6">
      {toast && (
        <div
          role={toast.kind === 'err' ? 'alert' : 'status'}
          className={cn(
            'rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-sm',
            toast.kind === 'ok'
              ? 'bg-emeraldCheck/10 border-emeraldCheck/35 text-frost'
              : 'bg-sosCrimson/10 border-sosCrimson/35 text-frost',
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.kind === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emeraldCheck shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0" aria-hidden="true" />
            )}
            <span className="break-words">{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-slateMuted hover:text-frost shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Band 1: Asymmetric 24h Threat & Error Signal Strip */}
      <section aria-label="Ringkasan Metrik Keamanan dan Error 24 Jam" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Primary focal decision card: Active Security Threats */}
        <div className="lg:col-span-5 rounded-2xl bg-surface border border-white/10 p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.08em] text-slateMuted">
                Insiden Keamanan Terbuka (24 Jam)
              </p>
              <div className="mt-2 flex items-baseline gap-3">
                <span
                  className={cn(
                    'text-4xl font-mono font-bold',
                    criticalOpen > 0 ? 'text-sosCrimson' : 'text-frost',
                  )}
                >
                  {criticalOpen}
                </span>
                <span className="text-xs font-mono uppercase text-sosCrimson">Critical</span>
                <span className="text-xl font-mono font-bold text-amber-300 ml-2">{highOpen}</span>
                <span className="text-xs font-mono uppercase text-amber-300">High</span>
              </div>
            </div>
            <ShieldAlert
              className={cn('w-6 h-6 shrink-0', criticalOpen > 0 ? 'text-sosCrimson' : 'text-alpineTeal')}
              aria-hidden="true"
            />
          </div>

          <dl className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-xs">
            <div>
              <dt className="text-slateMuted">Total 24 Jam</dt>
              <dd className="mt-0.5 font-mono font-bold text-frost">
                {summary?.security24h.total_24h ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-slateMuted">IP Diblokir</dt>
              <dd className="mt-0.5 font-mono font-bold text-alpineTeal">
                {summary?.activeIpBlocks ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-slateMuted">Rata-Rata Mitigasi</dt>
              <dd className="mt-0.5 font-mono text-frost">
                {formatMitigationLatency(summary?.security24h.avg_mitigation_sec)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Telemetry Panel: 24h Error Breakdown & Hourly Distribution */}
        <div className="lg:col-span-7 rounded-2xl bg-surface border border-white/10 p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.08em] text-slateMuted">
                Error Aplikasi 24 Jam (Backend / Flutter / Web)
              </p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="text-3xl font-mono font-bold text-frost">
                  {summary?.errors24h.total_24h ?? 0}
                </span>
                <span className="text-xs font-mono text-sosCrimson">
                  {summary?.errors24h.fatal_24h ?? 0} fatal
                </span>
                <span className="text-xs font-mono text-amber-300">
                  {summary?.errors24h.unresolved_24h ?? 0} belum selesai
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-obsidian border border-white/10 text-alpineTeal">
                Backend: {summary?.errors24h.backend_24h ?? 0}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-obsidian border border-white/10 text-sky-300">
                Flutter: {summary?.errors24h.flutter_24h ?? 0}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-obsidian border border-white/10 text-emeraldCheck">
                Web: {summary?.errors24h.web_24h ?? 0}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-[11px] text-slateMuted">
              <span className="font-semibold text-frost/90">
                Jumlah error dan insiden keamanan per jam (24 jam terakhir)
              </span>
              <span className="font-mono">
                <span className="text-sosCrimson">Merah: Security</span> ·{' '}
                <span className="text-alpineTeal">Teal: Error</span>
              </span>
            </div>
            {hourlyTrend.length > 0 ? (
              <div
                className="h-16 flex items-end gap-1 pt-2"
                role="img"
                aria-label="Grafik batang jumlah error dan insiden keamanan per jam selama 24 jam terakhir"
              >
                {hourlyTrend.map((b) => {
                  const errPct = Math.round((b.error_count / maxHourlyTotal) * 100);
                  const secPct = Math.round((b.security_count / maxHourlyTotal) * 100);
                  const hourLabel = b.bucket.slice(11, 16);
                  return (
                    <div
                      key={b.bucket}
                      title={`${hourLabel} UTC | Error: ${b.error_count}, Security: ${b.security_count}`}
                      className="flex-1 h-full flex flex-col justify-end gap-0.5 min-w-[4px]"
                    >
                      {b.security_count > 0 && (
                        <div
                          className="w-full rounded-t-sm bg-sosCrimson"
                          style={{ height: `${Math.max(10, secPct)}%` }}
                        />
                      )}
                      {b.error_count > 0 && (
                        <div
                          className="w-full rounded-t-sm bg-alpineTeal"
                          style={{ height: `${Math.max(10, errPct)}%` }}
                        />
                      )}
                      {b.error_count === 0 && b.security_count === 0 && (
                        <div className="w-full h-[2px] bg-white/15 rounded" />
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-12 flex items-center text-xs text-slateMuted">
                Belum ada sampel data tren 24 jam.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Band 2: Top Offending IPs & Accounts (Actionable 24h Watchlist) */}
      <section aria-label="Daftar IP dan Akun Berisiko 24 Jam" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-frost">Top Offending IP (24 Jam)</h2>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setBlockModal({ ip: '', eventId: null });
                  setBlockReason('');
                }}
                className="min-h-[44px] px-3 rounded-lg border border-sosCrimson/40 bg-sosCrimson/10 text-xs font-semibold text-sosCrimson hover:bg-sosCrimson/20 inline-flex items-center gap-1.5"
              >
                <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Blokir IP Manual</span>
              </button>
            )}
          </div>

          {(summary?.topOffendingIps.length ?? 0) === 0 ? (
            <div className="p-6 text-xs text-slateMuted">
              Belum ada IP dengan aktivitas mencurigakan dalam 24 jam terakhir.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {summary?.topOffendingIps.map((item) => (
                <div
                  key={item.ip_hash}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-bold text-frost flex items-center gap-2">
                      <span>{item.ip_address || `hash:${item.ip_hash.slice(0, 12)}`}</span>
                      {item.is_blocked && (
                        <span className="px-1.5 py-0.5 rounded bg-sosCrimson/20 border border-sosCrimson/40 text-[10px] text-sosCrimson">
                          Diblokir
                        </span>
                      )}
                    </div>
                    <div className="text-slateMuted font-mono text-[11px] mt-0.5">
                      {item.event_count} event · Skor maks {item.max_risk_score} ·{' '}
                      {item.critical_count} high/critical
                    </div>
                  </div>
                  {isAdmin && item.ip_address && !item.is_blocked && (
                    <button
                      type="button"
                      onClick={(e) => {
                        focusReturnRef.current = e.currentTarget;
                        setBlockModal({ ip: item.ip_address!, eventId: null });
                        setBlockReason(`Aktivitas mencurigakan (${item.event_count} event, skor ${item.max_risk_score})`);
                      }}
                      className="min-h-[44px] px-3 rounded-lg border border-sosCrimson/35 bg-sosCrimson/10 text-sosCrimson hover:bg-sosCrimson/20 font-semibold"
                    >
                      Blokir IP
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <h2 className="text-sm font-bold text-frost">Top Offending Akun (24 Jam)</h2>
            <span className="text-[11px] font-mono text-slateMuted">Skor Risiko Tertinggi</span>
          </div>

          {(summary?.topOffendingAccounts.length ?? 0) === 0 ? (
            <div className="p-6 text-xs text-slateMuted">
              Belum ada akun terautentikasi yang memicu anomali keamanan dalam 24 jam terakhir.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {summary?.topOffendingAccounts.map((acc) => {
                const label = acc.username ? `@${acc.username}` : acc.user_id.slice(0, 10);
                return (
                  <div
                    key={acc.user_id}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-frost truncate">
                        {acc.full_name ? `${acc.full_name} (${label})` : label}
                      </div>
                      <div className="text-slateMuted font-mono text-[11px] mt-0.5">
                        {acc.event_count} event · Skor maks {acc.max_risk_score}
                      </div>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={(e) => {
                          focusReturnRef.current = e.currentTarget;
                          setRevokeModal({ userId: acc.user_id, label, eventId: null });
                          setRevokeReason(`Tindak lanjut ${acc.event_count} insiden anomali (skor ${acc.max_risk_score})`);
                        }}
                        className="min-h-[44px] px-3 rounded-lg border border-amber-400/35 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 font-semibold inline-flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Revoke Sesi</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Band 3: Live Filterable Stream & Tabs */}
      <section aria-label="Stream Investigasi Keamanan dan Log Error" className="space-y-4">
        <div className="rounded-2xl bg-surface border border-white/10 p-4 space-y-4">
          {/* Tab bar + Live Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div role="tablist" aria-label="Kategori Log Monitoring" className="flex flex-wrap gap-2">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'events'}
                onClick={() => switchTab('events')}
                className={cn(
                  'min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors inline-flex items-center gap-2',
                  activeTab === 'events'
                    ? 'bg-alpineTeal/15 text-alpineTeal border-alpineTeal/40'
                    : 'bg-obsidian/60 text-slateMuted border-white/10 hover:text-frost',
                )}
              >
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                <span>Security Events</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'errors'}
                onClick={() => switchTab('errors')}
                className={cn(
                  'min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors inline-flex items-center gap-2',
                  activeTab === 'errors'
                    ? 'bg-alpineTeal/15 text-alpineTeal border-alpineTeal/40'
                    : 'bg-obsidian/60 text-slateMuted border-white/10 hover:text-frost',
                )}
              >
                <Terminal className="w-4 h-4" aria-hidden="true" />
                <span>App Error Logs</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'blocks'}
                onClick={() => switchTab('blocks')}
                className={cn(
                  'min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors inline-flex items-center gap-2',
                  activeTab === 'blocks'
                    ? 'bg-alpineTeal/15 text-alpineTeal border-alpineTeal/40'
                    : 'bg-obsidian/60 text-slateMuted border-white/10 hover:text-frost',
                )}
              >
                <Ban className="w-4 h-4" aria-hidden="true" />
                <span>IP Diblokir ({summary?.activeIpBlocks ?? 0})</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoRefresh((prev) => !prev)}
                aria-pressed={autoRefresh}
                className={cn(
                  'min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5',
                  autoRefresh
                    ? 'bg-emeraldCheck/15 border-emeraldCheck/35 text-emeraldCheck'
                    : 'bg-obsidian/70 border-white/15 text-slateMuted hover:text-frost',
                )}
              >
                {autoRefresh ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Jeda Auto-Refresh (15 dtk)</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Auto-Refresh</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void fetchTabData(activeTab, true)}
                disabled={isLoading}
                className="min-h-[44px] px-3.5 rounded-xl border border-white/15 bg-obsidian/70 hover:border-alpineTeal/40 text-xs font-semibold text-frost inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={cn('w-3.5 h-3.5', isLoading && 'animate-spin')} aria-hidden="true" />
                <span>Segarkan</span>
              </button>
            </div>
          </div>

          {/* Filter Form (Events & Errors) */}
          {activeTab !== 'blocks' && (
            <form
              onSubmit={handleApplyFilters}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-white/10 items-end"
            >
              <div className="space-y-1">
                <label htmlFor="mon-range-select" className="block text-[11px] font-mono text-slateMuted">
                  Rentang Waktu
                </label>
                <select
                  id="mon-range-select"
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                >
                  {RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} Terakhir
                    </option>
                  ))}
                </select>
              </div>

              {activeTab === 'events' ? (
                <>
                  <div className="space-y-1">
                    <label htmlFor="mon-sev-select" className="block text-[11px] font-mono text-slateMuted">
                      Keparahan
                    </label>
                    <select
                      id="mon-sev-select"
                      value={severityFilter}
                      onChange={(e) => setSeverityFilter(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                    >
                      <option value="all">Semua Level</option>
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mon-type-select" className="block text-[11px] font-mono text-slateMuted">
                      Jenis Anomali
                    </label>
                    <select
                      id="mon-type-select"
                      value={eventTypeFilter}
                      onChange={(e) => setEventTypeFilter(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                    >
                      {Object.entries(EVENT_TYPE_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mon-status-select" className="block text-[11px] font-mono text-slateMuted">
                      Status Penanganan
                    </label>
                    <select
                      id="mon-status-select"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                    >
                      <option value="all">Semua Status</option>
                      <option value="open">Terbuka</option>
                      <option value="acknowledged">Dipantau</option>
                      <option value="mitigated">Ditangani</option>
                      <option value="false_positive">False Positive</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <label htmlFor="mon-source-select" className="block text-[11px] font-mono text-slateMuted">
                      Sumber Log
                    </label>
                    <select
                      id="mon-source-select"
                      value={sourceFilter}
                      onChange={(e) => setSourceFilter(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                    >
                      <option value="all">Semua Sumber</option>
                      <option value="backend">Backend (Node.js)</option>
                      <option value="flutter">Aplikasi Flutter</option>
                      <option value="web">Website (Next.js)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mon-level-select" className="block text-[11px] font-mono text-slateMuted">
                      Level Error
                    </label>
                    <select
                      id="mon-level-select"
                      value={levelFilter}
                      onChange={(e) => setLevelFilter(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                    >
                      <option value="all">Semua Level</option>
                      <option value="fatal">Fatal</option>
                      <option value="error">Error</option>
                      <option value="warn">Warn</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mon-resolved-select" className="block text-[11px] font-mono text-slateMuted">
                      Penyelesaian
                    </label>
                    <select
                      id="mon-resolved-select"
                      value={resolvedFilter}
                      onChange={(e) => setResolvedFilter(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                    >
                      <option value="all">Semua</option>
                      <option value="open">Belum Selesai</option>
                      <option value="resolved">Selesai</option>
                    </select>
                  </div>
                </>
              )}

              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <label htmlFor="mon-search-input" className="sr-only">
                    Cari log monitoring
                  </label>
                  <Search
                    className="w-4 h-4 text-slateMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="mon-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari rute, IP, pesan..."
                    className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost placeholder:text-slateMuted/60"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="min-h-[44px] px-4 rounded-xl bg-alpineTeal/15 border border-alpineTeal/40 text-alpineTeal font-bold text-xs shrink-0"
                >
                  Filter
                </button>
              </div>
            </form>
          )}
        </div>

        {loadError && (
          <div
            role="alert"
            className="rounded-xl bg-sosCrimson/10 border border-sosCrimson/35 p-4 flex items-center justify-between gap-3 text-xs text-frost"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0" aria-hidden="true" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchTabData(activeTab, true)}
              className="min-h-[44px] px-3 rounded-lg border border-white/15 bg-obsidian text-frost font-semibold"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Stream Table Content */}
        <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
          {isLoading ? (
            <div className="p-10 text-center space-y-2" role="status" aria-live="polite">
              <RefreshCw className="w-5 h-5 text-alpineTeal animate-spin mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-frost">Memuat stream monitoring...</p>
            </div>
          ) : activeTab === 'events' ? (
            events.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <ShieldCheck className="w-7 h-7 text-emeraldCheck mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-frost">
                  Tidak ada insiden keamanan pada filter dan rentang waktu ini.
                </p>
                <p className="text-xs text-slateMuted">
                  Anomali brute-force, probe SQLi/XSS, honeypot, scraper, dan GPS/leaderboard akan muncul real-time di sini.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[920px]">
                  <thead>
                    <tr className="border-b border-white/10 bg-obsidian/50 text-[11px] font-mono uppercase tracking-[0.06em] text-slateMuted">
                      <th className="py-3 px-4">Waktu</th>
                      <th className="py-3 px-4">Keparahan &amp; Skor</th>
                      <th className="py-3 px-4">Anomali &amp; Ringkasan Bukti</th>
                      <th className="py-3 px-4">Endpoint &amp; Sumber</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Inspeksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-xs">
                    {events.map((ev) => (
                      <tr key={ev.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 px-4 font-mono text-slateMuted whitespace-nowrap">
                          {formatAdminTimestamp(ev.created_at)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <SecuritySeverityBadge severity={ev.severity} />
                            <span className="font-mono font-bold text-frost">{ev.risk_score}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-md">
                          <div className="font-semibold text-frost">
                            {EVENT_TYPE_LABELS[ev.event_type] ?? ev.event_type}
                          </div>
                          <div className="text-slateMuted mt-0.5 line-clamp-2">
                            {ev.evidence_summary}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                          <div className="text-alpineTeal max-w-[220px] truncate">
                            {ev.http_method ? `${ev.http_method} ` : ''}
                            {ev.target_endpoint}
                          </div>
                          <div className="text-slateMuted text-[11px] mt-0.5">
                            {ev.ip_address || `hash:${ev.ip_hash.slice(0, 10)}`}
                            {ev.user_username ? ` · @${ev.user_username}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <SecurityStatusBadge status={ev.status} />
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => openEventInspector(ev, e.currentTarget)}
                            className="min-h-[44px] px-3 rounded-lg border border-white/15 bg-obsidian/70 hover:border-alpineTeal/40 text-xs font-semibold text-frost inline-flex items-center gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5 text-alpineTeal" aria-hidden="true" />
                            <span>Detail &amp; Aksi</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : activeTab === 'errors' ? (
            errors.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emeraldCheck mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-frost">
                  Tidak ada log error aplikasi pada filter ini.
                </p>
                <p className="text-xs text-slateMuted">
                  Error 5xx backend, unhandled rejection, dan crash Flutter/Web tervalidasi akan masuk otomatis.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[880px]">
                  <thead>
                    <tr className="border-b border-white/10 bg-obsidian/50 text-[11px] font-mono uppercase tracking-[0.06em] text-slateMuted">
                      <th className="py-3 px-4">Waktu</th>
                      <th className="py-3 px-4">Sumber &amp; Level</th>
                      <th className="py-3 px-4">Pesan Error</th>
                      <th className="py-3 px-4">Rute / Versi</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Stack Trace</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-xs">
                    {errors.map((errRow) => (
                      <tr key={errRow.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 px-4 font-mono text-slateMuted whitespace-nowrap">
                          {formatAdminTimestamp(errRow.created_at)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <ErrorSourceBadge source={errRow.source} />
                            <ErrorLevelBadge level={errRow.level} />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-md">
                          <div className="font-mono text-frost line-clamp-2 break-words">
                            {errRow.error_code ? `[${errRow.error_code}] ` : ''}
                            {errRow.message}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                          <div className="text-frost/90 max-w-[200px] truncate">
                            {errRow.route || '-'}
                          </div>
                          <div className="text-slateMuted text-[11px]">
                            {errRow.http_status ? `HTTP ${errRow.http_status}` : errRow.platform || '-'}
                            {errRow.app_version ? ` · v${errRow.app_version}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded border text-[11px] font-mono uppercase',
                              errRow.resolved_at
                                ? 'bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35'
                                : 'bg-amber-400/15 text-amber-300 border-amber-400/35',
                            )}
                          >
                            {errRow.resolved_at ? 'Selesai' : 'Terbuka'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => openErrorInspector(errRow, e.currentTarget)}
                            className="min-h-[44px] px-3 rounded-lg border border-white/15 bg-obsidian/70 hover:border-alpineTeal/40 text-xs font-semibold text-frost inline-flex items-center gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5 text-alpineTeal" aria-hidden="true" />
                            <span>Inspeksi</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : blocks.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-sm font-semibold text-frost">
                Belum ada riwayat pemblokiran IP sementara.
              </p>
              <p className="text-xs text-slateMuted">
                IP yang diblokir dari panel insiden atau tombol Blokir IP Manual akan aktif seketika di middleware Fastify dan Redis.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-b border-white/10 bg-obsidian/50 text-[11px] font-mono uppercase tracking-[0.06em] text-slateMuted">
                    <th className="py-3 px-4">Alamat IP</th>
                    <th className="py-3 px-4">Alasan</th>
                    <th className="py-3 px-4">Berakhir Pada</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-xs">
                  {blocks.map((blk) => (
                    <tr key={blk.id} className="hover:bg-white/[0.03]">
                      <td className="py-3.5 px-4 font-mono font-bold text-frost whitespace-nowrap">
                        {blk.ip_address}
                      </td>
                      <td className="py-3.5 px-4 text-slateMuted max-w-md">{blk.reason}</td>
                      <td className="py-3.5 px-4 font-mono text-slateMuted whitespace-nowrap">
                        {formatAdminTimestamp(blk.expires_at)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded border text-[11px] font-mono uppercase',
                            blk.is_active
                              ? 'bg-sosCrimson/15 text-sosCrimson border-sosCrimson/35'
                              : 'bg-white/5 text-slateMuted border-white/15',
                          )}
                        >
                          {blk.is_active ? 'Aktif' : blk.revoked_at ? 'Dicabut' : 'Kedaluwarsa'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {isAdmin && blk.is_active ? (
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => submitUnblockIp(blk.id)}
                            className="min-h-[44px] px-3 rounded-lg border border-white/15 bg-obsidian text-xs font-semibold text-frost hover:border-alpineTeal/40 disabled:opacity-50"
                          >
                            Cabut Blokir
                          </button>
                        ) : (
                          <span className="text-slateMuted font-mono">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="text-xs font-mono text-slateMuted">
          Menampilkan {activeTab === 'events' ? events.length : activeTab === 'errors' ? errors.length : blocks.length}{' '}
          dari {totalCount} catatan · Semua stack trace dan metadata dirender sebagai plain text (anti-XSS).
        </div>
      </section>

      {/* Safe Text-Only Security Event Inspector & Quick IR Actions */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-inspector-title"
        >
          <div className="fixed inset-0 bg-black/75" onClick={() => setSelectedEvent(null)} />
          <div className="relative z-10 w-full max-w-xl bg-surface border-l border-white/10 h-full overflow-y-auto flex flex-col">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 sticky top-0 bg-surface z-10">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <SecuritySeverityBadge severity={selectedEvent.severity} />
                  <span className="font-mono text-xs text-frost">
                    Skor Risiko {selectedEvent.risk_score}/100
                  </span>
                </div>
                <h3 id="event-inspector-title" className="mt-1 text-base font-extrabold text-frost">
                  {EVENT_TYPE_LABELS[selectedEvent.event_type] ?? selectedEvent.event_type}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Tutup detail insiden"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slateMuted hover:text-frost"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-5 flex-1">
              <div className="rounded-xl bg-obsidian/80 border border-white/10 p-4 space-y-2 text-xs">
                <div className="font-mono uppercase text-[10px] text-alpineTeal">
                  Ringkasan Bukti (Plain-Text Safe)
                </div>
                <p className="text-sm text-frost leading-relaxed whitespace-pre-wrap break-words">
                  {selectedEvent.evidence_summary}
                </p>
              </div>

              <dl className="rounded-xl bg-obsidian/70 border border-white/10 divide-y divide-white/10 text-xs">
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <dt className="text-slateMuted font-mono">Endpoint Target</dt>
                  <dd className="font-mono text-alpineTeal text-right break-all">
                    {selectedEvent.http_method ? `${selectedEvent.http_method} ` : ''}
                    {selectedEvent.target_endpoint}
                  </dd>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <dt className="text-slateMuted font-mono">IP / Hash</dt>
                  <dd className="font-mono text-frost text-right break-all">
                    {selectedEvent.ip_address || '-'} ({selectedEvent.ip_hash.slice(0, 12)})
                  </dd>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <dt className="text-slateMuted font-mono">Akun User</dt>
                  <dd className="font-mono text-frost text-right break-all">
                    {selectedEvent.user_id
                      ? `${selectedEvent.user_username ? `@${selectedEvent.user_username} · ` : ''}${selectedEvent.user_id}`
                      : 'Anonim / Pra-login'}
                  </dd>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <dt className="text-slateMuted font-mono">User-Agent</dt>
                  <dd className="font-mono text-slateMuted text-right break-all">
                    {selectedEvent.user_agent || '-'}
                  </dd>
                </div>
              </dl>

              <div className="space-y-1.5">
                <div className="text-xs font-mono uppercase text-slateMuted">
                  Evidence Metadata (Scrubbed Text-Only)
                </div>
                <pre className="rounded-xl bg-obsidian border border-white/10 p-3.5 font-mono text-xs text-frost/90 whitespace-pre-wrap break-words max-h-56 overflow-y-auto">
                  {safeFormatJson(selectedEvent.evidence_metadata)}
                </pre>
              </div>

              {/* Quick Admin IR Actions */}
              {isAdmin && (selectedEvent.ip_address || selectedEvent.user_id) && (
                <div className="space-y-2 pt-3 border-t border-white/10">
                  <div className="text-xs font-mono uppercase text-sosCrimson">
                    Aksi Cepat Isolasi (Admin Only)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedEvent.ip_address && (
                      <button
                        type="button"
                        onClick={() => {
                          setBlockModal({ ip: selectedEvent.ip_address!, eventId: selectedEvent.id });
                          setBlockReason(`Mitigasi insiden ${selectedEvent.event_type}`);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl border border-sosCrimson/40 bg-sosCrimson/15 text-sosCrimson hover:bg-sosCrimson/25 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Ban className="w-4 h-4" aria-hidden="true" />
                        <span>Blokir IP Sementara</span>
                      </button>
                    )}
                    {selectedEvent.user_id && (
                      <button
                        type="button"
                        onClick={() => {
                          setRevokeModal({
                            userId: selectedEvent.user_id!,
                            label: selectedEvent.user_username
                              ? `@${selectedEvent.user_username}`
                              : selectedEvent.user_id!.slice(0, 10),
                            eventId: selectedEvent.id,
                          });
                          setRevokeReason(`Mitigasi insiden ${selectedEvent.event_type}`);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl border border-amber-400/40 bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <KeyRound className="w-4 h-4" aria-hidden="true" />
                        <span>Revoke Semua Sesi User</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Mark Incident Handled Form */}
              <form onSubmit={submitHandleEvent} className="space-y-3 pt-3 border-t border-white/10">
                <div className="text-xs font-mono uppercase text-alpineTeal">
                  Tandai Insiden Ditangani
                </div>
                <div className="space-y-1">
                  <label htmlFor="handle-status-select" className="block text-xs font-semibold text-frost">
                    Status Penanganan
                  </label>
                  <select
                    id="handle-status-select"
                    value={handleStatus}
                    onChange={(e) => setHandleStatus(e.target.value as SecurityEventStatus)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost"
                  >
                    <option value="mitigated">Ditangani (Mitigated)</option>
                    <option value="acknowledged">Sedang Dipantau (Acknowledged)</option>
                    <option value="false_positive">False Positive</option>
                    <option value="open">Buka Kembali (Open)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="handle-notes-input" className="block text-xs font-semibold text-frost">
                    Catatan Penanganan (dicatat ke audit)
                  </label>
                  <textarea
                    id="handle-notes-input"
                    rows={3}
                    maxLength={2000}
                    value={handleNotes}
                    onChange={(e) => setHandleNotes(e.target.value)}
                    placeholder="Catat hasil verifikasi atau langkah mitigasi yang dilakukan..."
                    className="w-full p-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isMutating}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-alpineTeal text-ctaInk font-bold text-sm disabled:opacity-50"
                >
                  {isMutating ? 'Menyimpan...' : 'Simpan Status Insiden'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Safe Text-Only App Error Log Inspector */}
      {selectedError && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="error-inspector-title"
        >
          <div className="fixed inset-0 bg-black/75" onClick={() => setSelectedError(null)} />
          <div className="relative z-10 w-full max-w-xl bg-surface border-l border-white/10 h-full overflow-y-auto flex flex-col">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 sticky top-0 bg-surface z-10">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <ErrorSourceBadge source={selectedError.source} />
                  <ErrorLevelBadge level={selectedError.level} />
                </div>
                <h3 id="error-inspector-title" className="mt-1 text-base font-extrabold text-frost truncate">
                  {selectedError.error_code || 'Application Error'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedError(null)}
                aria-label="Tutup detail error"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slateMuted hover:text-frost"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4 flex-1">
              <div className="rounded-xl bg-obsidian border border-white/10 p-4 space-y-1.5">
                <div className="text-[10px] font-mono uppercase text-alpineTeal">Pesan (Escaped Text)</div>
                <pre className="font-mono text-xs text-frost whitespace-pre-wrap break-words">
                  {selectedError.message}
                </pre>
              </div>

              <dl className="rounded-xl bg-obsidian/70 border border-white/10 divide-y divide-white/10 text-xs">
                <div className="px-3.5 py-2 flex justify-between gap-2">
                  <dt className="text-slateMuted font-mono">Rute / Layar</dt>
                  <dd className="font-mono text-frost text-right break-all">{selectedError.route || '-'}</dd>
                </div>
                <div className="px-3.5 py-2 flex justify-between gap-2">
                  <dt className="text-slateMuted font-mono">Platform / Versi</dt>
                  <dd className="font-mono text-frost">
                    {selectedError.platform || '-'} {selectedError.app_version ? `v${selectedError.app_version}` : ''}
                  </dd>
                </div>
                <div className="px-3.5 py-2 flex justify-between gap-2">
                  <dt className="text-slateMuted font-mono">Fingerprint</dt>
                  <dd className="font-mono text-slateMuted">{selectedError.fingerprint.slice(0, 20)}...</dd>
                </div>
                <div className="px-3.5 py-2 flex justify-between gap-2">
                  <dt className="text-slateMuted font-mono">Request ID</dt>
                  <dd className="font-mono text-slateMuted">{selectedError.request_id || '-'}</dd>
                </div>
              </dl>

              <div className="space-y-1.5">
                <div className="text-xs font-mono uppercase text-slateMuted">
                  Stack Trace (Scrubbed Text-Only)
                </div>
                <pre className="rounded-xl bg-obsidian border border-white/10 p-3.5 font-mono text-[11px] text-frost/90 whitespace-pre-wrap break-words max-h-72 overflow-y-auto">
                  {selectedError.stack_trace || '(Tidak ada stack trace terlampir)'}
                </pre>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-mono uppercase text-slateMuted">Metadata</div>
                <pre className="rounded-xl bg-obsidian border border-white/10 p-3.5 font-mono text-xs text-slateMuted whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                  {safeFormatJson(selectedError.metadata)}
                </pre>
              </div>

              <button
                type="button"
                disabled={isMutating}
                onClick={() => toggleResolveError(selectedError)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-alpineTeal text-ctaInk font-bold text-sm disabled:opacity-50"
              >
                {selectedError.resolved_at ? 'Buka Kembali Error Ini' : 'Tandai Error Selesai'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Block IP Modal */}
      {blockModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="block-ip-title"
        >
          <div className="fixed inset-0 bg-black/75" onClick={() => setBlockModal(null)} />
          <form
            onSubmit={submitBlockIp}
            className="relative z-10 w-full max-w-md rounded-2xl bg-surface border border-sosCrimson/40 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 id="block-ip-title" className="text-base font-extrabold text-frost">
                Blokir IP Sementara
              </h3>
              <button
                type="button"
                onClick={() => setBlockModal(null)}
                aria-label="Tutup modal blokir IP"
                className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-slateMuted hover:text-frost"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-1">
              <label htmlFor="block-ip-input" className="block text-xs font-semibold text-frost">
                Alamat IPv4 / IPv6
              </label>
              <input
                id="block-ip-input"
                type="text"
                required
                value={blockModal.ip}
                onChange={(e) => setBlockModal((prev) => (prev ? { ...prev, ip: e.target.value } : null))}
                placeholder="Contoh: 203.0.113.42"
                className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm font-mono text-frost"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="block-duration-select" className="block text-xs font-semibold text-frost">
                Durasi Pemblokiran
              </label>
              <select
                id="block-duration-select"
                value={blockDuration}
                onChange={(e) => setBlockDuration(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost"
              >
                {BLOCK_DURATIONS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="block-reason-input" className="block text-xs font-semibold text-frost">
                Alasan Pemblokiran (wajib, min. 3 karakter)
              </label>
              <input
                id="block-reason-input"
                type="text"
                required
                minLength={3}
                maxLength={500}
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBlockModal(null)}
                className="min-h-[44px] px-4 rounded-xl border border-white/15 text-xs font-semibold text-slateMuted hover:text-frost"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isMutating || !blockModal.ip.trim() || blockReason.trim().length < 3}
                className="min-h-[44px] px-4 rounded-xl bg-sosCrimson text-ctaInk font-bold text-xs disabled:opacity-40"
              >
                {isMutating ? 'Memblokir...' : 'Aktifkan Blokir IP'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Revoke All User Sessions Modal */}
      {revokeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="revoke-sessions-title"
        >
          <div className="fixed inset-0 bg-black/75" onClick={() => setRevokeModal(null)} />
          <form
            onSubmit={submitRevokeSessions}
            className="relative z-10 w-full max-w-md rounded-2xl bg-surface border border-amber-400/40 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 id="revoke-sessions-title" className="text-base font-extrabold text-frost">
                Revoke Semua Sesi Pengguna
              </h3>
              <button
                type="button"
                onClick={() => setRevokeModal(null)}
                aria-label="Tutup modal revoke sesi"
                className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-slateMuted hover:text-frost"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-slateMuted leading-relaxed">
              Seluruh refresh token dan access JWT aktif milik{' '}
              <span className="font-mono font-bold text-frost">{revokeModal.label}</span> akan
              langsung dibatalkan. Pengguna wajib login ulang di seluruh perangkat.
            </p>

            <div className="space-y-1">
              <label htmlFor="revoke-reason-input" className="block text-xs font-semibold text-frost">
                Alasan Pencabutan Sesi (wajib, min. 3 karakter)
              </label>
              <input
                id="revoke-reason-input"
                type="text"
                required
                minLength={3}
                maxLength={500}
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-xs text-frost"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRevokeModal(null)}
                className="min-h-[44px] px-4 rounded-xl border border-white/15 text-xs font-semibold text-slateMuted hover:text-frost"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isMutating || revokeReason.trim().length < 3}
                className="min-h-[44px] px-4 rounded-xl bg-amber-300 text-ctaInk font-bold text-xs disabled:opacity-40"
              >
                {isMutating ? 'Mencabut...' : 'Revoke Semua Sesi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
