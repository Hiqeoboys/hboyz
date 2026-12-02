const rawApkUrl = (process.env.NEXT_PUBLIC_ANDROID_APK_URL ?? '').trim();
const rawApkVersion = (process.env.NEXT_PUBLIC_ANDROID_APK_VERSION ?? '').trim() || 'v2.1.0';
const minorMatch = rawApkVersion.match(/^v?\d+\.\d+/i);
const shortVersion = minorMatch
  ? minorMatch[0].startsWith('v')
    ? minorMatch[0]
    : `v${minorMatch[0]}`
  : rawApkVersion;

export const SITE_CONFIG = {
  androidApkUrl: rawApkUrl,
  androidApkVersion: rawApkVersion,
  androidReleaseBadge: `Rilis Publik Beta · ${shortVersion}`,
  androidMeta: `${rawApkVersion} · Android 8.0+ · arm64`,
  contactEmail: (process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '').trim() || 'halo@hiqeo.id',
  social: {
    instagram:
      (process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL ?? '').trim() ||
      'https://instagram.com/hiqeo.id',
    x: (process.env.NEXT_PUBLIC_SOCIAL_X_URL ?? '').trim() || 'https://x.com/hiqeo_id',
    linkedin:
      (process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN_URL ?? '').trim() ||
      'https://linkedin.com/company/hiqeo',
  },
} as const;
