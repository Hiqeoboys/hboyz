import React from 'react';
import { ArrowRight, CheckCircle2, Mountain } from 'lucide-react';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { mountainSlug } from '@/lib/mountains';
import { matchTrail, type PublicMountainCatalogResult } from '@/lib/mountains-public';

const intFmt = new Intl.NumberFormat('id-ID');
const decFmt = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatRouteLabel(routeName: string): string {
  const clean = routeName.trim();
  if (!clean) return '-';
  return /^via\s/i.test(clean) ? clean : `Via ${clean}`;
}

/** Jalur yang belum ada di katalog GPX belum punya halaman sendiri. */
function MountainName({ trail }: { trail: PublicMountainCatalogResult['featured'][number] }) {
  const match = matchTrail(trail);
  if (!match) return trail.mountain_name;
  return (
    <TransitionLink
      href={`/gunung/${mountainSlug(match.mountain)}`}
      className="hover:underline underline-offset-4"
    >
      {trail.mountain_name}
    </TransitionLink>
  );
}

export function MountainCatalogSection({
  catalog,
}: {
  catalog: PublicMountainCatalogResult;
}) {
  return (
    <section
      id="gunung"
      aria-labelledby="gunung-heading"
      className="scroll-mt-24 bg-obsidian border-b border-white/[0.06] py-20 sm:py-24 px-5 sm:px-8 lg:px-16"
    >
      <div className="max-w-[1312px] mx-auto space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-[600px]">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slateMuted">
              KATALOG JALUR LIVE
            </p>
            <h2
              id="gunung-heading"
              className="mt-2.5 font-sans font-extrabold text-[30px] sm:text-[42px] leading-[1.08] tracking-[-0.03em] text-frost"
            >
              Gunung Terverifikasi Siap Didaki
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slateMuted leading-relaxed">
              Status buka jalur dan kisaran tarif masuk diambil langsung dari basis data jalur
              aktif Hiqeo yang terus diperbarui.
            </p>
          </div>

          {catalog.available && catalog.totalCount > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
              <div className="rounded-2xl bg-surface border border-white/10 px-4 py-3.5">
                <div className="font-mono text-2xl sm:text-3xl font-bold text-frost">
                  {intFmt.format(catalog.totalCount)}
                </div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-slateMuted">
                  Total Jalur
                </div>
              </div>
              <div className="rounded-2xl bg-surface border border-white/10 px-4 py-3.5">
                <div className="font-mono text-2xl sm:text-3xl font-bold text-emeraldCheck">
                  {intFmt.format(catalog.openCount)}
                </div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-slateMuted">
                  Jalur Buka
                </div>
              </div>
              <div className="rounded-2xl bg-surface border border-white/10 px-4 py-3.5">
                <div className="font-mono text-2xl sm:text-3xl font-bold text-alabaster">
                  {intFmt.format(catalog.verifiedCount)}
                </div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-slateMuted">
                  Terverifikasi
                </div>
              </div>
            </div>
          )}
        </div>

        {!catalog.available || catalog.featured.length === 0 ? (
          <div className="rounded-[24px] bg-surface border border-white/10 p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-alabaster">
                <Mountain className="w-4 h-4" aria-hidden="true" />
                <span>SINKRONISASI KATALOG</span>
              </div>
              <p className="text-sm text-slateMuted leading-relaxed">
                Status jalur sedang tidak bisa dibaca. Jarak, tanjakan, dan pos setiap gunung tetap
                tersedia di daftar gunung.
              </p>
            </div>
            <TransitionLink
              href="/gunung"
              className="min-h-[46px] px-5 rounded-full bg-alabaster hover:bg-alabaster/90 text-ctaInk text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 transition-colors"
            >
              <span>Buka Daftar Gunung</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </TransitionLink>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {catalog.featured.map((trail) => (
              <article
                key={trail.trail_id}
                className="rounded-[22px] bg-surface border border-white/10 p-6 flex flex-col justify-between gap-5 hover:-translate-y-0.5 hover:border-alabaster/35 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-sans font-extrabold text-lg text-frost truncate">
                      <MountainName trail={trail} />
                    </h3>
                    <p className="mt-0.5 text-xs sm:text-sm text-slateMuted truncate">
                      {formatRouteLabel(trail.route_name)}
                    </p>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-emeraldCheck/12 border border-emeraldCheck/35 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-emeraldCheck">
                    <span className="w-1.5 h-1.5 rounded-full bg-emeraldCheck" aria-hidden="true" />
                    <span>Jalur Buka</span>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-white/10">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-slateMuted">
                      Puncak
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-frost">
                      {trail.max_elevation_m !== null
                        ? `${intFmt.format(trail.max_elevation_m)} mdpl`
                        : '-'}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-slateMuted">
                      Jarak
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-frost">
                      {trail.distance_km !== null
                        ? `${decFmt.format(trail.distance_km)} km`
                        : '-'}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-slateMuted">
                      Est. HTM
                    </div>
                    <div className="mt-1 font-mono text-xs font-bold text-frost truncate">
                      {trail.htm_estimate?.trim() ? trail.htm_estimate : 'Lihat di app'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slateMuted">
                  <span className="inline-flex items-center gap-1.5">
                    {trail.verified_at !== null && (
                      <>
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emeraldCheck shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-frost/85">Terverifikasi</span>
                      </>
                    )}
                  </span>
                  {trail.difficulty_level && (
                    <span className="uppercase">{trail.difficulty_level}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <p className="text-xs text-slateMuted">
            Diperbarui otomatis berkala dari tabel rute terkurasi Hiqeo.
          </p>
          <TransitionLink
            href="/gunung"
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-bold text-frost hover:text-slateMuted transition-colors"
          >
            <span>Lihat Semua Gunung dan Jalur</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </TransitionLink>
        </div>
      </div>
    </section>
  );
}
