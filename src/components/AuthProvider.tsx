'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { HiqeoPlanId } from '@/data/hiqeo-content';
import { buildOAuthStartUrl, isApiConfigured } from '@/lib/api/client';
import {
  isProfilePlusActive,
  normalizePlusPlanId,
  type HiqeoUser,
  type ProfileEntitlementRow,
} from '@/lib/api/types';

export type OAuthProvider = 'google' | 'apple';

interface AuthContextValue {
  user: HiqeoUser | null;
  profile: ProfileEntitlementRow | null;
  activePlanId: HiqeoPlanId;
  hasActivePlus: boolean;
  loading: boolean;
  errorMessage: string | null;
  apiReady: boolean;
  authModalOpen: boolean;
  authModalContext: string | null;
  openAuthModal: (contextNote?: string) => void;
  closeAuthModal: () => void;
  signInWithProvider: (provider: OAuthProvider) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  activePlanId: 'free',
  hasActivePlus: false,
  loading: false,
  errorMessage: null,
  apiReady: false,
  authModalOpen: false,
  authModalContext: null,
  openAuthModal: () => {},
  closeAuthModal: () => {},
  signInWithProvider: async () => {},
  signOut: async () => {},
  refreshProfile: async () => {},
});

export function useHiqeoAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const apiReady = isApiConfigured();
  const [user, setUser] = useState<HiqeoUser | null>(null);
  const [profile, setProfile] = useState<ProfileEntitlementRow | null>(null);
  const [loading, setLoading] = useState<boolean>(apiReady);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalContext, setAuthModalContext] = useState<string | null>(null);

  const refreshProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) {
        setErrorMessage('Gagal memuat status langganan akun.');
        return;
      }
      const data = (await res.json()) as {
        configured?: boolean;
        user?: HiqeoUser | null;
        profile?: ProfileEntitlementRow | null;
      };
      setErrorMessage(null);
      setUser(data.user ?? null);
      setProfile(data.profile ?? null);
    } catch {
      setErrorMessage('Koneksi ke server akun bermasalah.');
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!apiReady) {
      setLoading(false);
      return;
    }
    void refreshProfile();
  }, [apiReady, refreshProfile]);

  const openAuthModal = useCallback((contextNote?: string) => {
    setErrorMessage(null);
    setAuthModalContext(contextNote ?? null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalContext(null);
  }, []);

  const signInWithProvider = useCallback(async (provider: OAuthProvider) => {
    const startUrl = buildOAuthStartUrl(provider, window.location.pathname);
    if (!startUrl) {
      setErrorMessage(
        'Konfigurasi API belum diisi pada file .env.local. Tambahkan NEXT_PUBLIC_API_BASE_URL untuk mengaktifkan login.',
      );
      return;
    }
    setErrorMessage(null);
    window.location.assign(startUrl);
  }, []);

  const signOut = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setProfile(null);
    setErrorMessage(null);
  }, []);

  const hasActivePlus = isProfilePlusActive(profile);
  const activePlanId: HiqeoPlanId = hasActivePlus
    ? normalizePlusPlanId(profile?.plus_plan_id)
    : 'free';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        activePlanId,
        hasActivePlus,
        loading,
        errorMessage,
        apiReady,
        authModalOpen,
        authModalContext,
        openAuthModal,
        closeAuthModal,
        signInWithProvider,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
