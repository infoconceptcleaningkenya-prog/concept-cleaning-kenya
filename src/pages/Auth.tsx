import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Mail, Lock, User, Phone, ArrowRight, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import PageHead from "@/components/PageHead";

const AUTH_RETURN_KEY = "concept-auth-return-to";
type AuthMode = "login" | "signup" | "reset" | "update-password";
const safeReturnPath = (path: string | null) => path?.startsWith("/") && !path.startsWith("//") ? path : null;

const Auth = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const initialMode = params.get("mode");
  const [mode, setMode] = useState<AuthMode>(initialMode === "signup" || initialMode === "reset" || initialMode === "update-password" ? initialMode : "login");
  const [loading, setLoading] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [resetSentEmail, setResetSentEmail] = useState("");
  const [recoveryError, setRecoveryError] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", full_name: "", phone: "" });

  useEffect(() => {
    if (mode === "update-password" && !authLoading && !user) setRecoveryError(true);
  }, [mode, user, authLoading]);
  useEffect(() => {
    if (!user || mode === "update-password" || mode === "reset") return;
    const target = safeReturnPath(sessionStorage.getItem(AUTH_RETURN_KEY)) ?? safeReturnPath(params.get("next")) ?? "/portal";
    sessionStorage.removeItem(AUTH_RETURN_KEY);
    navigate(target, { replace: true });
  }, [user, navigate, params, mode]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try {
      const returnPath = safeReturnPath(params.get("next")) ?? "/portal";
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(form.email.trim(), { redirectTo: `${window.location.origin}/auth?mode=update-password` });
        if (error) throw error;
        setResetSentEmail(form.email.trim());
        toast.success("Password reset link sent. Check your email.");
        return;
      }
      if (mode === "update-password") {
        if (!user) throw new Error("This password reset link is invalid or has expired. Request a new link.");
        const { error } = await supabase.auth.updateUser({ password: form.password });
        if (error) throw error;
        toast.success("Password updated. Please sign in with your new password.");
        await supabase.auth.signOut();
        setMode("login"); setForm((v) => ({ ...v, password: "" }));
        navigate("/auth", { replace: true });
        return;
      }
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: form.email.trim(), password: form.password,
          options: { emailRedirectTo: `${window.location.origin}/auth?next=${encodeURIComponent(returnPath)}`, data: { full_name: form.full_name.trim(), phone: form.phone.trim() } },
        });
        if (error) throw error;
        if (data.session) {
          sessionStorage.setItem(AUTH_RETURN_KEY, returnPath);
          toast.success("Your account has been created.");
        } else {
          sessionStorage.removeItem(AUTH_RETURN_KEY);
          setConfirmationEmail(form.email.trim());
          toast.success("Registration received. Confirm your email before signing in.");
        }
      } else {
        sessionStorage.setItem(AUTH_RETURN_KEY, returnPath);
        const { error } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
        if (error) throw error;
        toast.success("Welcome back");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Authentication failed. Please try again.");
    } finally { setLoading(false); }
  };

  const google = async () => {
    setLoading(true);
    const target = safeReturnPath(params.get("next")) ?? "/portal";
    sessionStorage.setItem(AUTH_RETURN_KEY, target);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth?next=${encodeURIComponent(target)}` },
    });
    if (error) { toast.error(error.message || "Google sign-in failed"); sessionStorage.removeItem(AUTH_RETURN_KEY); setLoading(false); }
  };

  const resendConfirmation = async () => {
    if (!confirmationEmail) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: confirmationEmail });
      if (error) throw error;
      toast.success("A new confirmation email has been sent.");
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Unable to resend confirmation email."); }
    finally { setLoading(false); }
  };

  const heading = mode === "signup" ? "Join the Family" : mode === "reset" ? "Reset your password" : mode === "update-password" ? "Choose a new password" : "Welcome Back";
  const description = mode === "signup" ? "Create your premium member account" : mode === "reset" ? "We’ll email you a secure password reset link" : mode === "update-password" ? "Set a new password for your account" : "Sign in to your member portal";

  return <>
    <PageHead title={`${heading} — Concept Cleaning`} description="Secure customer portal for Concept Cleaning Services clients." />
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-cream to-background px-4 py-24">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-6"><div className="w-11 h-11 rounded-full bg-primary flex items-center justify-center"><Sparkles className="w-5 h-5 text-gold" /></div><div className="text-left leading-none"><p className="font-display font-bold text-primary">Concept</p><p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Cleaning Co.</p></div></Link>
          <h1 className="font-display text-3xl font-bold text-primary">{heading}</h1><p className="text-sm text-muted-foreground mt-2">{description}</p>
        </div>
        <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-card">
          {recoveryError && mode === "update-password" && <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /><span>This password reset link is invalid or has expired. Request a new password reset email.</span></div>}
          {confirmationEmail && <div role="status" className="mb-4 rounded-xl border border-border bg-muted/40 p-4 text-sm"><p className="font-semibold">Confirm your email address</p><p className="text-muted-foreground mt-1">We sent an account confirmation message to {confirmationEmail}.</p><Button type="button" variant="outline" size="sm" className="mt-3" onClick={resendConfirmation} disabled={loading}>Resend confirmation email</Button></div>}
          {resetSentEmail && mode === "reset" && <div role="status" className="mb-4 rounded-xl border border-border bg-muted/40 p-4 text-sm"><p className="font-semibold">Check your inbox</p><p className="text-muted-foreground mt-1">If an account exists for {resetSentEmail}, a password reset link has been sent.</p></div>}
          {(mode === "login" || mode === "signup") && <>
            <Button variant="outline" className="w-full mb-4 rounded-full" onClick={google} disabled={loading}>
              <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.24 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z"/></svg>
              {mode === "signup" ? "Sign up with Google" : "Sign in with Google"}
            </Button>
            <div className="relative my-4"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div><div className="relative flex justify-center text-xs uppercase tracking-widest"><span className="bg-card px-2 text-muted-foreground">or</span></div></div>
          </>}
          {!(recoveryError && mode === "update-password") && <form onSubmit={submit} className="space-y-3">
            {mode === "signup" && <>
              <div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input className="pl-10 rounded-full h-11" placeholder="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required /></div>
              <div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input className="pl-10 rounded-full h-11" placeholder="Phone (+254...)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></div>
            </>}
            {(mode === "login" || mode === "signup" || mode === "reset") && <div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input type="email" className="pl-10 rounded-full h-11" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>}
            {(mode === "login" || mode === "signup" || mode === "update-password") && <div className="relative"><Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input type="password" className="pl-10 rounded-full h-11" placeholder={mode === "update-password" ? "New password" : "Password"} minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></div>}
            <Button type="submit" size="lg" className="w-full" disabled={loading || (mode === "update-password" && !user)}>{loading ? "Please wait…" : mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : mode === "update-password" ? "Update password" : "Sign in"}<ArrowRight className="w-4 h-4 ml-2" /></Button>
          </form>}
          {mode === "login" && <button type="button" onClick={() => { setConfirmationEmail(""); setResetSentEmail(""); setMode("reset"); }} className="w-full text-center text-sm text-primary font-medium mt-4 hover:text-terracotta">Forgot your password?</button>}
          {(mode === "login" || mode === "signup") && <p className="text-center text-sm text-muted-foreground mt-5">{mode === "signup" ? "Already have an account? " : "New to Concept? "}<button type="button" onClick={() => { setConfirmationEmail(""); setResetSentEmail(""); setMode(mode === "signup" ? "login" : "signup"); }} className="text-primary font-medium hover:text-terracotta">{mode === "signup" ? "Sign in" : "Join the Family"}</button></p>}
          {(mode === "reset" || mode === "update-password") && <button type="button" onClick={() => { setRecoveryError(false); setMode("login"); }} className="w-full text-center text-sm text-primary font-medium mt-5 hover:text-terracotta">Back to sign in</button>}
        </div>
      </motion.div>
    </div>
  </>;
};
export default Auth;
