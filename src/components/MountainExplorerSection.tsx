'use client';

import dynamic from 'next/dynamic';

const MountainExplorer3D = dynamic(() => import('@/components/MountainExplorer3D'), {
  ssr: false,
  loading: () => (
    <section
      aria-label="Memuat peta topografi 3D Rinjani"
      className="w-full min-h-screen bg-obsidian flex items-center justify-center px-6"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="w-10 h-10 rounded-full border border-alpineTeal/40 border-t-alpineTeal animate-spin" />
        <p className="font-mono text-xs tracking-[0.14em] uppercase text-slateMuted">
          MEMUAT TOPOGRAFI 3D GUNUNG RINJANI...
        </p>
      </div>
    </section>
  ),
});

export function MountainExplorerSection() {
  return <MountainExplorer3D />;
}
