import { LEGAL_CONFIG } from '@/lib/legal-config';

const rawApkUrl = (process.env.NEXT_PUBLIC_ANDROID_APK_URL ?? '').trim();
const rawApkVersion = (process.env.NEXT_PUBLIC_ANDROID_APK_VERSION ?? '').trim() || 'v1.0';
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
  // shortcut: ukuran APK v1.0 ditulis tangan, perbarui bersama NEXT_PUBLIC_ANDROID_APK_VERSION.
  androidApkSize: '139,8 MB',
  contactEmail: (process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '').trim() || LEGAL_CONFIG.supportEmail,
  social: {
    instagram:
      (process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL ?? '').trim() ||
      'https://instagram.com/hiqeo.official',
    threads:
      (process.env.NEXT_PUBLIC_SOCIAL_THREADS_URL ?? '').trim() ||
      'https://www.threads.net/@hiqeo',
  },
} as const;
