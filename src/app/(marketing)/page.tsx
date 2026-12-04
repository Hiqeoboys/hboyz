import { LandingExperience } from '@/components/LandingExperience';
import { MountainCatalogSection } from '@/components/home/MountainCatalogSection';
import { GPX_CATALOG } from '@/data/gpx-catalog';
import { getPublicMountainCatalog } from '@/lib/mountains-public';

export const revalidate = 300;

export default async function HomePage() {
  const catalog = await getPublicMountainCatalog();
  const trailCount =
    catalog.available && catalog.totalCount > 0
      ? catalog.totalCount
      : GPX_CATALOG.length;

  return (
    <main>
      <LandingExperience
        trailCount={trailCount}
        mountainCatalogSlot={<MountainCatalogSection catalog={catalog} />}
      />
    </main>
  );
}
