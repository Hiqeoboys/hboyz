import { JsonLd } from '@/components/JsonLd';
import { OfflineCatalogView } from '@/components/OfflineCatalogView';
import { GPX_CATALOG } from '@/data/gpx-catalog';
import { getPublicOfflineCatalogRoutes } from '@/lib/mountains-public';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 300;

const ROUTE_COUNT = GPX_CATALOG.length;

export const metadata = pageMetadata({
  title: `Peta Offline ${ROUTE_COUNT} Jalur Gunung di Indonesia`,
  description:
    `Jelajahi ${ROUTE_COUNT} jalur gunung Indonesia di globe 3D, lengkap dengan profil elevasi, jarak, dan perkiraan waktu naik, lalu simpan petanya di aplikasi Hiqeo.`,
  path: '/peta-offline',
});

export default async function PetaOfflinePage() {
  const routes = await getPublicOfflineCatalogRoutes();
  return (
    <main>
      <JsonLd crumbs={[{ name: 'Peta offline', path: '/peta-offline' }]} />
      <OfflineCatalogView routes={routes} />
    </main>
  );
}
