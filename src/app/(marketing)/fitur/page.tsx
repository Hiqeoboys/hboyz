import { TransitionLink } from '@/components/BlockTransitionProvider';
import { JsonLd } from '@/components/JsonLd';
import { MountainExplorerSection } from '@/components/MountainExplorerSection';
import { SiteFooter } from '@/components/SiteFooter';
import { MOUNTAIN_FEATURE_PINS } from '@/data/hiqeo-content';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Fitur Navigasi Gunung: Peta 3D, Rekam GPS, dan SOS',
  description:
    'Lima fitur Hiqeo untuk pendaki: peta offline dan 3D, cuaca per pos, estimasi waktu dan logistik, rekam GPS dengan panduan kembali, serta SOS 112 dan 115.',
  path: '/fitur',
});

export default function FiturPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <JsonLd crumbs={[{ name: 'Fitur', path: '/fitur' }]} />
      <div className="relative">
        <h1 className="px-6 pt-24 pb-4 lg:p-0 lg:absolute lg:left-16 lg:top-28 lg:z-20 lg:max-w-[320px] font-sans font-extrabold text-[28px] lg:text-[34px] leading-[1.1] tracking-[-0.03em] text-frost">
          Fitur navigasi gunung Hiqeo
        </h1>
        <MountainExplorerSection />
      </div>

      <section
        aria-labelledby="daftar-fitur-title"
        className="border-t border-white/[0.06] py-20 sm:py-24 px-6 lg:px-16"
      >
        <div className="max-w-[1120px] mx-auto">
          <h2
            id="daftar-fitur-title"
            className="max-w-[640px] font-sans font-extrabold text-[30px] sm:text-[42px] leading-[1.08] tracking-[-0.03em] text-frost"
          >
            Mana yang gratis, mana yang butuh Plus
          </h2>
          <p className="mt-3 max-w-[640px] text-sm sm:text-base text-slateMuted leading-relaxed">
            Fitur keselamatan selalu gratis. Hiqeo Plus menambah perencanaan sebelum naik dan
            peta offline tanpa batas.
          </p>

          <ul className="mt-10">
            {MOUNTAIN_FEATURE_PINS.map((feature) => (
              <li
                key={feature.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-10 py-8 border-t border-white/10"
              >
                <div className="lg:col-span-4">
                  <h3 className="font-sans font-bold text-xl leading-tight text-frost">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-alabaster">{feature.access}</p>
                </div>
                <div className="lg:col-span-8">
                  <p className="text-sm sm:text-base text-slateMuted leading-relaxed">
                    {feature.description}
                  </p>
                  <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3">
                    {feature.specs.map((spec) => (
                      <div key={spec.label}>
                        <dt className="text-xs text-slateMuted">{spec.label}</dt>
                        <dd className="mt-0.5 text-sm font-bold text-frost">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </li>
            ))}
          </ul>

          <div className="pt-8 border-t border-white/10 flex flex-wrap items-center gap-3">
            <TransitionLink
              href="/unduh"
              className="min-h-[48px] px-6 rounded-full bg-alabaster hover:bg-alabaster/90 text-ctaInk font-bold text-sm inline-flex items-center transition-colors"
            >
              Unduh Hiqeo untuk Android
            </TransitionLink>
            <TransitionLink
              href="/langganan"
              className="min-h-[48px] px-6 rounded-full border border-white/15 hover:border-white/35 text-frost font-semibold text-sm inline-flex items-center transition-colors"
            >
              Bandingkan Harga Paket
            </TransitionLink>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
