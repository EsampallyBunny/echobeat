import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthCtx = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  displayName: string | null;
  isAdmin: boolean;
  roleLoading: boolean;
  refreshProfile: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  user: null,
  session: null,
  loading: true,
  displayName: null,
  isAdmin: false,
  roleLoading: true,
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [roleLoading, setRoleLoading] = useState(true);

  // Guards against onAuthStateChange firing (e.g. TOKEN_REFRESHED) after unmount.
  const mountedRef = useRef(true);

  const loadProfile = async (uid: string, fallbackEmail?: string | null) => {
    const { data } = await supabase
      .from("profiles")
      .select("display_name, email")
      .eq("id", uid)
      .maybeSingle();
    if (data?.display_name) {
      setDisplayName(data.display_name);
    } else if (fallbackEmail) {
      setDisplayName(fallbackEmail.split("@")[0]);
    } else {
      setDisplayName(null);
    }
  };

  const loadRole = async (uid: string) => {
    setRoleLoading(true);
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", uid)
      .eq("role", "admin")
      .maybeSingle();
    setIsAdmin(!!data);
    setRoleLoading(false);
  };

 useEffect(() => {
  mountedRef.current = true;

  let appUrlListener: { remove: () => Promise<void> } | null = null;

  App.addListener("appUrlOpen", async ({ url }) => {
    if (!url.startsWith("com.echobeat.music://auth-callback")) return;

    try {
      await Browser.close();
    } catch {
      // Browser may already be closed.
    }

    const urlObj = new URL(url);
    const code = urlObj.searchParams.get("code");

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (error) {
        console.error("OAuth callback error:", error);
      }
    }
  }).then((handle) => {
    appUrlListener = handle;
  });

  // 1) Resolve the persisted session ASAP
  supabase.auth.getSession().then(async ({ data }) => {
    if (!mountedRef.current) return;

    const initialSession = data.session;
    setSession(initialSession);
    setUser(initialSession?.user ?? null);

    if (initialSession?.user) {
      await loadProfile(initialSession.user.id, initialSession.user.email);
      await loadRole(initialSession.user.id);
    } else {
      setDisplayName(null);
      setIsAdmin(false);
      setRoleLoading(false);
    }

    if (mountedRef.current) setLoading(false);
  });

  // 2) Stay in sync with Supabase auth
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, nextSession) => {
    if (!mountedRef.current) return;

    setSession(nextSession);
    setUser(nextSession?.user ?? null);
    setLoading(false);

    if (nextSession?.user) {
      const uid = nextSession.user.id;
      const email = nextSession.user.email;

      setTimeout(() => {
        if (!mountedRef.current) return;
        loadProfile(uid, email);
        loadRole(uid);
      }, 0);
    } else {
      setDisplayName(null);
      setIsAdmin(false);
      setRoleLoading(false);
    }
  });

  return () => {
    mountedRef.current = false;
    subscription.unsubscribe();

    if (appUrlListener) {
      appUrlListener.remove();
    }
  };
}, []);

  const refreshProfile = async () => {
    if (user) {
      await loadProfile(user.id, user.email);
      await loadRole(user.id);
    }
  };

  return (
    <Ctx.Provider value={{ user, session, loading, displayName, isAdmin, roleLoading, refreshProfile }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
