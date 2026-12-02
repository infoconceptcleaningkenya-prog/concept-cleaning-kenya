import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];
type Profile = {
  id: string; user_id: string; full_name: string | null; email: string | null;
  phone: string | null; whatsapp_number: string | null; address: string | null;
  county: string | null; avatar_url: string | null; notes: string | null;
  membership_tier?: string; loyalty_points?: number; lifetime_spend?: number;
  total_bookings?: number; referral_code?: string | null;
};
type AuthCtx = {
  user: User | null; session: Session | null; profile: Profile | null; roles: AppRole[];
  isAdmin: boolean; isSuperAdmin: boolean; isAgent: boolean; loading: boolean;
  authError: string | null; signOut: () => Promise<void>; refreshProfile: () => Promise<void>;
};
const Ctx = createContext<AuthCtx | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const authRequest = useRef(0);
  const isAdmin = roles.includes("admin") || roles.includes("super_admin");
  const isSuperAdmin = roles.includes("super_admin");
  const isAgent = roles.includes("agent");

  const loadExtras = async (uid: string, requestId: number) => {
    const [profileResult, roleResult] = await Promise.all([
      supabase.from("website_customer_profiles").select("*").eq("user_id", uid).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", uid),
    ]);
    if (requestId !== authRequest.current) return;
    const errors: string[] = [];
    if (profileResult.error) {
      errors.push("Customer profile could not be loaded. Please refresh and try again.");
    } else {
      const p = profileResult.data;
      setProfile(p ? ({ ...p, id: p.user_id } as Profile) : null);
    }
    if (roleResult.error) {
      errors.push("Account permissions could not be verified. Protected access has been disabled until this is resolved.");
      setRoles([]);
    } else {
      setRoles((roleResult.data ?? []).map((r) => r.role as AppRole));
    }
    setAuthError(errors.length ? errors.join(" ") : null);
  };

  useEffect(() => {
    let mounted = true;
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      const requestId = ++authRequest.current;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setProfile(null);
      setRoles([]);
      setAuthError(null);
      if (nextSession?.user) {
        setLoading(true);
        window.setTimeout(() => {
          if (!mounted || requestId !== authRequest.current) return;
          void loadExtras(nextSession.user.id, requestId)
            .catch(() => { if (requestId === authRequest.current) setAuthError("We could not load your account details. Please refresh the page."); })
            .finally(() => { if (requestId === authRequest.current) setLoading(false); });
        }, 0);
      } else {
        setProfile(null); setRoles([]); setLoading(false);
      }
    });
    return () => { mounted = false; authRequest.current += 1; sub.subscription.unsubscribe(); };
  }, []);

  const refreshProfile = async () => {
    if (!user) return;
    const requestId = ++authRequest.current;
    setLoading(true); setAuthError(null);
    try { await loadExtras(user.id, requestId); }
    catch {
      if (requestId === authRequest.current) {
        const message = "We could not refresh your account details. Please try again.";
        setAuthError(message); throw new Error(message);
      }
    } finally { if (requestId === authRequest.current) setLoading(false); }
  };
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };
  return <Ctx.Provider value={{ user, session, profile, roles, isAdmin, isSuperAdmin, isAgent, loading, authError, signOut, refreshProfile }}>{children}</Ctx.Provider>;
};
export const useAuth = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used within AuthProvider");
  return c;
};
