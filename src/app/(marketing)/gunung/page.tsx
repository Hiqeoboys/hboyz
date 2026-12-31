import { TransitionLink } from '@/components/BlockTransitionProvider';
import { JsonLd } from '@/components/JsonLd';
import { SiteFooter } from '@/components/SiteFooter';
import { LegalTable } from '@/components/legal/LegalPrimitives';
import { WALKING_TIME_RULE } from '@/lib/mountain-text';
import { formatKm, formatMeters, formatWalkingTime, MOUNTAINS, TRAILS } from '@/lib/mountains';
import { pageMetadata } from '@/lib/seo';

const REGIONS = [...new Set(MOUNTAINS.map((mountain) => mountain.region))]
  .map((region) => ({
    region,
    mountains: MOUNTAINS.filter((mountain) => mountain.region === region).sort(
      (a, b) => b.elevationM - a.elevationM,
    ),
  }))
  .sort((a, b) => b.mountains.length - a.mountains.length);

const REGION_LABELS: Readonly<Record<string, string>> = { 'Bali & Nusra': 'Bali dan Nusa Tenggara' };

const HIGHEST = [...MOUNTAINS].sort((a, b) => b.elevationM - a.elevationM)[0];

export const metadata = pageMetadata({
  title: `Daftar ${MOUNTAINS.length} Gunung dan ${TRAILS.length} Jalur Pendakian`,
  description: `Bandingkan ketinggian, jarak, tanjakan, dan perkiraan waktu jalan ${TRAILS.length} jalur pendakian di ${MOUNTAINS.length} gunung Indonesia, dari Aceh sampai Maluku.`,
  path: '/gunung',
});

export default function GunungPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <JsonLd crumbs={[{ name: 'Daftar gunung', path: '/gunung' }]} />
      <div className="w-full max-w-[1120px] mx-auto px-5 sm:px-8 pt-28 pb-20 sm:pt-32 sm:pb-24">
        <header className="max-w-[720px]">
          <h1 className="font-sans font-extrabold text-[34px] sm:text-[50px] leading-[1.06] tracking-[-0.03em] text-frost">
            {MOUNTAINS.length} gunung, {TRAILS.length} jalur pendakian
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slateMuted leading-relaxed">
            Semua jalur di daftar ini bisa disimpan sebagai peta offline di aplikasi Hiqeo. Yang
            tertinggi adalah {HIGHEST.name} di {HIGHEST.provinces[0]}, {formatMeters(HIGHEST.elevationM)}{' '}
            mdpl. Buka nama gunungnya untuk melihat pos, profil elevasi, tiket, dan syarat
            pendakian setiap jalur.
          </p>
        </header>

        {REGIONS.map(({ region, mountains }) => (
          <section key={region} aria-labelledby={`wilayah-${region}`} className="mt-14">
            <h2
              id={`wilayah-${region}`}
              className="mb-4 font-sans font-bold text-2xl tracking-tight text-frost"
            >
              {REGION_LABELS[region] ?? region}
            </h2>
            <LegalTable
              caption={`Jalur pendakian di ${REGION_LABELS[region] ?? region}`}
              headers={['Gunung', 'Jalur', 'Provinsi', 'Ketinggian', 'Jarak', 'Tanjakan', 'Waktu jalan']}
              minWidthClass="min-w-[860px]"
              rows={mountains.flatMap((mountain) =>
                mountain.trails.map((trail) => [
                  <TransitionLink
                    key={trail.id}
                    href={`/gunung/${mountain.slug}`}
                    className="underline underline-offset-4 decoration-white/30 hover:decoration-frost"
                  >
                    {mountain.name}
                  </TransitionLink>,
                  trail.via,
                  trail.province,
                  `${formatMeters(mountain.elevationM)} mdpl`,
                  formatKm(trail.distanceKm),
                  `${formatMeters(trail.gainM)} m`,
                  formatWalkingTime(trail.estAscentMin),
                ]),
              )}
            />
          </section>
        ))}

        <p className="mt-10 max-w-[720px] text-sm text-slateMuted leading-relaxed">
          Jarak dan tanjakan berasal dari rekaman GPX setiap jalur. {WALKING_TIME_RULE}
        </p>
      </div>

      <SiteFooter />
    </main>
  );
}
