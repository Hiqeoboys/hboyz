'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ListFilter,
  Minus,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { GPX_CATALOG, type GpxCatalogItem } from '@/data/gpx-catalog';
import { PRISM } from '@/config/palette';
import type { GlobeCameraCommand } from '@/components/OfflineGlobe3D';
import { cn } from '@/lib/utils';

const OfflineGlobe3D = dynamic(() => import('@/components/OfflineGlobe3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-obsidian">
      <div className="flex flex-col items-center gap-3 text-center px-6">
        <div className="w-9 h-9 rounded-full border-2 border-alabaster/25 border-t-alabaster animate-spin" />
        <p className="text-xs text-slateMuted">Memuat globe topografi Nusantara...</p>
      </div>
    </div>
  ),
});

type FilterMode = 'all' | 'high3000' | 'jawa' | 'sumatra' | 'balinusra' | 'timur';

const FILTER_OPTIONS: readonly { id: FilterMode; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'high3000', label: '> 3.000 mdpl' },
  { id: 'jawa', label: 'Jawa' },
  { id: 'sumatra', label: 'Sumatra' },
  { id: 'balinusra', label: 'Bali & Nusra' },
  { id: 'timur', label: 'Kalimantan & Timur' },
];

const intFormatter = new Intl.NumberFormat('id-ID');
const decFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatViaLabel(raw: string): string {
  const clean = raw.trim();
  if (!clean) return 'Jalur Utama';
  return /^via\s/i.test(clean) ? clean : `Via ${clean}`;
}

function formatDurationMinutes(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h <= 0) return `${m} mnt`;
  if (m === 0) return `${h} jam`;
  return `${h} jam ${m} mnt`;
}

function buildMiniElevationPath(profile: readonly number[]): { line: string; area: string } {
  const safe = profile.length >= 2 ? profile : [0, 35, 70, 100];
  const pts = safe.map((val, idx) => {
    const x = (idx / (safe.length - 1)) * 280;
    const y = 52 - (Math.max(0, Math.min(100, val)) / 100) * 44;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))] as const;
  });
  const line = `M ${pts.map((p) => `${p[0]},${p[1]}`).join(' L ')}`;
  const area = `${line} L 280,58 L 0,58 Z`;
  return { line, area };
}

