import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, FileText, Gift, ArrowRight, Sparkles, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

const tierProgress = (tier: string, spend: number) => {
  if (tier === "Platinum") return { next: null, pct: 100, remaining: 0 };
  if (tier === "Gold") return { next: "Platinum", pct: Math.min(100, (spend / 75000) * 100), remaining: Math.max(0, 75000 - spend) };
  return { next: "Gold", pct: Math.min(100, (spend / 20000) * 100), remaining: Math.max(0, 20000 - spend) };
};

const PortalDashboard = () => {
  const { user, profile } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data: clients } = await supabase.from("clients").select("id").eq("user_id", user.id);
      const clientIds = (clients ?? []).map((c) => c.id);
      if (clientIds.length === 0) { setBookings([]); setInvoices([]); return; }
      const [b, i] = await Promise.all([
        supabase.from("bookings").select("*").in("client_id", clientIds).order("date", { ascending: false }).limit(5),
        supabase.from("invoices").select("*").in("client_id", clientIds).order("created_at", { ascending: false }).limit(3),
      ]);
      setBookings(b.data ?? []);
      setInvoices(i.data ?? []);
    };
    load();
  }, [user]);

  const upcoming = bookings.filter((b) => b.status !== "Completed" && b.status !== "Cancelled");
  const tier = profile?.membership_tier ?? "Silver";
  const prog = tierProgress(tier, profile?.lifetime_spend ?? 0);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="rounded-3xl bg-gradient-to-br from-primary via-primary to-primary/90 text-primary-foreground p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative">
          <p className="text-xs uppercase tracking-[0.2em] text-gold/90 mb-2">Welcome back</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mb-2">
            {profile?.full_name ?? "Valued Member"}
          </h1>
          <p className="text-primary-foreground/70 mb-5 max-w-lg">
            Your premium cleaning concierge. Manage bookings, download documents, and enjoy exclusive member perks.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="gold" size="lg" asChild>
              <Link to="/booking">Book a Service <ArrowRight className="w-4 h-4 ml-2" /></Link>
            </Button>
            <Button variant="outline" size="lg" className="border-white/30 bg-white/5 text-primary-foreground hover:bg-white/15" asChild>
              <Link to="/services">Browse Services</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Tile label="Membership" value={tier} icon={Sparkles} accent="gold" />
        <Tile label="Total Bookings" value={String(profile?.total_bookings ?? bookings.length)} icon={Calendar} />
        <Tile label="Lifetime Spend" value={`KES ${Number(profile?.lifetime_spend ?? 0).toLocaleString()}`} icon={TrendingUp} />
        <Tile label="Loyalty Points" value={String(profile?.loyalty_points ?? 0)} icon={Gift} accent="gold" />
      </div>

      {/* Tier progress */}
      {prog.next && (
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-primary">Progress to {prog.next}</p>
            <p className="text-xs text-muted-foreground">KES {prog.remaining.toLocaleString()} to go</p>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary to-gold" style={{ width: `${prog.pct}%` }} />
          </div>
        </div>
      )}

      {/* Upcoming bookings */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-semibold text-primary">Upcoming Bookings</h2>
          <Link to="/portal/bookings" className="text-xs text-muted-foreground hover:text-primary">View all →</Link>
        </div>
        <div className="bg-card border border-border rounded-2xl divide-y divide-border">
          {upcoming.length === 0 && (
            <div className="p-8 text-center">
              <p className="text-sm text-muted-foreground mb-3">No upcoming bookings yet.</p>
              <Button asChild size="sm"><Link to="/booking">Book Your First Service</Link></Button>
            </div>
          )}
          {upcoming.map((b) => (
            <div key={b.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-sm truncate">{b.service}</p>
                <p className="text-xs text-muted-foreground">{b.booking_number} · {b.date}{b.time ? ` · ${b.time}` : ""}</p>
              </div>
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                b.status === "Approved" ? "bg-emerald/10 text-emerald" :
                b.status === "Pending" ? "bg-gold/10 text-gold-foreground" : "bg-muted text-muted-foreground"
              }`}>{b.status}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Recent documents */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-semibold text-primary">Recent Invoices</h2>
          <Link to="/portal/documents" className="text-xs text-muted-foreground hover:text-primary">View all →</Link>
        </div>
        <div className="bg-card border border-border rounded-2xl divide-y divide-border">
          {invoices.length === 0 && <p className="p-6 text-sm text-muted-foreground text-center">No invoices yet.</p>}
          {invoices.map((i) => (
            <div key={i.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">{i.invoice_number}</p>
                <p className="text-xs text-muted-foreground truncate">{i.service}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">KES {Number(i.amount).toLocaleString()}</p>
                <p className="text-[11px] text-muted-foreground">{i.status}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const Tile = ({ label, value, icon: Icon, accent }: { label: string; value: string; icon: any; accent?: "gold" }) => (
  <div className="bg-card border border-border rounded-2xl p-4">
    <div className="flex items-center justify-between mb-2">
      <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <Icon className={`w-4 h-4 ${accent === "gold" ? "text-gold" : "text-primary"}`} />
    </div>
    <p className="font-display text-xl font-bold text-primary truncate">{value}</p>
  </div>
);

export default PortalDashboard;
