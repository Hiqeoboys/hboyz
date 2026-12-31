import { findMountain, MOUNTAINS, TRAILS } from '@/lib/mountains';
import { OG_SIZE, renderOgImage } from '@/lib/og';

export const dynamic = 'force-static';
export const alt = 'Hiqeo, aplikasi navigasi gunung offline';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function OpengraphImage() {
  return renderOgImage({
    title: 'Navigasi gunung offline untuk Android',
    subtitle: `Peta ${TRAILS.length} jalur di ${MOUNTAINS.length} gunung Indonesia`,
    profile: findMountain('rinjani')?.trails[0].elevationProfile ?? [0, 100],
  });
}
