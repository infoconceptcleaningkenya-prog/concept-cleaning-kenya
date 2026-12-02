import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Copy, Share2, MessageCircle, Check, Users, Gift } from "lucide-react";
import { toast } from "sonner";

type ReferralActivity = {
  id: string;
  status: "pending" | "verified" | "rewarded" | "rejected";
  created_at: string;
  rewarded_at: string | null;
};

const PortalRefer = () => {
  const { profile, user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [referrals, setReferrals] = useState<ReferralActivity[]>([]);
  const [loadingReferrals, setLoadingReferrals] = useState(true);
  const code = profile?.referral_code?.trim() ?? "";
  const link = useMemo(() => {
    if (!code) return "";
    const url = new URL("/auth", window.location.origin);
    url.searchParams.set("mode", "signup");
    url.searchParams.set("ref", code);
    return url.toString();
  }, [code]);

  useEffect(() => {
    let active = true;
    const loadReferrals = async () => {
      if (!user) {
        setReferrals([]);
        setLoadingReferrals(false);
        return;
      }
      setLoadingReferrals(true);
      const { data, error } = await (supabase as any)
        .from("customer_referrals")
        .select("id, status, created_at, rewarded_at")
        .eq("referrer_user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (!active) return;
      if (error) {
        console.error("Could not load referral activity:", error);
        setReferrals([]);
      } else {
        setReferrals((data ?? []) as ReferralActivity[]);
      }
      setLoadingReferrals(false);
    };
    void loadReferrals();
    return () => { active = false; };
  }, [user]);

  const message = link
    ? `I'd like to invite you to Concept Cleaning Services. Create your customer account using my referral link: ${link}. Once you complete and pay for your first qualifying service, you'll receive 250 loyalty points and I'll receive 500 points.`
    : "";

  const copy = async (value: string) => {
    if (!value) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const field = document.createElement("textarea");
        field.value = value;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copiedValue = document.execCommand("copy");
        field.remove();
        if (!copiedValue) throw new Error("Copy was not available");
      }
      setCopied(true);
      toast.success("Referral link copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy automatically. Please select and copy the link.");
    }
  };

  const share = async () => {
    if (!link) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Concept Cleaning Services", text: message, url: link });
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          toast.error("Sharing was not completed. You can copy the link instead.");
        }
      }
      return;
    }
    shareWhatsApp();
  };

  const shareWhatsApp = () => {
    if (!link) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  const rewardedCount = referrals.filter((item) => item.status === "rewarded").length;
  const pendingCount = referrals.filter((item) => item.status === "pending" || item.status === "verified").length;
  const statusLabel = (status: ReferralActivity["status"]) => ({
    pending: "Awaiting first completed service",
    verified: "Awaiting first completed service",
    rewarded: "Reward issued",
    rejected: "Not eligible",
  }[status]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-primary">Refer & Earn</h1>
        <p className="text-sm text-muted-foreground max-w-lg mt-2">
          Invite friends to experience Concept Cleaning. When a referred customer completes and pays for their first qualifying service, both of you earn loyalty points.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Your Referral Code</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 font-mono text-lg font-bold text-primary bg-cream rounded-xl px-4 py-3 break-all">
              {code || "Preparing your referral code…"}
            </code>
            <Button type="button" variant="outline" size="icon" disabled={!code} aria-label="Copy referral code" onClick={() => copy(code)}>
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Your Personal Referral Link</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 text-xs break-all bg-cream rounded-xl px-4 py-3">
              {link || "Your personal link will appear here once your account code is ready."}
            </code>
            <Button type="button" variant="outline" size="icon" disabled={!link} aria-label="Copy referral link" onClick={() => copy(link)}>
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button type="button" className="w-full rounded-full" disabled={!link} onClick={share}>
            <Share2 className="w-4 h-4 mr-2" /> Share Referral
          </Button>
          <Button type="button" variant="outline" className="w-full rounded-full" disabled={!link} onClick={shareWhatsApp}>
            <MessageCircle className="w-4 h-4 mr-2" /> Share on WhatsApp
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground"><Users className="w-4 h-4" /><p className="text-xs uppercase tracking-widest">Friends invited</p></div>
          <p className="font-display text-3xl font-bold text-primary mt-2">{referrals.length}</p>
          <p className="text-xs text-muted-foreground mt-1">{pendingCount} awaiting a qualifying completed service</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground"><Gift className="w-4 h-4" /><p className="text-xs uppercase tracking-widest">Referral rewards earned</p></div>
          <p className="font-display text-3xl font-bold text-primary mt-2">{rewardedCount}</p>
          <p className="text-xs text-muted-foreground mt-1">{(rewardedCount * 500).toLocaleString()} points credited to your account</p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-primary mb-3">Referral activity</h2>
        {loadingReferrals ? (
          <p className="text-sm text-muted-foreground">Loading your referrals…</p>
        ) : referrals.length === 0 ? (
          <div className="rounded-xl bg-cream/70 p-4">
            <p className="text-sm font-medium text-primary">Your first referral starts here.</p>
            <p className="text-xs text-muted-foreground mt-1">When a friend joins using your link, their referral will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {referrals.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Referred customer</p>
                  <p className="text-xs text-muted-foreground mt-1">{new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(new Date(item.created_at))}</p>
                </div>
                <span className={`text-xs font-medium rounded-full px-3 py-1 ${item.status === "rewarded" ? "bg-emerald/10 text-emerald" : item.status === "rejected" ? "bg-destructive/10 text-destructive" : "bg-gold/10 text-primary"}`}>
                  {statusLabel(item.status)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-primary">Your reward</p>
          <p className="font-display text-3xl font-bold text-primary mt-2">500 points</p>
          <p className="text-xs text-muted-foreground mt-1">Earned after your referred friend completes and pays for their first qualifying service.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-primary">Your friend's reward</p>
          <p className="font-display text-3xl font-bold text-primary mt-2">250 points</p>
          <p className="text-xs text-muted-foreground mt-1">Awarded to the new customer after their first qualifying service is completed and paid.</p>
        </div>
      </div>
    </div>
  );
};

export default PortalRefer;
