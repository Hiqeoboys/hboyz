'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, MapPin, Mountain, Search, X } from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { GPX_CATALOG, type GpxCatalogItem } from '@/data/gpx-catalog';
import { cn } from '@/lib/utils';

type ElevationBand = 'all' | 'high' | 'mid' | 'low';

function formatViaLabel(raw: string): string {
  const clean = raw.trim();
  if (!clean) return 'Jalur Utama';
  return /^via\s/i.test(clean) ? clean : `Via ${clean}`;
}

const intFormatter = new Intl.NumberFormat('id-ID');
const decFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function OfflineCatalogView({
  routes = GPX_CATALOG,
}: {
  routes?: readonly GpxCatalogItem[];
}) {
  const [query, setQuery] = useState('');
  const [band, setBand] = useState<ElevationBand>('all');

  const bandOptions = useMemo<readonly { id: ElevationBand; label: string }[]>(
    () => [
      { id: 'all', label: `Semua (${routes.length})` },
      { id: 'high', label: '> 3.000 mdpl' },
      { id: 'mid', label: '2.000 - 3.000 mdpl' },
      { id: 'low', label: '< 2.000 mdpl' },
    ],
    [routes.length],
  );

  const filteredRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return routes.filter((item) => {
      const matchesQuery =
        q.length === 0 ||
        item.mountain.toLowerCase().includes(q) ||
        item.via.toLowerCase().includes(q);

      const matchesBand =
        band === 'all' ||
        (band === 'high' && item.maxEleM >= 3000) ||
        (band === 'mid' && item.maxEleM >= 2000 && item.maxEleM < 3000) ||
        (band === 'low' && item.maxEleM < 2000);

      return matchesQuery && matchesBand;
    });
  }, [query, band, routes]);

  return (
    <section
      aria-labelledby="offline-catalog-title"
      className="min-h-screen bg-obsidian micro-dot-grid pt-28 pb-20 sm:pt-32 sm:pb-24 px-5 sm:px-8"
    >
      <div className="max-w-[1200px] mx-auto space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-[680px]">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-alpineTeal">
              <Mountain className="w-3.5 h-3.5" aria-hidden="true" />
              <span>KATALOG JALUR GPX OFFLINE</span>
            </span>
            <h1
              id="offline-catalog-title"
              className="mt-3 font-sans font-extrabold text-[34px] sm:text-[48px] leading-[1.08] tracking-[-0.03em] text-frost"
            >
              {routes.length} Rute Gunung Indonesia Siap Unduh
            </h1>
            <p className="mt-3.5 text-sm sm:text-base text-slateMuted leading-relaxed">
              Setiap rute di bawah berasal langsung dari koleksi file GPX Hiqeo. Unduh wilayah
              topografi Mapbox per gunung di aplikasi agar peta jalur dan kontur tetap aktif
              meski ponsel dalam mode pesawat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <TransitionLink
              href="/eksplorasi"
              className="min-h-[46px] px-5 rounded-full border border-white/15 hover:border-white/35 text-sm font-semibold text-frost transition-colors inline-flex items-center gap-2"
            >
              <span>Pratinjau Rinjani</span>
            </TransitionLink>
            <TransitionLink
              href="/unduh"
              className="min-h-[46px] px-6 rounded-full bg-alabaster text-ctaInk font-bold text-sm hover:bg-white transition-colors inline-flex items-center gap-2"
            >
              <span>Unduh di Aplikasi</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </TransitionLink>
          </div>
        </div>

        {/* Mapbox Guardrails Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-surface border border-white/10 p-4 sm:p-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slateMuted">
              RENTANG ZOOM OFFLINE
            </div>
            <div className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-frost">
              Zoom 8 - 16
            </div>
            <p className="mt-1 text-xs text-slateMuted">Kontur gunung &amp; detail persimpangan</p>
          </div>
          <div className="rounded-2xl bg-surface border border-white/10 p-4 sm:p-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slateMuted">
              BATAS LUAS WILAYAH
            </div>
            <div className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-alpineTeal">
              250 km2 / paket
            </div>
            <p className="mt-1 text-xs text-slateMuted">Efisien untuk memori ponsel</p>
          </div>
          <div className="rounded-2xl bg-surface border border-white/10 p-4 sm:p-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slateMuted">
              KAPASITAS TILE
            </div>
            <div className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-frost">
              5.000 tile
            </div>
            <p className="mt-1 text-xs text-slateMuted">Batas unduhan tiap kawasan</p>
          </div>
          <div className="rounded-2xl bg-surface border border-white/10 p-4 sm:p-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slateMuted">
              DETEKSI KELUAR JALUR
            </div>
            <div className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-frost">
              &gt; 50 m
            </div>
            <p className="mt-1 text-xs text-slateMuted">Peringatan setelah 3 titik GPS</p>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="rounded-[24px] bg-surface border border-white/10 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 min-w-0">
            <label htmlFor="route-search-input" className="sr-only">
              Cari gunung atau jalur GPX
            </label>
            <Search
              className="w-4 h-4 text-slateMuted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="route-search-input"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari gunung atau jalur (mis. Rinjani, Semeru, Prau)..."
              className="w-full min-h-[44px] pl-11 pr-10 rounded-full bg-obsidian border border-white/15 text-sm text-frost placeholder:text-slateMuted"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus kata kunci pencarian"
                className="w-8 h-8 rounded-full flex items-center justify-center text-slateMuted hover:text-frost absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter ketinggian puncak"
            className="flex flex-wrap items-center gap-1.5"
          >
            {bandOptions.map((option) => {
              const active = band === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setBand(option.id)}
                  aria-pressed={active}
                  className={cn(
                    'min-h-[44px] px-3.5 rounded-full text-xs font-semibold transition-colors',
                    active
                      ? 'bg-alabaster text-ctaInk'
                      : 'bg-obsidian/70 border border-white/12 text-slateMuted hover:text-frost',
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Route Catalog Grid */}
        {filteredRoutes.length === 0 ? (
          <div className="rounded-[24px] bg-surface border border-white/10 p-10 text-center space-y-4">
            <p className="text-base font-semibold text-frost">
              Tidak ada jalur yang cocok dengan filter tersebut.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setBand('all');
              }}
              className="min-h-[44px] px-5 rounded-full bg-alabaster text-ctaInk text-sm font-bold hover:bg-white transition-colors"
            >
              Tampilkan Semua {routes.length} Rute
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRoutes.map((route) => {
              const isRinjaniSembalun = route.id === 'rinjani_via_sembalun';
              return (
                <article
                  key={route.id}
                  className="rounded-[22px] bg-surface border border-white/10 p-5 sm:p-6 flex flex-col justify-between gap-5 hover:border-white/25 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-sans font-bold text-lg text-frost truncate">
                          Gunung {route.mountain}
                        </h2>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slateMuted truncate">
                          <MapPin className="w-3.5 h-3.5 text-alpineTeal shrink-0" aria-hidden="true" />
                          <span className="truncate">{formatViaLabel(route.via)}</span>
                        </p>
                      </div>
                      <span className="rounded-full bg-obsidian border border-white/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-alpineTeal shrink-0">
                        {intFormatter.format(route.maxEleM)} m
                      </span>
                    </div>

                    <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-3 gap-2 font-mono text-xs">
                      <div>
                        <div className="text-[10px] text-slateMuted">JARAK</div>
                        <div className="mt-0.5 font-semibold text-frost">
                          {decFormatter.format(route.distanceKm)} km
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slateMuted">GAIN</div>
                        <div className="mt-0.5 font-semibold text-frost">
                          +{intFormatter.format(route.gainM)} m
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slateMuted">POS / TITIK</div>
                        <div className="mt-0.5 font-semibold text-frost">
                          {route.waypointCount} / {route.trackpointCount}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-mono text-slateMuted">
                      Start {intFormatter.format(route.startEleM)} m
                    </span>
                    <TransitionLink
                      href={isRinjaniSembalun ? '/fitur' : '/unduh'}
                      className="inline-flex items-center gap-1 font-semibold text-frost hover:text-alpineTeal transition-colors py-1"
                    >
                      <span>{isRinjaniSembalun ? 'Lihat DEM 3D' : 'Buka di App'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </TransitionLink>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
