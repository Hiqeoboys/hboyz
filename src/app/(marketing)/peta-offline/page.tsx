import type { Metadata } from 'next';
import { OfflineCatalogView } from '@/components/OfflineCatalogView';
import { GPX_CATALOG } from '@/data/gpx-catalog';
import { getPublicOfflineCatalogRoutes } from '@/lib/mountains-public';

export const revalidate = 300;

const ROUTE_COUNT = GPX_CATALOG.length;

export const metadata: Metadata = {
  title: `Katalog ${ROUTE_COUNT} Peta Jalur Offline`,
  description: `Daftar ${ROUTE_COUNT} jalur GPX gunung Indonesia di Hiqeo dengan batas unduhan Mapbox 250 km2, zoom 8-16, dan deteksi keluar jalur.`,
};

export default async function PetaOfflinePage() {
  const routes = await getPublicOfflineCatalogRoutes();
  return <OfflineCatalogView routes={routes} />;
}
