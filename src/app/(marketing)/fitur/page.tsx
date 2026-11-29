import type { Metadata } from 'next';
import { MountainExplorerSection } from '@/components/MountainExplorerSection';
import { SiteFooter } from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Fitur Utama 3D | Hiqeo',
  description:
    'Jelajahi lima modul keselamatan dan navigasi Hiqeo pada model topografi 3D Gunung Rinjani.',
};

export default function FiturPage() {
  return (
    <main className="min-h-screen bg-obsidian flex flex-col justify-between">
      <MountainExplorerSection />
      <SiteFooter />
    </main>
  );
}
