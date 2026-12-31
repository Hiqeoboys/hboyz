import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TransitionLink } from '@/components/BlockTransitionProvider';
import { SiteFooter } from '@/components/SiteFooter';
import { JsonLd } from '@/components/JsonLd';
import { TrailLiveInfo, TrailRestriction } from '@/components/TrailLiveInfo';
import { TrailProfile } from '@/components/TrailProfile';
import { LegalTable } from '@/components/legal/LegalPrimitives';
import { faqNode, mountainNode } from '@/lib/jsonld';
import { formatList, mountainFaqs, mountainSummary, WALKING_TIME_RULE } from '@/lib/mountain-text';
import {
  findMountain,
  formatKm,
  formatMeters,
  formatWalkingTime,
  isTraverse,
  MOUNTAINS,
  trailPosts,
} from '@/lib/mountains';
import { getLiveTrailInfo } from '@/lib/mountains-public';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;
export const dynamicParams = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return MOUNTAINS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const mountain = findMountain((await params).slug);
  if (!mountain) return {};

  const { name, elevationM, trails, provinces, slug } = mountain;
  const height = `${formatMeters(elevationM)} mdpl`;
  return pageMetadata({
    title:
      trails.length > 1
        ? `${name} ${height}: ${trails.length} Jalur, Jarak, dan Pos`
        : `${name} ${height}: Jalur ${trails[0].via} dan Pos`,
    description: `Jalur ${name} via ${formatList(trails.map((trail) => trail.via))}, ${formatList(provinces)}: jarak, tanjakan, elevasi tiap pos, perkiraan waktu, tiket, dan syarat pendakian.`,
    path: `/gunung/${slug}`,
    defaultImage: false,
  });
}

