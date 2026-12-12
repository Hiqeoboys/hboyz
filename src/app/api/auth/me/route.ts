import { NextResponse } from 'next/server';
import {
  applySessionCookies,
  clearSessionCookies,
  isServerApiConfigured,
  serverApiFetch,
} from '@/lib/api/server';
import type { HiqeoUser, ProfileEntitlementRow } from '@/lib/api/types';

export async function GET() {
  if (!isServerApiConfigured()) {
    return NextResponse.json({ configured: false, user: null, profile: null });
  }

  const res = await serverApiFetch<{ profile?: (ProfileEntitlementRow & HiqeoUser) | null }>(
    '/v1/profiles/me',
  );

  if (!res.ok || !res.data?.profile) {
    const response = NextResponse.json({
      configured: true,
      user: null,
      profile: null,
    });
    if (res.status === 401) {
      clearSessionCookies(response);
    }
    return response;
  }

  const raw = res.data.profile;
  const user: HiqeoUser = {
    id: raw.id,
    email: raw.email ?? null,
    username: raw.username ?? null,
    full_name: raw.full_name ?? null,
    avatar_url: raw.avatar_url ?? null,
    role: raw.role ?? null,
  };
  const profile: ProfileEntitlementRow = {
    id: raw.id,
    username: raw.username ?? null,
    full_name: raw.full_name ?? null,
    avatar_url: raw.avatar_url ?? null,
    is_plus: Boolean(raw.is_plus),
    plus_plan_id: raw.plus_plan_id ?? null,
    plus_expires_at: raw.plus_expires_at ?? null,
  };

  const response = NextResponse.json({ configured: true, user, profile });
  if (res.refreshedTokens) {
    applySessionCookies(response, res.refreshedTokens);
  }
  return response;
}
