import type { HiqeoPlanId } from '@/data/hiqeo-content';

export interface HiqeoUser {
  id: string;
  email: string | null;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: string | null;
}

export interface ProfileEntitlementRow {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  is_plus: boolean;
  plus_plan_id: string | null;
  plus_expires_at: string | null;
}

export function normalizePlusPlanId(planId: string | null | undefined): HiqeoPlanId {
  const normalized = (planId ?? '').trim().toLowerCase();
  if (normalized === 'trip_pass_3d' || normalized === 'trip3d' || normalized === 'starter') {
    return 'starter';
  }
  if (
    normalized === 'student_annual' ||
    normalized === 'mahasiswa' ||
    normalized === 'student' ||
    normalized === 'pelajar' ||
    normalized === 'plus_student'
  ) {
    return 'pelajar';
  }
  if (
    normalized === 'annual' ||
    normalized === 'tahunan' ||
    normalized === 'yearly' ||
    normalized === 'plus_annual' ||
    normalized === 'lifetime' ||
    normalized === 'founding' ||
    normalized === 'ultima'
  ) {
    return 'tahunan';
  }
  return 'free';
}

export function isLifetimePlanId(planId: string | null | undefined): boolean {
  const normalized = (planId ?? '').trim().toLowerCase();
  return normalized === 'lifetime' || normalized === 'founding' || normalized === 'ultima';
}

export function isProfilePlusActive(profile: ProfileEntitlementRow | null): boolean {
  if (!profile || !profile.is_plus) return false;
  if (!profile.plus_expires_at) return true;
  const expiresMs = Date.parse(profile.plus_expires_at);
  if (Number.isNaN(expiresMs)) return false;
  return expiresMs > Date.now();
}

export function formatIndonesianDate(isoString: string | null | undefined): string {
  if (!isoString) return 'Berlaku seumur hidup';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Status langganan aktif';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
