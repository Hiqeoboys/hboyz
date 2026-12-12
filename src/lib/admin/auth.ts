import { cache } from 'react';
import { redirect } from 'next/navigation';
import { isServerApiConfigured, serverApiFetch } from '@/lib/api/server';
import type { HiqeoUser } from '@/lib/api/types';
import type { AdminProfile, AdminRole, ProfileLite } from './types';

export class AdminAuthError extends Error {
  constructor(
    public readonly statusCode: 401 | 403 | 503,
    message: string,
  ) {
    super(message);
    this.name = 'AdminAuthError';
  }
}

export type AdminAuthState =
  | { status: 'unconfigured' }
  | { status: 'unauthenticated' }
  | { status: 'forbidden'; userEmail: string | null; role: string }
  | {
      status: 'authorized';
      user: HiqeoUser;
      profile: AdminProfile;
    };

export function isAdminRole(role: string | null | undefined): role is 'admin' | 'moderator' {
  return role === 'admin' || role === 'moderator';
}

export const getAdminAuthState = cache(async (): Promise<AdminAuthState> => {
  if (!isServerApiConfigured()) {
    return { status: 'unconfigured' };
  }

  const res = await serverApiFetch<{
    profile?: {
      id: string;
      email?: string | null;
      username?: string | null;
      full_name?: string | null;
      avatar_url?: string | null;
      role?: string | null;
    } | null;
  }>('/v1/profiles/me');

  if (res.status === 503) {
    return { status: 'unconfigured' };
  }
  if (!res.ok || !res.data?.profile) {
    return { status: 'unauthenticated' };
  }

  const profileRow = res.data.profile;
  const rawRole = String(profileRow.role ?? 'user') as AdminRole;
  const user: HiqeoUser = {
    id: String(profileRow.id),
    email: profileRow.email ?? null,
    username: profileRow.username ?? null,
    full_name: profileRow.full_name ?? null,
    avatar_url: profileRow.avatar_url ?? null,
    role: rawRole,
  };

  if (!isAdminRole(rawRole)) {
    return {
      status: 'forbidden',
      userEmail: user.email,
      role: rawRole,
    };
  }

  return {
    status: 'authorized',
    user,
    profile: {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      avatar_url: user.avatar_url,
      role: rawRole,
    },
  };
});

export const requireAdminPageSession = cache(
  async (): Promise<{
    user: HiqeoUser;
    profile: AdminProfile;
  } | null> => {
    const state = await getAdminAuthState();
    if (state.status === 'unauthenticated') {
      redirect('/admin/login');
    }
    if (state.status !== 'authorized') {
      return null;
    }
    return {
      user: state.user,
      profile: state.profile,
    };
  },
);

export async function requireAdminUser(
  allowedRoles: ReadonlyArray<'admin' | 'moderator'> = ['admin', 'moderator'],
): Promise<{
  user: HiqeoUser;
  profile: AdminProfile;
}> {
  const state = await getAdminAuthState();
  if (state.status === 'unconfigured') {
    throw new AdminAuthError(503, 'Konfigurasi HIQEO_API_BASE_URL server belum lengkap.');
  }
  if (state.status === 'unauthenticated') {
    throw new AdminAuthError(401, 'Sesi autentikasi admin tidak ditemukan.');
  }
  if (
    state.status === 'forbidden' ||
    !allowedRoles.includes(state.profile.role as 'admin' | 'moderator')
  ) {
    throw new AdminAuthError(403, 'Akses ditolak: peran akun tidak memiliki izin yang diperlukan.');
  }
  return {
    user: state.user,
    profile: state.profile,
  };
}

export async function loadProfilesMap(
  ids: (string | null | undefined)[],
): Promise<Record<string, ProfileLite>> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id): id is string => Boolean(id && id.trim().length > 0))),
  );
  if (uniqueIds.length === 0) return {};

  const chunks: string[][] = [];
  for (let i = 0; i < uniqueIds.length; i += 50) {
    chunks.push(uniqueIds.slice(i, i + 50));
  }

  const results = await Promise.all(
    chunks.map((chunk) =>
      serverApiFetch<{ profiles?: Array<Record<string, unknown>> }>('/v1/profiles/batch', {
        method: 'POST',
        body: JSON.stringify({ userIds: chunk }),
      }),
    ),
  );

  const out: Record<string, ProfileLite> = {};
  for (const res of results) {
    if (!res.ok || !res.data?.profiles) continue;
    for (const row of res.data.profiles) {
      const id = String(row.id ?? '');
      if (!id) continue;
      out[id] = {
        id,
        username: (row.username as string | null) ?? null,
        full_name: (row.full_name as string | null) ?? null,
        avatar_url: (row.avatar_url as string | null) ?? null,
        role: (row.role as string | null) ?? null,
      };
    }
  }
  return out;
}
