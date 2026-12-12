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
  const baseUrl = getPublicApiBaseUrl();
  if (!baseUrl) return '';
  const resolvedOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const cleanNext = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/langganan';
  const redirectTarget = `${resolvedOrigin}/auth/callback?next=${encodeURIComponent(cleanNext)}`;
  return `${baseUrl}/v1/auth/oauth/start?provider=${encodeURIComponent(provider)}&redirect_to=${encodeURIComponent(redirectTarget)}`;
}
