import { JsonLd } from '@/components/JsonLd';
import { LandingExperience } from '@/components/LandingExperience';
import { TopographicPreloader } from '@/components/TopographicPreloader';
import { HikerFaqSection } from '@/components/home/HikerFaqSection';
import { MountainCatalogSection } from '@/components/home/MountainCatalogSection';
import { PricingOverviewSection } from '@/components/home/PricingOverviewSection';
import { HIKER_FAQS } from '@/data/faq';
import { faqNode, MOBILE_APP } from '@/lib/jsonld';
import { getPublicMountainCatalog } from '@/lib/mountains-public';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Hiqeo: Aplikasi Navigasi Gunung Offline untuk Android',
  absoluteTitle: true,
  description:
    'Peta offline 37 jalur gunung Indonesia, rekam GPS, panduan kembali ke jalur, dan SOS ke 112 dan 115. Gratis untuk 1 peta offline di Android 8.0+.',
  path: '/',
});

export default async function HomePage() {
  const catalog = await getPublicMountainCatalog();

  return (
    <>
      <JsonLd nodes={[MOBILE_APP, faqNode('/', HIKER_FAQS)]} />
      <TopographicPreloader />
      <main>
        <LandingExperience>
          <MountainCatalogSection catalog={catalog} />
          <PricingOverviewSection />
          <HikerFaqSection faqs={HIKER_FAQS} />
        </LandingExperience>
      </main>
    </>
  );
}
