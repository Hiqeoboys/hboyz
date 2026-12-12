import type { Metadata } from 'next';
import { OfflineCatalogView } from '@/components/OfflineCatalogView';
import { GPX_CATALOG } from '@/data/gpx-catalog';
import { getPublicOfflineCatalogRoutes } from '@/lib/mountains-public';

export const revalidate = 300;

const ROUTE_COUNT = GPX_CATALOG.length;

export const metadata: Metadata = {
  title: `Peta Offline Nusantara (${ROUTE_COUNT} Rute Gunung) | Hiqeo`,
  description: `Jelajahi ${ROUTE_COUNT} rute gunung Indonesia pada globe 3D interaktif Hiqeo lengkap dengan profil elevasi GPX, estimasi waktu naik, dan koordinat puncak untuk navigasi tanpa sinyal.`,
};

export default async function PetaOfflinePage() {
  const routes = await getPublicOfflineCatalogRoutes();
  return <OfflineCatalogView routes={routes} />;
}
