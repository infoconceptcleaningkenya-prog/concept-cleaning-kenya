import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type Profile = {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  county: string | null;
  avatar_url: string | null;
  membership_tier: string;
  loyalty_points: number;
  lifetime_spend: number;
  total_bookings: number;
  referral_code: string | null;
};

type AuthCtx = {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const authRequest = useRef(0);

  const loadExtras = async (uid: string, requestId: number) => {
    try {
      const [{ data: p, error: profileError }, { data: roles, error: roleError }] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", uid).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", uid),
      ]);

      if (profileError) throw profileError;
      if (roleError) throw roleError;
      if (requestId !== authRequest.current) return;

      setProfile(p as Profile | null);
      setIsAdmin((roles ?? []).some((role) => role.role === "admin"));
    } catch {
      if (requestId !== authRequest.current) return;
      setProfile(null);
      setIsAdmin(false);
    } finally {
      if (requestId === authRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      const requestId = ++authRequest.current;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user) {
        setLoading(true);
        window.setTimeout(() => {
          if (mounted) void loadExtras(nextSession.user.id, requestId);
        }, 0);
      } else {
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
      }
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      const requestId = ++authRequest.current;
      const currentSession = error ? null : data.session;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user) {
        setLoading(true);
        void loadExtras(currentSession.user.id, requestId);
      } else {
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      authRequest.current += 1;
      sub.subscription.unsubscribe();
    };
  }, []);

  return (
    <Ctx.Provider
      value={{
        user,
        session,
        profile,
        isAdmin,
        loading,
        signOut: async () => {
          const { error } = await supabase.auth.signOut();
          if (error) throw error;
        },
        refreshProfile: async () => {
          if (user) {
            const requestId = ++authRequest.current;
            setLoading(true);
            await loadExtras(user.id, requestId);
          }
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
};

export const useAuth = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used within AuthProvider");
  return c;
};
