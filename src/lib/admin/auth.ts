import { cache } from 'react';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { AdminProfile, AdminRole, ProfileLite } from './types';

export class AdminAuthError extends Error {
  constructor(
    public readonly statusCode: 401 | 403 | 503,
    message: string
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
      supabase: SupabaseClient;
      user: User;
      profile: AdminProfile;
    };

export function isAdminRole(role: string | null | undefined): role is 'admin' | 'moderator' {
  return role === 'admin' || role === 'moderator';
}

export const getAdminAuthState = cache(async (): Promise<AdminAuthState> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { status: 'unconfigured' };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { status: 'unauthenticated' };
  }

  const { data: profileRow, error: profileError } = await supabase
    .from('profiles')
    .select('id, username, full_name, avatar_url, role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || !profileRow) {
    return {
      status: 'forbidden',
      userEmail: user.email ?? null,
      role: 'user',
    };
  }

  const rawRole = String(profileRow.role ?? 'user') as AdminRole;
  if (!isAdminRole(rawRole)) {
    return {
      status: 'forbidden',
      userEmail: user.email ?? null,
      role: rawRole,
    };
  }

  return {
    status: 'authorized',
    supabase,
    user,
    profile: {
      id: String(profileRow.id),
      username: (profileRow.username as string | null) ?? null,
      full_name: (profileRow.full_name as string | null) ?? null,
      avatar_url: (profileRow.avatar_url as string | null) ?? null,
      role: rawRole,
    },
  };
});

export const requireAdminPageSession = cache(
  async (): Promise<{
    supabase: SupabaseClient;
    user: User;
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
      supabase: state.supabase,
      user: state.user,
      profile: state.profile,
    };
  }
);

export async function requireAdminUser(
  allowedRoles: ReadonlyArray<'admin' | 'moderator'> = ['admin', 'moderator']
): Promise<{
  supabase: SupabaseClient;
  user: User;
  profile: AdminProfile;
}> {
  const state = await getAdminAuthState();
  if (state.status === 'unconfigured') {
    throw new AdminAuthError(503, 'Konfigurasi Supabase server belum lengkap.');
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
    supabase: state.supabase,
    user: state.user,
    profile: state.profile,
  };
}

export async function loadProfilesMap(
  supabase: SupabaseClient,
  ids: (string | null | undefined)[]
): Promise<Record<string, ProfileLite>> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id): id is string => Boolean(id && id.trim().length > 0)))
  );
  if (uniqueIds.length === 0) return {};

  const chunks: string[][] = [];
  for (let i = 0; i < uniqueIds.length; i += 50) {
    chunks.push(uniqueIds.slice(i, i + 50));
  }

  const results = await Promise.all(
    chunks.map((chunk) =>
      supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url, role')
        .in('id', chunk)
    )
  );

  const out: Record<string, ProfileLite> = {};
  for (const { data, error } of results) {
    if (error || !data) continue;
    for (const row of data) {
      out[String(row.id)] = {
        id: String(row.id),
        username: (row.username as string | null) ?? null,
        full_name: (row.full_name as string | null) ?? null,
        avatar_url: (row.avatar_url as string | null) ?? null,
        role: (row.role as string | null) ?? null,
      };
    }
  }
  return out;
}

export async function logAdminAudit(
  supabase: SupabaseClient,
  entry: {
    adminId: string;
    action: string;
    targetType: string;
    targetId: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  const { error } = await supabase.from('admin_audit_logs').insert({
    admin_id: entry.adminId,
    action: entry.action,
    target_type: entry.targetType,
    target_id: entry.targetId,
    metadata: entry.metadata ?? {},
  });
  if (error) {
    throw new Error(`Gagal menulis log audit: ${error.message}`);
  }
}
