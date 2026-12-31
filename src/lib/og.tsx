import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { PRISM } from '@/config/palette';

export const OG_SIZE = { width: 1200, height: 630 };

const asset = (path: string) => readFile(join(process.cwd(), path));

/** `profile` (0 sampai 100) digambar sebagai siluet punggungan di separuh bawah kartu. */
export async function renderOgImage({
  title,
  subtitle,
  profile,
}: {
  title: string;
  subtitle: string;
  profile: readonly number[];
}) {
  const [medium, extraBold, logo] = await Promise.all([
    asset('src/assets/fonts/plus_jakarta_sans_medium.ttf'),
    asset('src/assets/fonts/plus_jakarta_sans_extrabold.ttf'),
    asset('public/brand/logo_light_transparent.png'),
  ]);
  const ridge = profile
    .map((value, index) => `${((index / (profile.length - 1)) * 1200).toFixed(1)},${(250 - value * 2.2).toFixed(1)}`)
    .join(' ');

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: PRISM.background,
          color: PRISM.textPrimary,
          fontFamily: 'Jakarta',
        }}
      >
        <svg
          width="1200"
          height="260"
          viewBox="0 0 1200 260"
          style={{ position: 'absolute', left: 0, bottom: 0 }}
        >
          <polygon points={`0,260 ${ridge} 1200,260`} fill={PRISM.card} />
          <polyline points={ridge} fill="none" stroke={PRISM.primary} strokeWidth="4" />
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', padding: '64px 72px' }}>
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 34, fontWeight: 800 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:image/png;base64,${logo.toString('base64')}`}
              width={48}
              height={48}
              alt=""
              style={{ marginRight: 18 }}
            />
            Hiqeo
          </div>
          <div
            style={{
              display: 'flex',
              marginTop: 44,
              maxWidth: 1000,
              fontSize: 72,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: -2,
            }}
          >
            {title}
          </div>
          <div style={{ display: 'flex', marginTop: 20, fontSize: 32, color: PRISM.textSecondary }}>
            {subtitle}
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Jakarta', data: medium, weight: 500 },
        { name: 'Jakarta', data: extraBold, weight: 800 },
      ],
    },
  );
}
