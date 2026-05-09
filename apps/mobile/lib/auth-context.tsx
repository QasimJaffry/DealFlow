import type { Session } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";

type AuthContextValue = {
  session: Session | null;
  loading: boolean;
  demoMode: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (
    email: string,
    password: string,
    fullName?: string,
  ) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const PREVIEW_AUTH_KEY = "dealflow_preview_auth_v1";

function buildPreviewSession(email: string, fullName?: string): Session {
  const now = new Date().toISOString();
  return {
    access_token: `preview-token-${Date.now()}`,
    refresh_token: `preview-refresh-${Date.now()}`,
    token_type: "bearer",
    expires_in: 60 * 60 * 24 * 365,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365,
    user: {
      id: `preview-${email.toLowerCase()}`,
      aud: "authenticated",
      role: "authenticated",
      email,
      email_confirmed_at: now,
      phone: "",
      confirmed_at: now,
      app_metadata: {},
      user_metadata: { full_name: fullName ?? "" },
      identities: [],
      created_at: now,
      updated_at: now,
      is_anonymous: false,
    },
  } as Session;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const demoMode = isOfflineDemo();
  const supabase = getSupabase();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (demoMode) {
      let cancelled = false;
      void AsyncStorage.getItem(PREVIEW_AUTH_KEY).then((value) => {
        if (cancelled) return;
        if (!value) {
          setSession(null);
          setLoading(false);
          return;
        }
        try {
          const parsed = JSON.parse(value) as { email: string; fullName?: string };
          setSession(buildPreviewSession(parsed.email, parsed.fullName));
        } catch {
          setSession(null);
        } finally {
          setLoading(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    if (!supabase) {
      setSession(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    void supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (!cancelled) {
        setSession(s);
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [demoMode, supabase]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (demoMode) {
        if (!email || password.length < 8) {
          return { error: new Error("Use a valid email and password.") };
        }
        await AsyncStorage.setItem(PREVIEW_AUTH_KEY, JSON.stringify({ email }));
        setSession(buildPreviewSession(email));
        return { error: null };
      }
      if (!supabase) return { error: new Error("Supabase not configured") };
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error: error as Error | null };
    },
    [demoMode, supabase],
  );

  const signUp = useCallback(
    async (email: string, password: string, fullName?: string) => {
      if (demoMode) {
        if (!email || password.length < 8) {
          return { error: new Error("Use a valid email and password.") };
        }
        await AsyncStorage.setItem(
          PREVIEW_AUTH_KEY,
          JSON.stringify({ email, fullName: fullName ?? "" }),
        );
        setSession(buildPreviewSession(email, fullName));
        return { error: null };
      }
      if (!supabase) return { error: new Error("Supabase not configured") };
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName ?? "" } },
      });
      return { error: error as Error | null };
    },
    [demoMode, supabase],
  );

  const signOut = useCallback(async () => {
    if (demoMode) {
      await AsyncStorage.removeItem(PREVIEW_AUTH_KEY);
      setSession(null);
      return;
    }
    if (!supabase) return;
    await supabase.auth.signOut();
  }, [demoMode, supabase]);

  const value = useMemo(
    () => ({
      session,
      loading,
      demoMode,
      signIn,
      signUp,
      signOut,
    }),
    [session, loading, demoMode, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
