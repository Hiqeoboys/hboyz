import type { GpxCatalogItem } from '@/data/gpx-catalog';
import { formatKm, formatMeters, isTraverse, trailPosts } from '@/lib/mountains';

/** Profil elevasi dari 28 titik GPX. Penanda HTML dipakai supaya posnya tidak ikut melar bersama SVG. */
export function TrailProfile({ trail }: { trail: GpxCatalogItem }) {
  const { elevationProfile: profile, distanceKm } = trail;
  const heightAt = (fraction: number) => {
    const position = Math.min(Math.max(fraction, 0), 1) * (profile.length - 1);
    const index = Math.min(Math.floor(position), profile.length - 2);
    return profile[index] + (profile[index + 1] - profile[index]) * (position - index);
  };
  const line = profile
    .map((value, index) => `${((index / (profile.length - 1)) * 100).toFixed(2)},${100 - value}`)
    .join(' ');

  return (
    <figure>
      <div className="relative h-[150px] sm:h-[220px]">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={`Profil elevasi jalur ${trail.via}: mulai ${formatMeters(trail.startEleM)} mdpl, titik tertinggi ${formatMeters(trail.maxEleM)} mdpl, sepanjang ${formatKm(distanceKm)}`}
          className="absolute inset-0 w-full h-full overflow-visible"
        >
          <polygon points={`0,100 ${line} 100,100`} className="fill-surface" />
          <polyline
            points={line}
            fill="none"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-alabaster"
          />
        </svg>
        {trailPosts(trail).map((post) => (
          <span
            key={`${post.name}-${post.km}`}
            aria-hidden="true"
            title={`${post.name}, ${formatMeters(post.eleM)} mdpl`}
            className="absolute w-2 h-2 -ml-1 -mb-1 rounded-full bg-obsidian border-2 border-alabaster"
            style={{
              left: `${Math.min((post.km / distanceKm) * 100, 100)}%`,
              bottom: `${heightAt(post.km / distanceKm)}%`,
            }}
          />
        ))}
      </div>
      <figcaption className="mt-3 flex justify-between gap-4 text-xs sm:text-sm text-slateMuted tabular-nums">
        <span>Awal, {formatMeters(trail.startEleM)} mdpl</span>
        <span className="text-right">
          {isTraverse(trail) ? 'Tertinggi' : 'Puncak'}, {formatMeters(trail.maxEleM)} mdpl
        </span>
      </figcaption>
    </figure>
  );
}
