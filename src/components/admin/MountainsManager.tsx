'use client';

import React, { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Mountain,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { updateMountainGuideAction } from '@/app/admin/(dashboard)/actions';
import { GuideCompletionBadge, TrailStatusBadge } from '@/components/admin/AdminBadges';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  formatAdminTimestamp,
  formatDurationMinutes,
  isGuideNeedsCompletion,
  type BookingType,
  type DifficultyLevel,
  type GuidePolicy,
  type MountainTrailGuideRow,
  type TrailStatus,
} from '@/lib/admin/types';
import { cn } from '@/lib/utils';

type GuideFilter = 'all' | 'needs_completion' | 'verified' | 'closed';

const QUICK_REQUIREMENTS = [
  'KTP',
  'Surat Sehat',
  'Booking Online',
  'Wajib Rombongan',
  'Wajib Guide',
  'Bawa Trashbag',
] as const;

interface GuideFormState {
  trailStatus: TrailStatus;
  trailStatusNote: string;
  difficultyLevel: DifficultyLevel | '';
  beginnerFriendly: boolean;
  guidePolicy: GuidePolicy | '';
  htmEstimate: string;
  htmNote: string;
  bookingType: BookingType | '';
  bookingLabel: string;
  bookingUrl: string;
  requirements: string[];
  waterSourceInfo: string;
  facilitiesInfo: string;
  safetyNotes: string;
  markVerified: boolean;
}

function toFormState(guide: MountainTrailGuideRow): GuideFormState {
  return {
    trailStatus: guide.trail_status,
    trailStatusNote: guide.trail_status_note ?? '',
    difficultyLevel: guide.difficulty_level ?? '',
    beginnerFriendly: Boolean(guide.beginner_friendly),
    guidePolicy: guide.guide_policy ?? '',
    htmEstimate: guide.htm_estimate ?? '',
    htmNote: guide.htm_note ?? '',
    bookingType: guide.booking_type ?? '',
    bookingLabel: guide.booking_label ?? '',
    bookingUrl: guide.booking_url ?? '',
    requirements: [...guide.requirements],
    waterSourceInfo: guide.water_source_info ?? '',
    facilitiesInfo: guide.facilities_info ?? '',
    safetyNotes: guide.safety_notes ?? '',
    markVerified: guide.verified_at !== null,
  };
}

const intFmt = new Intl.NumberFormat('id-ID');
const decFmt = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function isValidOptionalHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (!/^https:\/\//i.test(trimmed)) return false;
  try {
    return new URL(trimmed).protocol === 'https:';
  } catch {
    return false;
  }
}

export interface MountainCountsSummary {
  total: number;
  verified: number;
  needsCompletion: number;
  closed: number;
}

function computeCountsFromGuides(list: MountainTrailGuideRow[]): MountainCountsSummary {
  return {
    total: list.length,
    verified: list.filter((g) => g.verified_at !== null).length,
    needsCompletion: list.filter((g) => isGuideNeedsCompletion(g)).length,
    closed: list.filter((g) => g.trail_status === 'closed').length,
  };
}

function formatRouteLabel(routeName: string): string {
  const clean = routeName.trim();
  if (!clean) return '-';
  return /^via\s/i.test(clean) ? clean : `Via ${clean}`;
}

