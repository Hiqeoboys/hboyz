'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type { HiqeoPlanId } from '@/data/hiqeo-content';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import {
  isProfilePlusActive,
  normalizePlusPlanId,
  type ProfileEntitlementRow,
} from '@/lib/supabase/types';

export type OAuthProvider = 'google' | 'apple';

interface AuthContextValue {
  user: User | null;
  profile: ProfileEntitlementRow | null;
  activePlanId: HiqeoPlanId;
  hasActivePlus: boolean;
  loading: boolean;
  errorMessage: string | null;
  supabaseReady: boolean;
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
  supabaseReady: false,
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
  const supabaseReady = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileEntitlementRow | null>(null);
  const [loading, setLoading] = useState<boolean>(supabaseReady);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalContext, setAuthModalContext] = useState<string | null>(null);
  const inFlightProfileUserIdRef = useRef<string | null>(null);
  const lastLoadedProfileUserIdRef = useRef<string | null>(null);

  const loadProfileForUser = useCallback(
    async (targetUser: User | null, options?: { force?: boolean }) => {
      if (!targetUser) {
        lastLoadedProfileUserIdRef.current = null;
        inFlightProfileUserIdRef.current = null;
        setProfile(null);
        return;
      }
      if (!options?.force && inFlightProfileUserIdRef.current === targetUser.id) {
        return;
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;
      inFlightProfileUserIdRef.current = targetUser.id;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, username, full_name, avatar_url, is_plus, plus_plan_id, plus_expires_at')
          .eq('id', targetUser.id)
          .maybeSingle();

        if (error) {
          setErrorMessage('Gagal memuat status langganan akun.');
          setProfile(null);
          return;
        }
        lastLoadedProfileUserIdRef.current = targetUser.id;
        setErrorMessage(null);
        setProfile((data as ProfileEntitlementRow | null) ?? null);
      } catch {
        setErrorMessage('Koneksi ke server akun bermasalah.');
        setProfile(null);
      } finally {
        if (inFlightProfileUserIdRef.current === targetUser.id) {
          inFlightProfileUserIdRef.current = null;
        }
      }
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      await loadProfileForUser(currentUser, { force: true });
    } catch {
      setErrorMessage('Tidak dapat memeriksa sesi akun.');
    } finally {
      setLoading(false);
    }
  }, [loadProfileForUser]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    void refreshProfile();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'TOKEN_REFRESHED') return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (
        event === 'INITIAL_SESSION' &&
        nextUser &&
        (lastLoadedProfileUserIdRef.current === nextUser.id ||
          inFlightProfileUserIdRef.current === nextUser.id)
      ) {
        return;
      }
      void loadProfileForUser(nextUser, {
        force: event === 'SIGNED_IN' || event === 'USER_UPDATED',
      });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForUser, refreshProfile]);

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
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        'Konfigurasi Supabase belum diisi pada file .env.local. Tambahkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY untuk mengaktifkan login.'
      );
      return;
    }

    setErrorMessage(null);
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
      window.location.pathname
    )}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });
    if (error) {
      setErrorMessage(error.message || 'Gagal membuka login OAuth.');
    }
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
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
        supabaseReady,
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
