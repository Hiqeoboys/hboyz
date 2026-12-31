import { notFound } from 'next/navigation';
import { formatList } from '@/lib/mountain-text';
import { findMountain, formatMeters, MOUNTAINS } from '@/lib/mountains';
import { OG_SIZE, renderOgImage } from '@/lib/og';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const alt = 'Nama, ketinggian, jalur, dan profil elevasi gunung';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return MOUNTAINS.map(({ slug }) => ({ slug }));
}

export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const mountain = findMountain((await params).slug);
  if (!mountain) notFound();

  return renderOgImage({
    title: mountain.name,
    subtitle: `${formatMeters(mountain.elevationM)} mdpl, jalur ${formatList(mountain.trails.map((trail) => trail.via))}`,
    profile: mountain.trails[0].elevationProfile,
  });
}