export function OfflineCatalogView({
  routes = GPX_CATALOG,
}: {
  routes?: readonly GpxCatalogItem[];
}) {
  const defaultRoute = useMemo(
    () => routes.find((r) => r.id === 'rinjani_via_sembalun') ?? routes[0],
    [routes],
  );

  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [selectedId, setSelectedId] = useState<string>(defaultRoute.id);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState<boolean>(false);
  const [focusSequence, setFocusSequence] = useState<number>(0);
  const [cameraCommand, setCameraCommand] = useState<GlobeCameraCommand | null>(null);

  const filteredRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return routes.filter((item) => {
      const matchesQuery =
        q.length === 0 ||
        item.mountain.toLowerCase().includes(q) ||
        item.via.toLowerCase().includes(q) ||
        item.province.toLowerCase().includes(q);

      const matchesFilter =
        filterMode === 'all' ||
        (filterMode === 'high3000' && item.maxEleM >= 3000) ||
        (filterMode === 'jawa' && item.region === 'Jawa') ||
        (filterMode === 'sumatra' && item.region === 'Sumatra') ||
        (filterMode === 'balinusra' && item.region === 'Bali & Nusra') ||
        (filterMode === 'timur' &&
          (item.region === 'Kalimantan' || item.region === 'Sulawesi' || item.region === 'Maluku'));

      return matchesQuery && matchesFilter;
    });
  }, [query, filterMode, routes]);

  const activeRoute = useMemo(() => {
    const inFiltered = filteredRoutes.find((r) => r.id === selectedId);
    if (inFiltered) return inFiltered;
    if (filteredRoutes.length > 0) return filteredRoutes[0];
    return routes.find((r) => r.id === selectedId) ?? defaultRoute;
  }, [filteredRoutes, selectedId, routes, defaultRoute]);

  const activeIndexInFiltered = useMemo(() => {
    const idx = filteredRoutes.findIndex((r) => r.id === activeRoute.id);
    return idx >= 0 ? idx : 0;
  }, [filteredRoutes, activeRoute.id]);

  // Sibling trails sharing the same mountain (e.g. Merbabu, Lawu, Sumbing, Salak, Manglayang)
  const siblingRoutes = useMemo(
    () =>
      routes.filter(
        (r) => r.mountain.toLowerCase() === activeRoute.mountain.toLowerCase(),
      ),
    [routes, activeRoute.mountain],
  );

  const miniElevation = useMemo(
    () => buildMiniElevationPath(activeRoute.elevationProfile),
    [activeRoute.elevationProfile],
  );

  const handleSelectRoute = useCallback((route: GpxCatalogItem) => {
    setSelectedId(route.id);
    setFocusSequence((n) => n + 1);
  }, []);

  const handleStep = (delta: number) => {
    if (filteredRoutes.length === 0) return;
    const nextIdx =
      (activeIndexInFiltered + delta + filteredRoutes.length) % filteredRoutes.length;
    handleSelectRoute(filteredRoutes[nextIdx]);
  };

  const triggerCameraCommand = (type: GlobeCameraCommand['type']) => {
    setCameraCommand((prev) => ({ nonce: (prev?.nonce ?? 0) + 1, type }));
  };

  const resetFilters = () => {
    setQuery('');
    setFilterMode('all');
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  return (
    <section
      aria-labelledby="peta-offline-title"
      className="relative w-full h-[100dvh] min-h-[660px] bg-obsidian overflow-hidden"
    >
      {/* Full-Viewport 3D Nusantara Globe */}
      <div className="absolute inset-0 z-0 isolate">
        <OfflineGlobe3D
          routes={filteredRoutes}
          selectedRoute={activeRoute}
          onSelectRoute={handleSelectRoute}
          focusSequence={focusSequence}
          cameraCommand={cameraCommand}
          hideLabels={mobileSheetExpanded}
          onOpenListFallback={() => setDrawerOpen(true)}
        />
      </div>

      {/* Floating Left Command Bar (Clear of fixed HiqeoHeader at top-4/6) */}
      <div className="pointer-events-none absolute top-[80px] md:top-[92px] left-3 right-3 sm:left-6 sm:right-auto sm:w-[356px] z-30 flex flex-col gap-2.5">
        <div className="pointer-events-auto rounded-[18px] bg-obsidian/[0.86] backdrop-blur-md border border-white/[0.12] p-3.5 sm:p-4 shadow-[0_20px_50px_rgba(0,0,0,0.55)] space-y-3">
          <div>
            <h1
              id="peta-offline-title"
              className="font-sans font-extrabold text-[19px] sm:text-[22px] leading-tight tracking-[-0.025em] text-frost"
            >
              Peta Offline Nusantara
            </h1>
            <p className="mt-1 text-xs text-slateMuted tabular-nums">
              {routes.length} jalur gunung Indonesia siap diunduh di aplikasi Hiqeo.{' '}
              <TransitionLink
                href="/gunung"
                className="font-semibold text-frost underline underline-offset-4 hover:text-slateMuted transition-colors"
              >
                Lihat tabel semua jalur
              </TransitionLink>
            </p>
          </div>

          {/* Search Input */}
          <div className="relative">
            <label htmlFor="globe-route-search" className="sr-only">
              Cari gunung, jalur, atau provinsi
            </label>
            <Search
              className="w-4 h-4 text-slateMuted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="globe-route-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari gunung atau jalur..."
              className="w-full min-h-[42px] pl-10 pr-9 rounded-full bg-obsidian/90 border border-white/[0.14] text-xs sm:text-[13px] text-frost placeholder:text-slateMuted"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus kata kunci pencarian"
                className="w-8 h-8 rounded-full flex items-center justify-center text-slateMuted hover:text-frost absolute right-1.5 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Region & Elevation Filter Pills */}
          <div
            role="group"
            aria-label="Filter wilayah dan ketinggian"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = filterMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterMode(opt.id)}
                  className={cn(
                    'shrink-0 min-h-[34px] px-3 rounded-full text-[11.5px] font-medium transition-colors whitespace-nowrap',
                    active
                      ? 'bg-alabaster text-ctaInk font-semibold'
                      : 'bg-surface/90 border border-white/[0.10] text-slateMuted hover:text-frost hover:border-white/25',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Collapsible List Drawer Trigger */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              aria-expanded={drawerOpen}
              aria-controls="route-list-drawer"
              onClick={() => setDrawerOpen((prev) => !prev)}
              className="min-h-[40px] flex-1 px-3.5 rounded-xl bg-secondary hover:bg-secondary/80 border border-white/[0.10] text-xs font-semibold text-frost inline-flex items-center justify-between gap-2 transition-colors tabular-nums"
            >
              <span className="inline-flex items-center gap-2">
                <ListFilter className="w-3.5 h-3.5 text-alabaster" aria-hidden="true" />
                <span>Jelajahi Daftar ({filteredRoutes.length})</span>
              </span>
              {drawerOpen ? (
                <ChevronUp className="w-4 h-4 text-slateMuted" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slateMuted" aria-hidden="true" />
              )}
            </button>

            {(query.length > 0 || filterMode !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[40px] px-3 rounded-xl border border-white/[0.12] text-[11.5px] font-medium text-slateMuted hover:text-frost transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Slim Route List Drawer */}
        {drawerOpen && (
          <div
            id="route-list-drawer"
            className="pointer-events-auto rounded-[18px] bg-obsidian/[0.96] border border-white/[0.12] shadow-[0_24px_60px_rgba(0,0,0,0.7)] overflow-hidden flex flex-col max-h-[44dvh] sm:max-h-[calc(100dvh-345px)]"
          >
            <div className="px-4 py-2.5 border-b border-white/[0.08] flex items-center justify-between text-[11px] text-slateMuted tabular-nums">
              <span>{filteredRoutes.length} rute tersedia</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup daftar rute"
                className="min-w-[32px] min-h-[32px] rounded-full flex items-center justify-center hover:bg-white/10 text-slateMuted hover:text-frost"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {filteredRoutes.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-xs text-slateMuted">
                  Tidak ada rute yang cocok dengan kata kunci atau filter saat ini.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[40px] px-4 rounded-full bg-alabaster text-ctaInk text-xs font-bold"
                >
                  Tampilkan Semua {routes.length} Rute
                </button>
              </div>
            ) : (
              <ul className="overflow-y-auto divide-y divide-white/[0.06]">
                {filteredRoutes.map((item) => {
                  const selected = item.id === activeRoute.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectRoute(item);
                          if (window.innerWidth < 640) {
                            setDrawerOpen(false);
                          }
                        }}
                        className={cn(
                          'w-full min-h-[48px] px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors',
                          selected ? 'bg-alabaster/[0.12]' : 'hover:bg-white/[0.04]',
                        )}
                      >
                        <div className="min-w-0">
                          <div
                            className={cn(
                              'text-xs font-semibold truncate',
                              selected ? 'text-alabaster' : 'text-frost',
                            )}
                          >
                            Gunung {item.mountain}
                          </div>
                          <div className="text-[11px] text-slateMuted truncate">
                            {formatViaLabel(item.via)} · {item.province}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono font-semibold text-frost shrink-0 tabular-nums">
                          {intFormatter.format(item.maxEleM)} m
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Globe Zoom & Reset Controls */}
      <div
        className={cn(
          'pointer-events-auto absolute z-20 flex items-center gap-1.5 rounded-full bg-obsidian/[0.92] border border-white/[0.12] p-1 shadow-xl',
          'right-3 lg:right-auto lg:left-1/2 lg:-translate-x-1/2 lg:bottom-6',
          mobileSheetExpanded ? 'hidden lg:flex' : 'bottom-[114px]',
        )}
      >
        <button
          type="button"
          onClick={() => triggerCameraCommand('zoomIn')}
          aria-label="Perbesar tampilan globe"
          className="w-10 h-10 rounded-full flex items-center justify-center text-frost hover:bg-white/10 transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => triggerCameraCommand('zoomOut')}
          aria-label="Perkecil tampilan globe"
          className="w-10 h-10 rounded-full flex items-center justify-center text-frost hover:bg-white/10 transition-colors"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>
        <span aria-hidden="true" className="w-px h-5 bg-white/[0.12] mx-0.5" />
        <button
          type="button"
          onClick={() => triggerCameraCommand('reset')}
          aria-label="Reset pandangan ke kepulauan Indonesia"
          className="h-10 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-slateMuted hover:text-frost hover:bg-white/10 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Indonesia</span>
        </button>
      </div>

      {/* Desktop Floating Mountain Inspector Card (Right) */}
      <aside
        aria-label="Detail gunung terpilih"
        aria-live="polite"
        className="hidden lg:flex pointer-events-auto absolute right-6 top-[92px] z-30 w-[356px] rounded-[20px] bg-obsidian/95 border border-white/[0.12] p-5 shadow-[0_24px_64px_rgba(0,0,0,0.72)] flex-col gap-4"
      >
        <InspectorCardContent
          route={activeRoute}
          siblingRoutes={siblingRoutes}
          miniElevation={miniElevation}
          activeIndex={activeIndexInFiltered}
          totalCount={filteredRoutes.length}
          onSelectRoute={handleSelectRoute}
          onPrev={() => handleStep(-1)}
          onNext={() => handleStep(1)}
        />
      </aside>

      {/* Mobile Compact Bottom Sheet */}
      <aside
        aria-label="Detail gunung terpilih"
        aria-live="polite"
        className="lg:hidden pointer-events-auto fixed bottom-3 left-3 right-3 z-40 rounded-[20px] bg-obsidian/[0.96] border border-white/[0.12] shadow-[0_20px_50px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        {/* Compact Header Strip */}
        <div className="px-4 py-3 flex items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <h2 className="font-sans font-bold text-[15px] leading-tight text-frost truncate">
              Gunung {activeRoute.mountain}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-slateMuted truncate tabular-nums">
              {formatViaLabel(activeRoute.via)} ·{' '}
              <span className="text-alabaster font-mono font-semibold">
                {intFormatter.format(activeRoute.maxEleM)} mdpl
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Gunung sebelumnya"
              disabled={filteredRoutes.length <= 1}
              className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-frost disabled:opacity-35"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Gunung berikutnya"
              disabled={filteredRoutes.length <= 1}
              className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-frost disabled:opacity-35"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileSheetExpanded((prev) => !prev)}
              aria-expanded={mobileSheetExpanded}
              className="min-h-[44px] px-3 rounded-full bg-white/10 text-xs font-semibold text-frost inline-flex items-center gap-1"
            >
              <span>{mobileSheetExpanded ? 'Tutup' : 'Detail'}</span>
              {mobileSheetExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Expanded Mobile Inspector Body */}
        {mobileSheetExpanded && (
          <div className="px-4 pb-4 pt-2.5 border-t border-white/[0.08] max-h-[52dvh] overflow-y-auto space-y-3.5">
            <div className="flex items-center justify-between text-[11px] text-slateMuted tabular-nums">
              <span className="text-alabaster font-medium">
                {activeRoute.province} · {activeRoute.region}
              </span>
              <span className="font-mono">
                {filteredRoutes.length > 0 ? `${activeIndexInFiltered + 1} / ${filteredRoutes.length}` : '0 / 0'}
              </span>
            </div>
            <InspectorCardContent
              route={activeRoute}
              siblingRoutes={siblingRoutes}
              miniElevation={miniElevation}
              activeIndex={activeIndexInFiltered}
              totalCount={filteredRoutes.length}
              onSelectRoute={handleSelectRoute}
              onPrev={() => handleStep(-1)}
              onNext={() => handleStep(1)}
              compactMobile
            />
          </div>
        )}
      </aside>
    </section>
  );
}

function InspectorCardContent({
  route,
  siblingRoutes,
  miniElevation,
  activeIndex,
  totalCount,
  onSelectRoute,
  onPrev,
  onNext,
  compactMobile = false,
}: {
  route: GpxCatalogItem;
  siblingRoutes: readonly GpxCatalogItem[];
  miniElevation: { line: string; area: string };
  activeIndex: number;
  totalCount: number;
  onSelectRoute: (route: GpxCatalogItem) => void;
  onPrev: () => void;
  onNext: () => void;
  compactMobile?: boolean;
}) {
  return (
    <>
      {!compactMobile && (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-alabaster truncate">
              {route.province} · {route.region}
            </div>
            <h2 className="mt-1 font-sans font-extrabold text-[22px] leading-tight tracking-[-0.02em] text-frost truncate">
              Gunung {route.mountain}
            </h2>
            <p className="mt-0.5 text-xs text-slateMuted truncate">
              {formatViaLabel(route.via)}
            </p>
          </div>
          <span className="shrink-0 rounded-xl bg-secondary border border-alabaster/30 px-2.5 py-1.5 text-right tabular-nums">
            <span className="block font-mono text-sm font-bold text-alabaster leading-none">
              {intFormatter.format(route.maxEleM)}
            </span>
            <span className="block text-[10px] text-slateMuted mt-0.5">mdpl</span>
          </span>
        </div>
      )}

      {/* Sibling Trail Switcher for Multi-Route Mountains */}
      {siblingRoutes.length > 1 && (
        <div className="space-y-1.5">
          <div className="text-[11px] text-slateMuted">Pilihan jalur di gunung ini</div>
          <div className="flex flex-wrap gap-1.5">
            {siblingRoutes.map((sib) => {
              const isCurrent = sib.id === route.id;
              return (
                <button
                  key={sib.id}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() => onSelectRoute(sib)}
                  className={cn(
                    'min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium transition-colors',
                    isCurrent
                      ? 'bg-alabaster/[0.18] border border-alabaster/60 text-frost'
                      : 'bg-surface border border-white/[0.10] text-slateMuted hover:text-frost',
                  )}
                >
                  {formatViaLabel(sib.via)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Core Hiking Metrics */}
      <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-surface border border-white/[0.08] p-3.5 tabular-nums">
        <div>
          <div className="text-[11px] text-slateMuted">Jarak tempuh</div>
          <div className="mt-0.5 font-sans font-bold text-sm text-frost">
            {decFormatter.format(route.distanceKm)} km
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slateMuted">Total tanjakan</div>
          <div className="mt-0.5 font-sans font-bold text-sm text-frost">
            +{intFormatter.format(route.gainM)} m
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slateMuted">Pos &amp; penanda</div>
          <div className="mt-0.5 font-sans font-bold text-sm text-frost">
            {route.waypointCount > 0 ? `${route.waypointCount} pos` : 'Jalur langsung'}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slateMuted">Estimasi naik</div>
          <div className="mt-0.5 font-sans font-bold text-sm text-alabaster">
            {formatDurationMinutes(route.estAscentMin)}
          </div>
        </div>
      </div>

      {/* Real GPX Mini Elevation Profile */}
      <div className="rounded-xl bg-surface border border-white/[0.08] p-3 space-y-2">
        <div className="flex items-center justify-between text-[11px] tabular-nums">
          <span className="text-slateMuted">Profil elevasi GPX</span>
          <span className="font-mono text-frost">
            {intFormatter.format(route.startEleM)} m ke {intFormatter.format(route.maxEleM)} m
          </span>
        </div>
        <svg
          viewBox="0 0 280 58"
          className="w-full h-12 overflow-visible"
          preserveAspectRatio="none"
          aria-label={`Profil elevasi Gunung ${route.mountain}`}
        >
          <path d={miniElevation.area} fill="rgba(244,241,234,0.12)" />
          <path
            d={miniElevation.line}
            fill="none"
            stroke={PRISM.primary}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <div className="flex items-center justify-between text-[10.5px] font-mono text-slateMuted tabular-nums">
          <span>Koordinat puncak</span>
          <span>
            {route.lat.toFixed(4)}, {route.lng.toFixed(4)}
          </span>
        </div>
      </div>

      {/* Quick Prev / Next Stepper */}
      {!compactMobile && (
        <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
          <button
            type="button"
            onClick={onPrev}
            disabled={totalCount <= 1}
            className="min-h-[44px] px-3 rounded-xl border border-white/[0.12] hover:border-white/30 text-frost font-medium inline-flex items-center gap-1 transition-colors disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Sebelumnya</span>
          </button>

          <span className="font-mono text-[11px] text-slateMuted">
            {totalCount > 0 ? `${activeIndex + 1} / ${totalCount}` : '0 / 0'}
          </span>

          <button
            type="button"
            onClick={onNext}
            disabled={totalCount <= 1}
            className="min-h-[44px] px-3 rounded-xl border border-white/[0.12] hover:border-white/30 text-frost font-medium inline-flex items-center gap-1 transition-colors disabled:opacity-40"
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Primary Download CTA */}
      <TransitionLink
        href="/unduh"
        className="w-full min-h-[46px] px-5 rounded-full bg-alabaster hover:bg-alabaster/90 text-ctaInk font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
      >
        <span>Unduh di Aplikasi Hiqeo</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </TransitionLink>
    </>
  );
}
