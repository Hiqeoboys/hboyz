export function getPublicApiBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!raw || raw.includes('YOUR_')) return '';
  return raw;
}

export function isApiConfigured(): boolean {
  return getPublicApiBaseUrl().length > 0;
}

export function buildOAuthStartUrl(
  provider: 'google' | 'apple',
  nextPath = '/langganan',
  origin?: string,
): string {
  const cleanNext = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/langganan';
  const baseUrl = getPublicApiBaseUrl();
  if (!baseUrl) {
    // Fall back to runtime Next.js BFF redirect route when only HIQEO_API_BASE_URL is set at runtime.
    return `/api/auth/oauth/start?provider=${encodeURIComponent(provider)}&next=${encodeURIComponent(cleanNext)}`;
  }
  const resolvedOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const redirectTarget = `${resolvedOrigin}/auth/callback?next=${encodeURIComponent(cleanNext)}`;
  return `${baseUrl}/v1/auth/oauth/start?provider=${encodeURIComponent(provider)}&redirect_to=${encodeURIComponent(redirectTarget)}`;
}
