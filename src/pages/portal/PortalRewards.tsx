import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Crown, Award, Check, Coins, History, TrendingUp } from "lucide-react";

const tiers = [
  { name: "Silver", threshold: 0, color: "text-muted-foreground", perks: ["Online booking", "Booking history", "Member-only offers"] },
  { name: "Gold", threshold: 20000, color: "text-gold", perks: ["Priority booking", "Exclusive discounts", "Birthday voucher", "Early access to promotions"] },
  { name: "Platinum", threshold: 75000, color: "text-primary", perks: ["Highest priority", "VIP discounts", "Free annual inspection", "Free cleaning product gifts", "Dedicated support"] },
];

type LoyaltyActivity = {
  id: string;
  points: number;
  transaction_type: string;
  description: string | null;
  created_at: string;
};

const PortalRewards = () => {
  const { profile, user } = useAuth();
  const [activity, setActivity] = useState<LoyaltyActivity[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const current = profile?.membership_tier ?? "Silver";
  const spend = Number(profile?.lifetime_spend ?? 0);
  const points = Number(profile?.loyalty_points ?? 0);

  useEffect(() => {
    let active = true;
    const loadActivity = async () => {
      if (!user) {
        setActivity([]);
        setLoadingActivity(false);
        return;
      }
      setLoadingActivity(true);
      const { data, error } = await (supabase as any)
        .from("customer_loyalty_transactions")
        .select("id, points, transaction_type, description, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (!active) return;
      if (error) {
        console.error("Could not load loyalty activity:", error);
        setActivity([]);
      } else {
        setActivity((data ?? []) as LoyaltyActivity[]);
      }
      setLoadingActivity(false);
    };
    void loadActivity();
    return () => { active = false; };
  }, [user]);

  const nextTier = current === "Silver"
    ? { name: "Gold", threshold: 20000, base: 0 }
    : current === "Gold"
      ? { name: "Platinum", threshold: 75000, base: 20000 }
      : null;
  const progress = nextTier
    ? Math.min(100, Math.max(0, ((spend - nextTier.base) / (nextTier.threshold - nextTier.base)) * 100))
    : 100;
  const remaining = nextTier ? Math.max(0, nextTier.threshold - spend) : 0;

  const activityLabels: Record<string, string> = {
    service_earned: "Service payment points",
    referral_referrer: "Referral reward",
    referral_referred: "Welcome referral points",
    adjustment: "Points adjustment",
    redemption: "Reward redemption",
  };
  const activityLabel = (type: string) => activityLabels[type] ?? "Loyalty activity";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-primary">Rewards & Loyalty</h1>
        <p className="text-sm text-muted-foreground mt-1">Your membership, points balance and recent rewards activity.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Coins className="w-4 h-4" />
            <p className="text-xs uppercase tracking-widest">Available loyalty points</p>
          </div>
          <p className="font-display text-4xl font-bold text-primary mt-3">{points.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">Earn 1 point for every KES 100 paid on a completed service.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground">
            <TrendingUp className="w-4 h-4" />
            <p className="text-xs uppercase tracking-widest">Lifetime qualifying spend</p>
          </div>
          <p className="font-display text-4xl font-bold text-primary mt-3">KES {spend.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">Your spend determines your membership tier.</p>
        </div>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-gold/20 flex items-center justify-center">
            {current === "Platinum" ? <Crown className="w-8 h-8 text-gold" /> :
             current === "Gold" ? <Award className="w-8 h-8 text-gold" /> :
             <Sparkles className="w-8 h-8 text-gold" />}
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-gold/80">Your Membership Tier</p>
            <p className="font-display text-3xl font-bold">{current}</p>
            <p className="text-sm text-primary-foreground/70">Based on your lifetime qualifying spend</p>
          </div>
        </div>
        {nextTier ? (
          <div className="relative mt-6">
            <div className="flex justify-between text-xs mb-2">
              <span>{remaining.toLocaleString()} KES to {nextTier.name}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="h-2 rounded-full bg-primary-foreground/20 overflow-hidden">
              <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : (
          <p className="relative mt-5 text-sm text-primary-foreground/80">You have reached our highest membership tier.</p>
        )}
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-5 h-5 text-primary" />
          <h2 className="font-display text-lg font-bold text-primary">Recent points activity</h2>
        </div>
        {loadingActivity ? (
          <p className="text-sm text-muted-foreground">Loading your points activity…</p>
        ) : activity.length === 0 ? (
          <div className="rounded-xl bg-cream/70 p-4">
            <p className="text-sm font-medium text-primary">Your points journey starts here.</p>
            <p className="text-xs text-muted-foreground mt-1">Points will appear after a qualifying service is completed and its payment is approved.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {activity.map((item) => (
              <div key={item.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{activityLabel(item.transaction_type)}</p>
                  <p className="text-xs text-muted-foreground mt-1">{item.description || "Loyalty account activity"}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">{new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(new Date(item.created_at))}</p>
                </div>
                <span className={`shrink-0 text-sm font-bold tabular-nums ${item.points > 0 ? "text-emerald" : "text-destructive"}`}>
                  {item.points > 0 ? "+" : ""}{item.points.toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {tiers.map((t) => {
          const isCurrent = t.name === current;
          return (
            <div key={t.name} className={`rounded-2xl p-5 border ${isCurrent ? "border-gold bg-cream" : "border-border bg-card"}`}>
              <div className="flex items-center justify-between mb-3">
                <p className={`font-display text-xl font-bold ${t.color}`}>{t.name}</p>
                {isCurrent && <span className="text-[10px] uppercase tracking-widest px-2 py-1 rounded-full bg-primary text-primary-foreground">Current</span>}
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                {t.threshold === 0 ? "Free membership" : `From KES ${t.threshold.toLocaleString()} lifetime spend`}
              </p>
              <ul className="space-y-1.5">
                {t.perks.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-sm">
                    <Check className={`w-4 h-4 mt-0.5 shrink-0 ${isCurrent ? "text-emerald" : "text-muted-foreground"}`} />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PortalRewards;
