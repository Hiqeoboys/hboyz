import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

function getResolvedPublicSupabaseConfig(): { url: string; key: string } {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getResolvedPublicSupabaseConfig();
  return (
    url.length > 0 &&
    key.length > 0 &&
    !url.includes('YOUR_PROJECT_REF') &&
    !key.includes('YOUR_SUPABASE')
  );
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    const { url, key } = getResolvedPublicSupabaseConfig();
    cachedClient = createBrowserClient(url, key);
  }
  return cachedClient;
}