export default async function MountainPage({ params }: PageProps) {
  const mountain = findMountain((await params).slug);
  if (!mountain) notFound();

  const { name, elevationM, elevationSource, provinces, region, trails } = mountain;
  const live = await getLiveTrailInfo();
  const faqs = mountainFaqs(mountain);
  const nearby = MOUNTAINS.filter((item) => item.region === region && item.slug !== mountain.slug)
    .sort((a, b) => Math.abs(a.elevationM - elevationM) - Math.abs(b.elevationM - elevationM))
    .slice(0, 6);

  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <JsonLd
        crumbs={[
          { name: 'Daftar gunung', path: '/gunung' },
          { name, path: `/gunung/${mountain.slug}` },
        ]}
        nodes={[mountainNode(mountain), faqNode(`/gunung/${mountain.slug}`, faqs)]}
      />
      <div className="w-full max-w-[1120px] mx-auto px-5 sm:px-8 pt-24 pb-20 sm:pt-28 sm:pb-24">
        <nav aria-label="Remah roti" className="text-sm text-slateMuted">
          <ol className="flex flex-wrap items-center gap-x-2">
            <li>
              <TransitionLink
                href="/gunung"
                className="min-h-[44px] inline-flex items-center underline underline-offset-4 decoration-white/30 hover:text-frost transition-colors"
              >
                Daftar gunung
              </TransitionLink>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{name}</li>
          </ol>
        </nav>

        <header className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-x-12 gap-y-6">
          <h1 className="lg:col-span-6 font-sans font-extrabold tracking-[-0.03em] text-frost">
            <span className="block text-[36px] sm:text-[52px] leading-[1.04]">{name}</span>{' '}
            <span className="block mt-2 text-xl sm:text-2xl tracking-tight text-slateMuted tabular-nums">
              {formatMeters(elevationM)} mdpl, {formatList(provinces)}
            </span>
          </h1>
          <p className="lg:col-span-6 lg:pt-3 text-[15px] sm:text-base text-slateMuted leading-relaxed">
            {mountainSummary(mountain)}
          </p>
        </header>

        {trails.map((trail) => {
          const info = live.get(trail.id);
          return info && <TrailRestriction key={trail.id} via={trail.via} info={info} />;
        })}

        <section aria-labelledby="data-jalur-title" className="mt-14">
          <h2 id="data-jalur-title" className="font-sans font-bold text-2xl tracking-tight text-frost">
            {trails.length > 1 ? `Perbandingan jalur ${name}` : `Data jalur ${name}`}
          </h2>
          <div className="mt-4">
            <LegalTable
              caption={`Data jalur pendakian ${name}`}
              headers={['Jalur', 'Jarak', 'Total tanjakan', 'Titik awal', 'Waktu jalan']}
              rows={trails.map((trail) => [
                <a
                  key={trail.id}
                  href={`#${trail.id}`}
                  className="underline underline-offset-4 decoration-white/30 hover:decoration-frost"
                >
                  {trail.via}
                </a>,
                `${formatKm(trail.distanceKm)}${isTraverse(trail) ? ' (lintas)' : ''}`,
                `${formatMeters(trail.gainM)} m`,
                `${formatMeters(trail.startEleM)} mdpl`,
                formatWalkingTime(trail.estAscentMin),
              ])}
            />
          </div>
          <p className="mt-4 max-w-[720px] text-sm text-slateMuted leading-relaxed">
            Jarak dan tanjakan berasal dari rekaman GPX. {WALKING_TIME_RULE}
            {elevationSource && (
              <>
                {' '}
                Ketinggian puncak mengikuti{' '}
                <a
                  href={elevationSource}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-frost underline underline-offset-4"
                >
                  Wikipedia Indonesia
                </a>
                .
              </>
            )}
          </p>
        </section>

        {trails.map((trail) => {
          const posts = trailPosts(trail);
          const info = live.get(trail.id);
          return (
            <section
              key={trail.id}
              id={trail.id}
              aria-labelledby={`${trail.id}-title`}
              className="mt-16 pt-10 border-t border-white/10 scroll-mt-20"
            >
              <h2
                id={`${trail.id}-title`}
                className="font-sans font-extrabold text-[26px] sm:text-[34px] leading-tight tracking-[-0.025em] text-frost"
              >
                Jalur {trail.via}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slateMuted">
                {formatKm(trail.distanceKm)}, tanjakan {formatMeters(trail.gainM)} m, sekitar{' '}
                {formatWalkingTime(trail.estAscentMin)} jalan
                {isTraverse(trail) ? ' untuk seluruh lintasan' : ''}
              </p>

              <div className="mt-8">
                <TrailProfile trail={trail} />
              </div>

              <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className={info ? 'lg:col-span-7' : 'lg:col-span-12'}>
                  <h3 className="mb-3 text-lg font-bold text-frost">
                    {posts.length > 1 ? 'Pos dan ketinggiannya' : 'Titik yang tercatat'}
                  </h3>
                  <LegalTable
                    caption={`Pos di jalur ${trail.via}, ${name}`}
                    headers={['Pos', 'Jarak dari awal', 'Ketinggian']}
                    minWidthClass="min-w-0"
                    rows={posts.map((post) => [
                      post.name,
                      formatKm(post.km),
                      <span key={post.km} className="whitespace-nowrap">
                        {formatMeters(post.eleM)} mdpl
                      </span>,
                    ])}
                  />
                </div>
                {info && (
                  <div className="lg:col-span-5 lg:mt-10">
                    <TrailLiveInfo info={info} />
                  </div>
                )}
              </div>
            </section>
          );
        })}

        <section aria-labelledby="faq-title" className="mt-16 pt-10 border-t border-white/10">
          <h2 id="faq-title" className="font-sans font-bold text-2xl tracking-tight text-frost">
            Pertanyaan tentang {name}
          </h2>
          <div className="mt-6 max-w-[760px] space-y-7">
            {faqs.map((faq) => (
              <div key={faq.id}>
                <h3 className="text-base font-bold text-frost">{faq.question}</h3>
                <p className="mt-1.5 text-sm sm:text-[15px] text-slateMuted leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="bawa-peta-title"
          className="mt-16 rounded-[24px] bg-card p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="max-w-[560px]">
            <h2 id="bawa-peta-title" className="font-sans font-bold text-2xl tracking-tight text-frost">
              Bawa peta {name} tanpa sinyal
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slateMuted leading-relaxed">
              Pasang Hiqeo, cari {name} di tab Peta, lalu unduh petanya sebelum berangkat. Akun
              gratis bisa menyimpan 1 peta aktif.
            </p>
          </div>
          <TransitionLink
            href="/unduh"
            className="shrink-0 min-h-[52px] px-7 rounded-full bg-alabaster hover:bg-alabaster/90 text-ctaInk font-bold text-[15px] inline-flex items-center justify-center transition-colors"
          >
            Unduh Hiqeo untuk Android
          </TransitionLink>
        </section>

        <nav aria-labelledby="gunung-lain-title" className="mt-16">
          <h2 id="gunung-lain-title" className="text-lg font-bold text-frost">
            {nearby.length > 0 ? 'Gunung lain di wilayah ini' : 'Gunung lain'}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-8">
            {nearby.map((item) => (
              <li key={item.slug}>
                <TransitionLink
                  href={`/gunung/${item.slug}`}
                  className="min-h-[44px] inline-flex items-center text-sm text-frost underline underline-offset-4 decoration-white/30 hover:decoration-frost"
                >
                  {item.name}
                </TransitionLink>
              </li>
            ))}
            <li>
              <TransitionLink
                href="/gunung"
                className="min-h-[44px] inline-flex items-center text-sm text-slateMuted underline underline-offset-4 decoration-white/30 hover:text-frost"
              >
                Semua gunung
              </TransitionLink>
            </li>
          </ul>
        </nav>
      </div>

      <SiteFooter />
    </main>
  );
}