export function MountainsManager({
  initialGuides,
  initialCounts,
  loadError,
}: {
  initialGuides: MountainTrailGuideRow[];
  initialCounts?: MountainCountsSummary;
  loadError: string | null;
}) {
  const router = useRouter();
  const [guides, setGuides] = useState<MountainTrailGuideRow[]>(initialGuides);
  const [counts, setCounts] = useState<MountainCountsSummary>(
    () => initialCounts ?? computeCountsFromGuides(initialGuides)
  );
  const [filter, setFilter] = useState<GuideFilter>('all');
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 150);
  const [selectedTrailId, setSelectedTrailId] = useState<string | null>(null);
  const [form, setForm] = useState<GuideFormState | null>(null);
  const [customReq, setCustomReq] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const drawerScrollRef = useRef<HTMLDivElement | null>(null);
  const hasMutationsRef = useRef(false);

  useEffect(() => {
    setGuides(initialGuides);
    setCounts(initialCounts ?? computeCountsFromGuides(initialGuides));
  }, [initialGuides, initialCounts]);

  const selected = useMemo(
    () => guides.find((g) => g.trail_id === selectedTrailId) ?? null,
    [guides, selectedTrailId]
  );

  function closeDrawer() {
    setSelectedTrailId(null);
    if (hasMutationsRef.current) {
      hasMutationsRef.current = false;
      router.refresh();
    }
  }

  useEffect(() => {
    if (!selectedTrailId) {
      setForm(null);
      setCustomReq('');
      setFeedback(null);
      return;
    }
    const target = guides.find((g) => g.trail_id === selectedTrailId);
    if (target) {
      setForm(toFormState(target));
      setCustomReq('');
      setFeedback(null);
      drawerScrollRef.current?.scrollTo({ top: 0 });
    }
    // Only re-initialize draft fields when switching the opened trail_id, not on background refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTrailId]);

  useEffect(() => {
    if (!selectedTrailId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTrailId]);

  const stats = useMemo(() => {
    const completeStrict = Math.max(0, counts.total - counts.needsCompletion);
    const verifiedPct = counts.total > 0 ? Math.round((counts.verified / counts.total) * 100) : 0;
    return { ...counts, completeStrict, verifiedPct };
  }, [counts]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return guides.filter((row) => {
      if (filter === 'needs_completion' && !isGuideNeedsCompletion(row)) return false;
      if (filter === 'verified' && isGuideNeedsCompletion(row)) return false;
      if (filter === 'closed' && row.trail_status !== 'closed') return false;
      if (!q) return true;
      return (
        row.mountain_name.toLowerCase().includes(q) ||
        row.route_name.toLowerCase().includes(q) ||
        row.trail_id.toLowerCase().includes(q)
      );
    });
  }, [guides, filter, debouncedQuery]);

  const currentFilteredIndex = useMemo(() => {
    if (!selectedTrailId) return -1;
    return filtered.findIndex((g) => g.trail_id === selectedTrailId);
  }, [filtered, selectedTrailId]);

  const nextTrailIdInFiltered =
    currentFilteredIndex >= 0 && currentFilteredIndex + 1 < filtered.length
      ? filtered[currentFilteredIndex + 1].trail_id
      : null;

  const filterOptions: Array<{ value: GuideFilter; label: string; count: number }> = [
    { value: 'all', label: 'Semua', count: stats.total },
    { value: 'needs_completion', label: 'Perlu Dilengkapi', count: stats.needsCompletion },
    { value: 'verified', label: 'Terverifikasi', count: stats.completeStrict },
    { value: 'closed', label: 'Tutup Sementara', count: stats.closed },
  ];

  function toggleRequirement(label: string) {
    if (!form) return;
    const trimmed = label.trim();
    if (!trimmed) return;
    const exists = form.requirements.some((r) => r.toLowerCase() === trimmed.toLowerCase());
    setForm({
      ...form,
      requirements: exists
        ? form.requirements.filter((r) => r.toLowerCase() !== trimmed.toLowerCase())
        : [...form.requirements, trimmed],
    });
  }

  function handleAddCustomRequirement() {
    if (!form) return;
    const clean = customReq.trim().slice(0, 80);
    if (!clean) return;
    const exists = form.requirements.some((r) => r.toLowerCase() === clean.toLowerCase());
    if (!exists) {
      setForm({ ...form, requirements: [...form.requirements, clean] });
    }
    setCustomReq('');
  }

  function saveGuide(mode: 'draft' | 'verify' | 'save_and_next') {
    if (!selected || !form) return;

    if (!isValidOptionalHttpsUrl(form.bookingUrl)) {
      setFeedback({
        ok: false,
        text: 'URL booking tidak valid. Pastikan diawali https:// atau kosongkan jika belum ada.',
      });
      return;
    }

    // Resolve next trail BEFORE optimistic update so active filters never skip items.
    const previousGuide = selected;
    const targetNextTrailId = mode === 'save_and_next' ? nextTrailIdInFiltered : null;
    const verifyAction: 'draft' | 'verify' | 'unverify' =
      mode === 'verify'
        ? 'verify'
        : form.markVerified
          ? 'verify'
          : selected.verified_at !== null
            ? 'unverify'
            : 'draft';

    setFeedback(null);
    startTransition(async () => {
      const res = await updateMountainGuideAction({
        trailId: previousGuide.trail_id,
        trailStatus: form.trailStatus,
        trailStatusNote: form.trailStatusNote,
        difficultyLevel: form.difficultyLevel,
        beginnerFriendly: form.beginnerFriendly,
        guidePolicy: form.guidePolicy,
        htmEstimate: form.htmEstimate,
        htmNote: form.htmNote,
        bookingType: form.bookingType,
        bookingLabel: form.bookingLabel,
        bookingUrl: form.bookingUrl,
        requirements: form.requirements,
        waterSourceInfo: form.waterSourceInfo,
        facilitiesInfo: form.facilitiesInfo,
        safetyNotes: form.safetyNotes,
        verifyAction,
      });

      if (!res.ok) {
        setFeedback({ ok: false, text: res.message });
        return;
      }

      if (res.guide) {
        const updatedGuide = res.guide;
        const wasVerified = previousGuide.verified_at !== null;
        const nowVerified = updatedGuide.verified_at !== null;
        const wasNeedsCompletion = isGuideNeedsCompletion(previousGuide);
        const nowNeedsCompletion = isGuideNeedsCompletion(updatedGuide);
        const wasClosed = previousGuide.trail_status === 'closed';
        const nowClosed = updatedGuide.trail_status === 'closed';

        setGuides((prev) =>
          prev.map((row) => (row.trail_id === updatedGuide.trail_id ? updatedGuide : row))
        );
        setCounts((prev) => ({
          ...prev,
          verified: Math.max(0, prev.verified + (nowVerified ? 1 : 0) - (wasVerified ? 1 : 0)),
          needsCompletion: Math.max(
            0,
            prev.needsCompletion +
              (nowNeedsCompletion ? 1 : 0) -
              (wasNeedsCompletion ? 1 : 0)
          ),
          closed: Math.max(0, prev.closed + (nowClosed ? 1 : 0) - (wasClosed ? 1 : 0)),
        }));
        hasMutationsRef.current = true;
        if (verifyAction === 'verify') {
          setForm((prev) => (prev ? { ...prev, markVerified: true } : prev));
        } else if (verifyAction === 'unverify') {
          setForm((prev) => (prev ? { ...prev, markVerified: false } : prev));
        }
      }

      if (targetNextTrailId) {
        setSelectedTrailId(targetNextTrailId);
      } else {
        setFeedback({ ok: true, text: res.message });
      }
    });
  }

  return (
    <div className="space-y-6">
      {loadError && (
        <div
          role="alert"
          className="rounded-xl bg-sosCrimson/10 border border-sosCrimson/35 p-4 flex items-center gap-3 text-xs text-frost"
        >
          <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0" aria-hidden="true" />
          <span>Gagal memuat tabel mountain_trail_guides: {loadError}</span>
        </div>
      )}

      {/* Summary & Curation Progress Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-surface border border-white/10 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-[0.1em] text-slateMuted">
              Total Jalur
            </span>
            <Mountain className="w-4 h-4 text-alpineTeal" aria-hidden="true" />
          </div>
          <div className="mt-2.5 text-3xl font-mono font-bold text-frost">
            {stats.total}
          </div>
          <p className="mt-1 text-xs text-slateMuted">Hasil auto-sync folder GPX Flutter</p>
        </div>

        <div className="rounded-2xl bg-surface border border-white/10 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-[0.1em] text-slateMuted">
              Sudah Diverifikasi
            </span>
            <span className="text-xs font-mono text-emeraldCheck">{stats.verifiedPct}%</span>
          </div>
          <div className="mt-2.5 text-3xl font-mono font-bold text-emeraldCheck">
            {stats.verified}
          </div>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-obsidian overflow-hidden">
            <div
              className="h-full bg-emeraldCheck transition-[width] duration-300"
              style={{ width: `${stats.verifiedPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-surface border border-white/10 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-[0.1em] text-slateMuted">
              Perlu Dilengkapi
            </span>
            <AlertCircle className="w-4 h-4 text-amber-300" aria-hidden="true" />
          </div>
          <div className="mt-2.5 text-3xl font-mono font-bold text-amber-300">
            {stats.needsCompletion}
          </div>
          <p className="mt-1 text-xs text-slateMuted">
            Belum diverifikasi atau HTM belum terisi
          </p>
        </div>
      </div>

      {/* Filter & Quick Search Bar */}
      <div className="rounded-2xl bg-surface border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {filterOptions.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={cn(
                'min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center gap-2',
                filter === item.value
                  ? 'bg-alpineTeal/15 text-alpineTeal border-alpineTeal/35'
                  : 'bg-obsidian/60 text-slateMuted border-white/10 hover:text-frost'
              )}
            >
              <span>{item.label}</span>
              <span className="font-mono text-[11px] opacity-80">{item.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
          <div className="text-xs font-mono text-slateMuted whitespace-nowrap">
            {filtered.length} / {stats.total} jalur
            {stats.total > guides.length ? ` (memuat ${guides.length})` : ''}
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-slateMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari gunung, jalur, atau trail_id..."
              aria-label="Cari info gunung"
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
            />
          </div>
        </div>
      </div>

      {/* Trails Table */}
      <div className="rounded-2xl bg-surface border border-white/10 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slateMuted">
            Tidak ada jalur gunung yang cocok dengan pencarian atau filter saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[840px]">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase tracking-[0.1em] text-slateMuted bg-obsidian/40">
                  <th className="py-3.5 px-4">Gunung &amp; Jalur</th>
                  <th className="py-3.5 px-4">Ringkasan GPX</th>
                  <th className="py-3.5 px-4">Status Jalur</th>
                  <th className="py-3.5 px-4">Kelengkapan</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {filtered.map((row) => {
                  const activeRow = selectedTrailId === row.trail_id;
                  return (
                    <tr
                      key={row.trail_id}
                      className={cn(
                        'transition-colors hover:bg-white/[0.04]',
                        activeRow && 'bg-alpineTeal/[0.07]'
                      )}
                    >
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-bold text-frost truncate">{row.mountain_name}</div>
                        <div className="text-xs text-slateMuted truncate">{formatRouteLabel(row.route_name)}</div>
                        <div className="mt-1 font-mono text-[11px] text-slateMuted/80 truncate">
                          {row.trail_id}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs text-frost whitespace-nowrap">
                        <div>
                          {row.distance_km !== null ? `${decFmt.format(row.distance_km)} km` : '-'}
                          {' · '}
                          {row.max_elevation_m !== null
                            ? `${intFmt.format(row.max_elevation_m)} mdpl`
                            : '-'}
                        </div>
                        <div className="mt-1 text-[11px] text-slateMuted">
                          Gain{' '}
                          {row.elevation_gain_m !== null
                            ? `+${intFmt.format(row.elevation_gain_m)} m`
                            : '-'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-[200px]">
                        <TrailStatusBadge status={row.trail_status} />
                        {row.trail_status_note && (
                          <div className="mt-1 text-[11px] text-slateMuted truncate">
                            {row.trail_status_note}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 max-w-[220px]">
                        <GuideCompletionBadge
                          verifiedAt={row.verified_at}
                          htmEstimate={row.htm_estimate}
                        />
                        <div className="mt-1 text-xs font-mono text-slateMuted truncate">
                          {row.htm_estimate?.trim() ? row.htm_estimate : 'HTM belum diisi'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedTrailId(row.trail_id)}
                          className="min-h-[44px] px-4 rounded-xl bg-obsidian/70 border border-white/15 hover:border-alpineTeal/50 hover:text-alpineTeal text-xs font-semibold text-frost inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ergonomic Slide-Over Drawer Editor */}
      {selected && form && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mountain-drawer-title"
        >
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => closeDrawer()}
          />

          <div className="relative z-10 w-full max-w-2xl bg-surface border-l border-white/10 h-full flex flex-col">
            {/* Sticky Header */}
            <div className="px-6 py-4 border-b border-white/10 flex items-start justify-between gap-4 shrink-0 bg-surface">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <TrailStatusBadge status={selected.trail_status} />
                  <GuideCompletionBadge
                    verifiedAt={selected.verified_at}
                    htmEstimate={selected.htm_estimate}
                  />
                  {currentFilteredIndex >= 0 && (
                    <span className="text-[11px] font-mono text-slateMuted">
                      Jalur {currentFilteredIndex + 1} / {filtered.length}
                    </span>
                  )}
                </div>
                <h2
                  id="mountain-drawer-title"
                  className="mt-2 text-lg sm:text-xl font-extrabold text-frost truncate"
                >
                  {selected.mountain_name} · {formatRouteLabel(selected.route_name)}
                </h2>
                <p className="mt-0.5 text-xs font-mono text-slateMuted truncate">
                  {selected.trail_id}
                </p>
              </div>

              <button
                type="button"
                onClick={() => closeDrawer()}
                aria-label="Tutup editor info gunung"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-slateMuted hover:text-frost hover:bg-white/5 shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div ref={drawerScrollRef} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Top Section: Read-only GPX Metrics & Waypoints */}
              <div className="rounded-2xl bg-obsidian/75 border border-white/10 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-alpineTeal">
                    Referensi Otomatis GPX (Read-Only)
                  </span>
                  <span className="text-[11px] font-mono text-slateMuted">
                    {selected.gpx_filename}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl bg-surface/80 border border-white/10 p-2.5">
                    <div className="font-mono text-[10px] uppercase text-slateMuted">Jarak</div>
                    <div className="mt-0.5 font-mono font-bold text-frost">
                      {selected.distance_km !== null
                        ? `${decFmt.format(selected.distance_km)} km`
                        : '-'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-surface/80 border border-white/10 p-2.5">
                    <div className="font-mono text-[10px] uppercase text-slateMuted">Puncak</div>
                    <div className="mt-0.5 font-mono font-bold text-frost">
                      {selected.max_elevation_m !== null
                        ? `${intFmt.format(selected.max_elevation_m)} mdpl`
                        : '-'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-surface/80 border border-white/10 p-2.5">
                    <div className="font-mono text-[10px] uppercase text-slateMuted">Tanjakan</div>
                    <div className="mt-0.5 font-mono font-bold text-frost">
                      {selected.elevation_gain_m !== null
                        ? `+${intFmt.format(selected.elevation_gain_m)} m`
                        : '-'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-surface/80 border border-white/10 p-2.5">
                    <div className="font-mono text-[10px] uppercase text-slateMuted">
                      Naik / Turun
                    </div>
                    <div className="mt-0.5 font-mono font-bold text-frost">
                      {formatDurationMinutes(selected.estimated_ascent_minutes)} /{' '}
                      {formatDurationMinutes(selected.estimated_descent_minutes)}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5">
                    Daftar Pos Hasil Sync GPX ({selected.waypoint_names.length})
                  </div>
                  {selected.waypoint_names.length === 0 ? (
                    <p className="text-xs text-slateMuted">
                      Belum ada nama pos dari berkas GPX.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selected.waypoint_names.map((wp, idx) => (
                        <span
                          key={`${wp}-${idx}`}
                          className="px-2 py-0.5 rounded-md bg-surface border border-white/10 font-mono text-[11px] text-frost/90"
                        >
                          {wp}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slateMuted">
                  <span>Sync GPX: {formatAdminTimestamp(selected.gpx_synced_at)}</span>
                  <span>
                    Verifikasi:{' '}
                    {selected.verified_at ? formatAdminTimestamp(selected.verified_at) : 'Belum'}
                  </span>
                </div>
              </div>

              {/* Section 1: Trail Status, Difficulty & Guide Policy */}
              <div className="space-y-4">
                <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-slateMuted">
                  Status, Kesulitan &amp; Pemandu
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="guide-trail-status"
                      className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                    >
                      Status Jalur
                    </label>
                    <select
                      id="guide-trail-status"
                      value={form.trailStatus}
                      onChange={(e) =>
                        setForm({ ...form, trailStatus: e.target.value as TrailStatus })
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost focus:border-alpineTeal"
                    >
                      <option value="open">Buka (open)</option>
                      <option value="restricted">Terbatas (restricted)</option>
                      <option value="closed">Tutup Sementara (closed)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="guide-difficulty"
                      className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                    >
                      Tingkat Kesulitan
                    </label>
                    <select
                      id="guide-difficulty"
                      value={form.difficultyLevel}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          difficultyLevel: e.target.value as DifficultyLevel | '',
                        })
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost focus:border-alpineTeal"
                    >
                      <option value="">Belum ditentukan</option>
                      <option value="pemula">Pemula</option>
                      <option value="menengah">Menengah</option>
                      <option value="mahir">Mahir</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="guide-status-note"
                    className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                  >
                    Catatan Status Jalur (Opsional)
                  </label>
                  <input
                    id="guide-status-note"
                    type="text"
                    value={form.trailStatusNote}
                    onChange={(e) => setForm({ ...form, trailStatusNote: e.target.value })}
                    placeholder="Contoh: Tutup pemeliharaan ekosistem hingga 15 Januari"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <label
                      htmlFor="guide-policy"
                      className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                    >
                      Status Pemandu
                    </label>
                    <select
                      id="guide-policy"
                      value={form.guidePolicy}
                      onChange={(e) =>
                        setForm({ ...form, guidePolicy: e.target.value as GuidePolicy | '' })
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost focus:border-alpineTeal"
                    >
                      <option value="">Belum ditentukan</option>
                      <option value="optional">Opsional</option>
                      <option value="recommended">Disarankan</option>
                      <option value="mandatory">Wajib Pemandu Lokal</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.beginnerFriendly}
                    onClick={() =>
                      setForm({ ...form, beginnerFriendly: !form.beginnerFriendly })
                    }
                    className="min-h-[44px] px-3.5 rounded-xl bg-obsidian border border-white/15 hover:border-white/30 flex items-center justify-between gap-3 transition-colors"
                  >
                    <span className="text-sm font-semibold text-frost">Ramah Pemula</span>
                    <span
                      className={cn(
                        'w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0',
                        form.beginnerFriendly ? 'bg-alpineTeal justify-end' : 'bg-white/15 justify-start'
                      )}
                    >
                      <span className="w-5 h-5 rounded-full bg-obsidian" />
                    </span>
                  </button>
                </div>
              </div>

              {/* Section 2: Tickets & Registration */}
              <div className="space-y-4 pt-2 border-t border-white/10">
                <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-slateMuted">
                  Tiket &amp; Registrasi
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="guide-htm-estimate"
                      className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                    >
                      Estimasi HTM
                    </label>
                    <input
                      id="guide-htm-estimate"
                      type="text"
                      value={form.htmEstimate}
                      onChange={(e) => setForm({ ...form, htmEstimate: e.target.value })}
                      placeholder="Contoh: Rp 30.000 - 45.000"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="guide-booking-type"
                      className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                    >
                      Jenis Pendaftaran
                    </label>
                    <select
                      id="guide-booking-type"
                      value={form.bookingType}
                      onChange={(e) =>
                        setForm({ ...form, bookingType: e.target.value as BookingType | '' })
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-white/15 text-sm text-frost focus:border-alpineTeal"
                    >
                      <option value="">Belum ditentukan</option>
                      <option value="online">Online</option>
                      <option value="onsite">Onsite di Basecamp</option>
                      <option value="both">Online &amp; Onsite</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="guide-htm-note"
                      className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                    >
                      Catatan HTM (Opsional)
                    </label>
                    <input
                      id="guide-htm-note"
                      type="text"
                      value={form.htmNote}
                      onChange={(e) => setForm({ ...form, htmNote: e.target.value })}
                      placeholder="Contoh: Weekday lebih murah, belum termasuk parkir"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="guide-booking-label"
                      className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                    >
                      Label Booking
                    </label>
                    <input
                      id="guide-booking-label"
                      type="text"
                      value={form.bookingLabel}
                      onChange={(e) => setForm({ ...form, bookingLabel: e.target.value })}
                      placeholder="Contoh: Booking Online TNGGP"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="guide-booking-url"
                    className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                  >
                    URL Booking Resmi (Opsional, HTTPS)
                  </label>
                  <input
                    id="guide-booking-url"
                    type="url"
                    value={form.bookingUrl}
                    onChange={(e) => setForm({ ...form, bookingUrl: e.target.value })}
                    placeholder="https://booking.gedepangrango.org"
                    className={cn(
                      'w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian border text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal',
                      isValidOptionalHttpsUrl(form.bookingUrl)
                        ? 'border-white/15'
                        : 'border-sosCrimson/70'
                    )}
                  />
                </div>
              </div>

              {/* Section 3: Requirements Multi-Tag Input */}
              <div className="space-y-3 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-slateMuted">
                    Syarat Utama ({form.requirements.length})
                  </h3>
                  <span className="text-[11px] font-mono text-slateMuted">Klik untuk tambah/hapus</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {QUICK_REQUIREMENTS.map((reqLabel) => {
                    const active = form.requirements.some(
                      (r) => r.toLowerCase() === reqLabel.toLowerCase()
                    );
                    return (
                      <button
                        key={reqLabel}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleRequirement(reqLabel)}
                        className={cn(
                          'min-h-[38px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors',
                          active
                            ? 'bg-alpineTeal/15 border-alpineTeal/40 text-alpineTeal'
                            : 'bg-obsidian/70 border-white/15 text-slateMuted hover:text-frost'
                        )}
                      >
                        {active ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{reqLabel}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customReq}
                    onChange={(e) => setCustomReq(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomRequirement();
                      }
                    }}
                    placeholder="Tambah syarat custom lalu Enter (contoh: Wajib Simaksi)"
                    aria-label="Tambah syarat pendakian custom"
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomRequirement}
                    className="min-h-[44px] px-4 rounded-xl bg-obsidian border border-white/15 hover:border-alpineTeal/45 text-xs font-semibold text-frost transition-colors shrink-0"
                  >
                    Tambah
                  </button>
                </div>

                {form.requirements.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {form.requirements.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-obsidian border border-white/15 text-xs text-frost"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => toggleRequirement(item)}
                          aria-label={`Hapus syarat ${item}`}
                          className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center text-slateMuted hover:text-frost"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 4: Field & Safety Info */}
              <div className="space-y-4 pt-2 border-t border-white/10">
                <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-slateMuted">
                  Informasi Lapangan
                </h3>

                <div>
                  <label
                    htmlFor="guide-water-info"
                    className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                  >
                    Sumber Air
                  </label>
                  <textarea
                    id="guide-water-info"
                    rows={2}
                    value={form.waterSourceInfo}
                    onChange={(e) => setForm({ ...form, waterSourceInfo: e.target.value })}
                    placeholder="Contoh: Sumber air melimpah di Pos 2 Kandang Badak, kering saat kemarau di puncak"
                    className="w-full rounded-xl bg-obsidian border border-white/15 p-3 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                  />
                </div>

                <div>
                  <label
                    htmlFor="guide-facilities-info"
                    className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                  >
                    Fasilitas &amp; Basecamp
                  </label>
                  <textarea
                    id="guide-facilities-info"
                    rows={2}
                    value={form.facilitiesInfo}
                    onChange={(e) => setForm({ ...form, facilitiesInfo: e.target.value })}
                    placeholder="Contoh: Toilet, warung basecamp, penyewaan alat, shelter darurat di Pos 3"
                    className="w-full rounded-xl bg-obsidian border border-white/15 p-3 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                  />
                </div>

                <div>
                  <label
                    htmlFor="guide-safety-notes"
                    className="block text-xs font-mono uppercase tracking-[0.1em] text-slateMuted mb-1.5"
                  >
                    Catatan Keselamatan
                  </label>
                  <textarea
                    id="guide-safety-notes"
                    rows={3}
                    value={form.safetyNotes}
                    onChange={(e) => setForm({ ...form, safetyNotes: e.target.value })}
                    placeholder="Contoh: Waspada jalur curam berpasir menuju puncak dan angin kencang di punggungan terbuka"
                    className="w-full rounded-xl bg-obsidian border border-white/15 p-3 text-sm text-frost placeholder:text-slateMuted/60 focus:border-alpineTeal"
                  />
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-4 border-t border-white/10 bg-surface space-y-3 shrink-0">
              {feedback && (
                <div
                  role={feedback.ok ? 'status' : 'alert'}
                  className={cn(
                    'rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 border',
                    feedback.ok
                      ? 'bg-emeraldCheck/10 border-emeraldCheck/35 text-frost'
                      : 'bg-sosCrimson/10 border-sosCrimson/40 text-frost'
                  )}
                >
                  {feedback.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emeraldCheck shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-sosCrimson shrink-0" aria-hidden="true" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-frost min-h-[36px] select-none">
                  <input
                    type="checkbox"
                    checked={form.markVerified}
                    onChange={(e) => setForm({ ...form, markVerified: e.target.checked })}
                    className="w-4 h-4 accent-[#2DD4BF] rounded"
                  />
                  <span>Tandai Terverifikasi</span>
                </label>

                <div className="flex flex-wrap items-center gap-2 ml-auto">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => saveGuide('draft')}
                    className="min-h-[44px] px-4 rounded-xl bg-obsidian/70 border border-white/15 hover:border-white/35 text-xs font-semibold text-frost disabled:opacity-50 inline-flex items-center gap-2 transition-colors"
                  >
                    {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                    <span>Simpan Draf</span>
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => saveGuide('verify')}
                    className="min-h-[44px] px-4 rounded-xl bg-emeraldCheck/15 border border-emeraldCheck/40 hover:bg-emeraldCheck/25 text-xs font-bold text-emeraldCheck disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Simpan &amp; Tandai Terverifikasi</span>
                  </button>

                  <button
                    type="button"
                    disabled={isPending || !nextTrailIdInFiltered}
                    onClick={() => saveGuide('save_and_next')}
                    className="min-h-[44px] px-4 rounded-xl bg-alabaster hover:bg-white text-ctaInk text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>Simpan &amp; Buka Jalur Berikutnya</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
