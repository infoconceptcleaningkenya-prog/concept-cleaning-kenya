import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];

type Profile = {
  // Keep id available for existing customer-portal components; it mirrors user_id.
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  whatsapp_number: string | null;
  address: string | null;
  county: string | null;
  avatar_url: string | null;
  notes: string | null;
  // These optional fields are retained for compatibility with portal features
  // that may be populated by a dedicated loyalty workflow.
  membership_tier?: string;
  loyalty_points?: number;
  lifetime_spend?: number;
  total_bookings?: number;
  referral_code?: string | null;
};

type AuthCtx = {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  roles: AppRole[];
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isAgent: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const authRequest = useRef(0);

  const isAdmin = roles.includes("admin") || roles.includes("super_admin");
  const isSuperAdmin = roles.includes("super_admin");
  const isAgent = roles.includes("agent");

  const loadExtras = async (uid: string, requestId: number) => {
    try {
      const [profileResult, roleResult] = await Promise.all([
        supabase.from("website_customer_profiles").select("*").eq("user_id", uid).maybeSingle(),
        // Retain this read for the website's existing admin/agent route guards.
        // Customer profile data itself is never read from the ERP profiles table.
        supabase.from("user_roles").select("role").eq("user_id", uid),
      ]);
      if (roleResult.error) throw roleResult.error;
      if (requestId !== authRequest.current) return;
      const customerProfile = profileResult.error ? null : profileResult.data;
      setProfile(customerProfile
        ? ({ ...customerProfile, id: customerProfile.user_id } as Profile)
        : null);
      setRoles((roleResult.data ?? []).map((role) => role.role as AppRole));
    } catch {
      if (requestId !== authRequest.current) return;
      setProfile(null);
      setRoles([]);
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
        setRoles([]);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
      authRequest.current += 1;
      sub.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (!user) return;
    const requestId = ++authRequest.current;
    setLoading(true);
    await loadExtras(user.id, requestId);
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <Ctx.Provider value={{ user, session, profile, roles, isAdmin, isSuperAdmin, isAgent, loading, signOut, refreshProfile }}>
      {children}
    </Ctx.Provider>
  );
};

export const useAuth = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used within AuthProvider");
  return c;
};
