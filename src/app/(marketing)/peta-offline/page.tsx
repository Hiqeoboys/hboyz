import type { Metadata } from 'next';
import { OfflineCatalogView } from '@/components/OfflineCatalogView';

export const metadata: Metadata = {
  title: 'Katalog 29 Peta Jalur Offline',
  description:
    'Daftar 29 jalur GPX gunung Indonesia di Hiqeo dengan batas unduhan Mapbox 250 km2, zoom 8-16, dan deteksi keluar jalur.',
};

export default function PetaOfflinePage() {
  return <OfflineCatalogView />;
}
